/* Lighthouse Intel Academy - Service Worker with IndexedDB Background Sync */
const VERSION = "v2";
const STATIC_CACHE = `lighthouse-static-${VERSION}`;
const PAGE_CACHE = `lighthouse-pages-${VERSION}`;
const OFFLINE_URL = "/";
const SYNC_QUEUE_KEY = "lighthouse-sync-queue";

const CORE_ASSETS = [
  "/",
  "/manifest.json",
  "/Logo.png",
  "/globals.css",
  "/favicon.ico",
];

// Store pending sync operations in IndexedDB (fallback to memory if not available)
let pendingSyncs: Array<{
  id: string;
  endpoint: string;
  method: string;
  body: string;
  timestamp: number;
}> = [];

// Check if IndexedDB is available
const isIndexedDBAvailable = typeof indexedDB !== "undefined";

function initIndexedDB() {
  if (!isIndexedDBAvailable) return;

  return new Promise<void>((resolve) => {
    const request = indexedDB.open("lighthouse-sync", 1);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBDatabase);
      if (!db.objectStoreNames.contains("pending_sync")) {
        db.createObjectStore("pending_sync", { keyPath: "id" });
      }
    };

    request.onsuccess = (event) => {
      // we don't need to do anything here, the DB is already open
    };

    request.onerror = (event) => {
      console.error("IndexedDB error", event.target?.error);
    };

    request.oncomplete = resolve;
  });
}

async function storePendingSync(syncData: {
  id: string;
  endpoint: string;
  method: string;
  body: string;
  timestamp: number;
}) {
  if (!isIndexedDBAvailable) {
    // Store in memory fallback
    pendingSyncs.push(syncData);
    return;
  }

  return new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("lighthouse-sync", 1);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("pending_sync")) {
        db.createObjectStore("pending_sync", { keyPath: "id" });
      }
    };

    request.onsuccess = (event) => {
      const db = (event.target as IDBDatabase);
      const tx = db.transaction("pending_sync", "readwrite");
      const store = tx.objectStore("pending_sync");
      store.put(syncData);
      tx.oncomplete = resolve;
    };

    request.onerror = (event) => {
      reject(event.target?.error);
    };
  });
}

async function getPendingSyncs(): Promise<Array<{
  id: string;
  endpoint: string;
  method: string;
  body: string;
  timestamp: number;
}>> {
  if (!isIndexedDBAvailable) {
    return pendingSyncs;
  }

  return new Promise<Array<{
    id: string;
    endpoint: string;
    method: string;
    body: string;
    timestamp: number;
  }>>((resolve, reject) => {
    const request = indexedDB.open("lighthouse-sync", 1);

    request.onsuccess = (event) => {
      const db = (event.target as IDBDatabase);
      const tx = db.transaction("pending_sync", "readonly");
      const store = tx.objectStore("pending_sync");
      const getAllRequest = store.getAll();

      getAllRequest.onsuccess = () => {
        resolve(getAllRequest.result);
      };
    };

    request.onerror = (event) => {
      reject(event.target?.error);
      // Fall back to memory
      resolve(pendingSyncs);
    };
  });
}

async function deletePendingSync(id: string) {
  if (!isIndexedDBAvailable) {
    pendingSyncs = pendingSyncs.filter((s) => s.id !== id);
    return;
  }

  return new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("lighthouse-sync", 1);

    request.onsuccess = (event) => {
      const db = (event.target as IDBDatabase);
      const tx = db.transaction("pending_sync", "readwrite");
      const store = tx.objectStore("pending_sync");
      store.delete(id);
      tx.oncomplete = resolve;
    };

    request.onerror = (event) => {
      reject(event.target?.error);
    };
  });
}

// Message channel for communication between SW and clients
let clientsToNotify: string[] = [];

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "sync-queue-notify") {
    clientsToNotify = event.data.clientIds || [];
  }
});

// Download cached assets
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith("lighthouse-") && key !== STATIC_CACHE && key !== PAGE_CACHE
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Background sync for offline attendance/score edits
self.addEventListener("sync", (event) => {
  if (event.tag === "attendance-sync" || event.tag === "scores-sync") {
    event.waitUntil(processSyncQueue());
  }
});

async function processSyncQueue() {
  const queue = await getPendingSyncs();

  for (const sync of queue) {
    try {
      const fetchOptions: RequestInit = {
        method: sync.method,
        headers: {
          "Content-Type": "application/json",
        },
        body: sync.body,
      };

      if (sync.method === "GET") {
        fetchOptions.method = "GET";
      } else {
        fetchOptions.method = sync.method;
        fetchOptions.headers = {
          "Content-Type": "application/json",
        };
      }

      const response = await fetch(sync.endpoint, fetchOptions);

      // If successful, remove from queue
      if (response.ok) {
        await deletePendingSync(sync.id);
      }
    } catch (error) {
      console.error("Sync failed for", sync.id, error);
      // Keep in queue for next attempt
    }
  }

  // Notify all tabs to refresh their data
  clientsToNotify.forEach((clientId) => {
    const client = clients.clients.get(clientId);
    if (client) {
      client.postMessage({ type: "sync-complete" });
    }
  });
}

// Handle fetch events with offline fallback for API routes
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle GET requests from the app
  if (request.method !== "GET") return;

  // API routes - network first with offline fallback
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Clone response to cache
          const copy = response.clone();
          caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => {
          // Offline - serve cached response or offline page
          return caches.match(request).then((cached) => cached || new Response(null, { status: 503 }));
        })
    );
    return;
  }

  // Static assets - cache first
  if (url.pathname.match(/\.(png|jpe?g|webp|svg|gif|ico|woff2?|ttf|css|js)(\?.*)?$/)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
    return;
  }

  // Navigations - network first, fall back to cache
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(OFFLINE_URL))
    );
    return;
  }

  // Default: network fallback to cache
  event.respondWith(fetch(request).catch(() => caches.match(request)));
});

// Helper: queue a sync operation for offline support
function queueSync(endpoint: string, method: string, body: string) {
  const syncId = `${endpoint}-${Date.now()}`;

  const syncData = {
    id: syncId,
    endpoint,
    method,
    body,
    timestamp: Date.now(),
  };

  if (!isIndexedDBAvailable) {
    pendingSyncs.push(syncData);
    return;
  }

  storePendingSync(syncData).then(() => {
    // Register background sync
    const registration = await navigator.serviceWorker.ready;
    registration.sync.register("attendance-sync");
    registration.sync.register("scores-sync");
  });
}

// Expose queueSync to the window object for app usage
if (typeof window !== "undefined") {
  (window as any).queueSync = queueSync;
}