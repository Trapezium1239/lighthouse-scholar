import { getStore } from "@netlify/blobs";
import { Review } from "../../types";

const STORE_NAME = "lighthouse-scholar";

function getAuth(event: any) {
  const auth = event.headers?.authorization || "";
  const secret = process.env.ADMIN_SECRET;
  if (!secret || auth !== `Bearer ${secret}`) return false;
  return true;
}

function generateEditToken(): string {
  return "edit_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 12);
}

export const handler = async (event: any) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Edit-Token",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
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
        const reviews = (data || []).filter((r: Review) => r.isPublished !== false);
        reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return { statusCode: 200, headers, body: JSON.stringify(reviews) };
      }
      case "POST": {
        const body = JSON.parse(event.body);
        const existing = (await store.get("reviews", { type: "json" })) || [];
        const editToken = generateEditToken();
        const newReview: Review = {
          id: Date.now().toString(36) + Math.random().toString(36).substring(2, 10),
          authorName: body.authorName || "Anonymous",
          authorEmail: body.authorEmail || "",
          rating: Math.min(5, Math.max(1, Number(body.rating) || 5)),
          content: body.content || "",
          courseId: body.courseId || "",
          instructorId: body.instructorId || "",
          editToken,
          isPublished: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        existing.push(newReview);
        await store.set("reviews", JSON.stringify(existing));
        return { statusCode: 201, headers, body: JSON.stringify({ review: newReview, editToken }) };
      }
      case "PUT": {
        const editToken = event.headers?.["x-edit-token"] || "";
        const body = JSON.parse(event.body);
        const reviews = (await store.get("reviews", { type: "json" })) || [];
        const idx = reviews.findIndex((r: Review) => r.editToken === editToken);
        if (idx === -1) {
          return { statusCode: 403, headers, body: JSON.stringify({ error: "Invalid or missing edit token" }) };
        }
        reviews[idx] = {
          ...reviews[idx],
          rating: Math.min(5, Math.max(1, Number(body.rating) || reviews[idx].rating)),
          content: body.content || reviews[idx].content,
          updatedAt: new Date().toISOString(),
        };
        await store.set("reviews", JSON.stringify(reviews));
        return { statusCode: 200, headers, body: JSON.stringify(reviews[idx]) };
      }
      case "DELETE": {
        const isAdmin = getAuth(event);
        const url = new URL(event.url || "/");
        const id = url.searchParams.get("id");
        const editToken = event.headers?.["x-edit-token"] || "";
        const reviews = (await store.get("reviews", { type: "json" })) || [];
        const idx = reviews.findIndex((r: Review) => r.id === id);
        if (idx === -1) {
          return { statusCode: 404, headers, body: JSON.stringify({ error: "Review not found" }) };
        }
        if (!isAdmin && reviews[idx].editToken !== editToken) {
          return { statusCode: 403, headers, body: JSON.stringify({ error: "Unauthorized" }) };
        }
        const filtered = reviews.filter((r: Review) => r.id !== id);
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