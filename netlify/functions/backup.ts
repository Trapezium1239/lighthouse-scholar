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
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Content-Type": "application/json",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (!getAuth(event)) {
    return { statusCode: 401, headers, body: JSON.stringify({ error: "Unauthorized" }) };
  }

  if (event.httpMethod !== "GET") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  try {
    const store = getStore({ name: STORE_NAME });

    const [courses, instructors, pages, reviews] = await Promise.all([
      store.get("courses", { type: "json" }),
      store.get("instructors", { type: "json" }),
      store.get("pages", { type: "json" }),
      store.get("reviews", { type: "json" }),
    ]);

    const backup = {
      courses: courses || [],
      instructors: instructors || [],
      pages: pages || [],
      reviews: reviews || [],
      exportedAt: new Date().toISOString(),
      version: "1.0",
    };

    return {
      statusCode: 200,
      headers: {
        ...headers,
        "Content-Disposition": `attachment; filename="lighthouse-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      },
      body: JSON.stringify(backup, null, 2),
    };
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: String(err) }) };
  }
};