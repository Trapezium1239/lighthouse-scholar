import { getStore } from "@netlify/blobs";

const STORE_NAME = "lighthouse-scholar";

const DEFAULT_INSTRUCTORS = [
  {
    id: "seed-similoluwa-001",
    name: "Daramola Similoluwa Samuel",
    title: "Co-Instructor, Professional Class",
    bio: "I'm passionate about being part of a school that doesn't just teach skills, but builds people. What drew me to this academy is its commitment to nurturing creativity and giving students real, practical tools to express themselves — that's something I deeply believe in, and I want to contribute to that vision with everything I've learned as a video editor and storyteller.\n\nMy mission is to help this school grow into a place where students don't just learn video editing as a technical skill, but discover it as a craft they can be proud of. I want to bring my industry experience into the classroom in a way that raises the standard of what students here can create — and in doing so, help build the school's reputation as a place that produces genuinely skilled, confident creatives.",
    photo: "/Similoluwa.png.jpeg",
    gallery: [],
    specialties: ["Video Editing", "Storytelling", "Professional Class"],
    social: { linkedin: "", twitter: "", website: "" },
    order: 1,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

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
    let instructors = (data || []).filter((i: any) => i.isActive !== false);

    if (instructors.length === 0) {
      instructors = DEFAULT_INSTRUCTORS;
    }

    instructors.sort((a: any, b: any) => (a.order || 0) - (b.order || 0));
    return { statusCode: 200, headers, body: JSON.stringify(instructors) };
  } catch (err) {
    return { statusCode: 200, headers, body: JSON.stringify(DEFAULT_INSTRUCTORS) };
  }
};
