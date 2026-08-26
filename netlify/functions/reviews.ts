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
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Content-Type": "application/json",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  const store = getStore({ name: STORE_NAME });

  try {
    switch (event.httpMethod) {
      case "GET": {
        const data = await store.get("reviews", { type: "json" });
        return { statusCode: 200, headers, body: JSON.stringify(data || []) };
      }
      case "POST": {
        if (!getAuth(event)) {
          return { statusCode: 401, headers, body: JSON.stringify({ error: "Unauthorized" }) };
        }
        const existing = (await store.get("reviews", { type: "json" })) || [];
        const body = JSON.parse(event.body);
        const newReview = {
          id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
          ...body,
          createdAt: new Date().toISOString(),
        };
        existing.push(newReview);
        await store.set("reviews", JSON.stringify(existing));
        return { statusCode: 201, headers, body: JSON.stringify(newReview) };
      }
      case "DELETE": {
        if (!getAuth(event)) {
          return { statusCode: 401, headers, body: JSON.stringify({ error: "Unauthorized" }) };
        }
        const url = new URL(event.url || "/");
        const id = url.searchParams.get("id");
        const reviews = (await store.get("reviews", { type: "json" })) || [];
        const filtered = reviews.filter((r: any) => r.id !== id);
        await store.set("reviews", JSON.stringify(filtered));
        return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
      }
      default:
        return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
    }
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: String(err) }) };
  }
};
