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
    const data = await store.get("courses", { type: "json" });
    const courses = (data || []).filter((c: any) => c.isPublished !== false);
    courses.sort((a: any, b: any) => (a.order || 0) - (b.order || 0));
    return { statusCode: 200, headers, body: JSON.stringify(courses) };
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: String(err) }) };
  }
};
