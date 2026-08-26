import { getStore } from "@netlify/blobs";

const STORE_NAME = "lighthouse-scholar";

function getAuth(event: any) {
  const auth = event.headers?.authorization || "";
  const secret = process.env.ADMIN_SECRET;
  if (!secret || auth !== `Bearer ${secret}`) return false;
  return true;
}

export const handler = async (event: any) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Content-Type": "application/json",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (!getAuth(event)) {
    return { statusCode: 401, headers, body: JSON.stringify({ error: "Unauthorized" }) };
  }

  const store = getStore({ name: STORE_NAME });

  try {
    switch (event.httpMethod) {
      case "GET": {
        const data = await store.get("pages", { type: "json" });
        return { statusCode: 200, headers, body: JSON.stringify(data || []) };
      }
      case "POST": {
        const existing = (await store.get("pages", { type: "json" })) || [];
        const body = JSON.parse(event.body);
        const newPage = {
          id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
          ...body,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        existing.push(newPage);
        await store.set("pages", JSON.stringify(existing));
        return { statusCode: 201, headers, body: JSON.stringify(newPage) };
      }
      case "PUT": {
        const url = new URL(event.url || "/");
        const id = url.searchParams.get("id");
        const pages = (await store.get("pages", { type: "json" })) || [];
        const body = JSON.parse(event.body);
        const idx = pages.findIndex((p: any) => p.id === id);
        if (idx === -1) return { statusCode: 404, headers, body: JSON.stringify({ error: "Not found" }) };
        pages[idx] = { ...pages[idx], ...body, updatedAt: new Date().toISOString() };
        await store.set("pages", JSON.stringify(pages));
        return { statusCode: 200, headers, body: JSON.stringify(pages[idx]) };
      }
      case "DELETE": {
        const url = new URL(event.url || "/");
        const id = url.searchParams.get("id");
        const pages = (await store.get("pages", { type: "json" })) || [];
        const filtered = pages.filter((p: any) => p.id !== id);
        await store.set("pages", JSON.stringify(filtered));
        return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
      }
      default:
        return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
    }
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: String(err) }) };
  }
};
