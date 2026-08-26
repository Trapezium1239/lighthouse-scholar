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
    const data = await store.get("instructors", { type: "json" });
    const instructors = (data || []).filter((i: any) => i.isActive !== false);
    instructors.sort((a: any, b: any) => (a.order || 0) - (b.order || 0));
    return { statusCode: 200, headers, body: JSON.stringify(instructors) };
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: String(err) }) };
  }
};
