import { getStore } from "@netlify/blobs";

const STORE_NAME = "lighthouse-scholar";

export const handler = async (event: any) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Content-Type": "application/json",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  try {
    const store = getStore({ name: STORE_NAME });
    const data = await store.get("pages", { type: "json" });
    const pages = (data || []).filter((p: any) => p.isPublished !== false);
    return { statusCode: 200, headers, body: JSON.stringify(pages) };
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: String(err) }) };
  }
};
