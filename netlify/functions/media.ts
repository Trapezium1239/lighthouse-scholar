import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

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

  if (!getAuth(event)) {
    return { statusCode: 401, headers, body: JSON.stringify({ error: "Unauthorized" }) };
  }

  try {
    switch (event.httpMethod) {
      case "GET": {
        const url = new URL(event.url || "/");
        const cursor = url.searchParams.get("cursor") || undefined;
        const result = await cloudinary.api.resources({
          type: "upload",
          prefix: "lighthouse-scholar/",
          max_results: 30,
          ...(cursor ? { next_cursor: cursor } : {}),
        });
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            assets: result.resources,
            next_cursor: result.next_cursor || null,
          }),
        };
      }
      case "DELETE": {
        const body = JSON.parse(event.body);
        const result = await cloudinary.uploader.destroy(body.public_id);
        return { statusCode: 200, headers, body: JSON.stringify(result) };
      }
      default:
        return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
    }
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: String(err) }) };
  }
};
