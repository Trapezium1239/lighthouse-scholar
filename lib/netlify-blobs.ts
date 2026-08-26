import { getStore } from "@netlify/blobs";
import { Course, Instructor, PageContent, Review } from "@/types";

const STORE_NAME = "lighthouse-scholar";

function getBlobStore() {
  return getStore({ name: STORE_NAME, consistency: "strong" });
}

export async function getCourses(): Promise<Course[]> {
  const store = getBlobStore();
  const data = await store.get("courses", { type: "json" });
  return data || [];
}

export async function saveCourses(courses: Course[]): Promise<void> {
  const store = getBlobStore();
  await store.set("courses", JSON.stringify(courses));
}

export async function getInstructors(): Promise<Instructor[]> {
  const store = getBlobStore();
  const data = await store.get("instructors", { type: "json" });
  return data || [];
}

export async function saveInstructors(instructors: Instructor[]): Promise<void> {
  const store = getBlobStore();
  await store.set("instructors", JSON.stringify(instructors));
}

export async function getPages(): Promise<PageContent[]> {
  const store = getBlobStore();
  const data = await store.get("pages", { type: "json" });
  return data || [];
}

export async function savePages(pages: PageContent[]): Promise<void> {
  const store = getBlobStore();
  await store.set("pages", JSON.stringify(pages));
}

export async function getReviews(): Promise<Review[]> {
  const store = getBlobStore();
  const data = await store.get("reviews", { type: "json" });
  return data || [];
}

export async function saveReviews(reviews: Review[]): Promise<void> {
  const store = getBlobStore();
  await store.set("reviews", JSON.stringify(reviews));
}

export async function getAllData(): Promise<{
  courses: Course[];
  instructors: Instructor[];
  pages: PageContent[];
  reviews: Review[];
}> {
  const [courses, instructors, pages, reviews] = await Promise.all([
    getCourses(),
    getInstructors(),
    getPages(),
    getReviews(),
  ]);
  return { courses, instructors, pages, reviews };
}

export async function downloadBackup(): Promise<string> {
  const data = await getAllData();
  return JSON.stringify(data, null, 2);
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 10);
}

export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .substring(0, 60);
}

export function generateEditToken(): string {
  return "edit_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 12);
}