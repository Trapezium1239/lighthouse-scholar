// Seed script for Upstash Redis
// Run: npx tsx scripts/seed.ts

import { Redis } from "@upstash/redis";

const kv = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || "",
  token: process.env.UPSTASH_REDIS_REST_TOKEN || "",
});

const courses = [
  {
    id: "basic-class",
    slug: "basic-class",
    title: "Basic Class",
    shortDescription: "Master computer fundamentals, typing, MS Word, PowerPoint, Excel, and file management in 8 weeks.",
    fullDescription: "Our Basic Class is designed for complete beginners who want to build a solid foundation in computer skills. Over 8 weeks, you'll learn essential tools used in offices worldwide — from typing efficiently to creating professional documents and spreadsheets.",
    heroImage: "",
    gallery: [],
    price: 15000,
    currency: "NGN",
    duration: "8 Weeks",
    level: "Basic",
    outcomes: [
      "Type at least 30 words per minute",
      "Create professional documents in Microsoft Word",
      "Build presentations in PowerPoint",
      "Manage data with Excel formulas and charts",
      "Navigate file systems and manage files efficiently",
      "Use internet and email for communication",
    ],
    instructorIds: [],
    schedule: "Morning & Afternoon batches available",
    isPublished: true,
    order: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "master-class",
    slug: "master-class",
    title: "Master Class",
    shortDescription: "Learn graphic design, video editing, AI tools, prompt engineering, and AI image generation in 12 weeks.",
    fullDescription: "The Master Class takes your creative skills to the next level. Over 12 weeks, you'll master design tools, edit videos like a pro, and harness the power of AI to create stunning content. Perfect for aspiring freelancers and content creators.",
    heroImage: "",
    gallery: [],
    price: 20000,
    currency: "NGN",
    duration: "12 Weeks",
    level: "Master",
    outcomes: [
      "Design logos, social media graphics, and brand identities",
      "Edit videos professionally with CapCut and Premiere Pro",
      "Use AI tools for content creation and productivity",
      "Write effective prompts for AI image generation",
      "Create complete brand packages from scratch",
      "Build a portfolio of creative work",
    ],
    instructorIds: [],
    schedule: "Morning & Afternoon batches available",
    isPublished: true,
    order: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "professional-class",
    slug: "professional-class",
    title: "Professional Class",
    shortDescription: "Master web development, video editing pro, research methods, SPSS, advanced Excel, and data visualization in 16 weeks.",
    fullDescription: "Our most comprehensive programme. The Professional Class equips you with job-ready skills across web development, data analysis, and advanced video production. Over 16 weeks, you'll build real projects and graduate with a portfolio that gets you hired.",
    heroImage: "",
    gallery: [],
    price: 30000,
    currency: "NGN",
    duration: "16 Weeks",
    level: "Professional",
    outcomes: [
      "Build responsive websites with HTML, CSS, and JavaScript",
      "Perform statistical analysis with SPSS",
      "Create advanced Excel dashboards and macros",
      "Produce professional video content with motion graphics",
      "Design and conduct research studies",
      "Visualize data for presentations and reports",
      "Build a professional portfolio",
    ],
    instructorIds: [],
    schedule: "Morning & Afternoon batches available",
    isPublished: true,
    order: 3,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const reviews = [
  {
    id: "review-1",
    authorName: "Adaeze O.",
    authorEmail: "",
    rating: 5,
    content: "Lighthouse gave me the skills to land my first web development role. The hands-on approach made all the difference. I went from knowing nothing about code to building real websites.",
    courseId: "professional-class",
    instructorId: "",
    editToken: "rev_edit_adaeze",
    isPublished: true,
    createdAt: "2026-07-15T10:00:00Z",
    updatedAt: "2026-07-15T10:00:00Z",
  },
  {
    id: "review-2",
    authorName: "Tunde M.",
    authorEmail: "",
    rating: 5,
    content: "I started freelancing within weeks of completing the Master Class. The AI tools module was a game-changer. I now earn from graphic design and video editing projects.",
    courseId: "master-class",
    instructorId: "",
    editToken: "rev_edit_tunde",
    isPublished: true,
    createdAt: "2026-06-20T10:00:00Z",
    updatedAt: "2026-06-20T10:00:00Z",
  },
  {
    id: "review-3",
    authorName: "Blessing A.",
    authorEmail: "",
    rating: 5,
    content: "I went from barely using a computer to confidently managing office documents. Thank you, Lighthouse! The instructors are patient and really know their stuff.",
    courseId: "basic-class",
    instructorId: "",
    editToken: "rev_edit_blessing",
    isPublished: true,
    createdAt: "2026-05-10T10:00:00Z",
    updatedAt: "2026-05-10T10:00:00Z",
  },
  {
    id: "review-4",
    authorName: "Kehinde F.",
    authorEmail: "",
    rating: 4,
    content: "The Professional Class is worth every naira. I learned web development and data analysis in one programme. Now I'm working at a tech company in Lagos.",
    courseId: "professional-class",
    instructorId: "",
    editToken: "rev_edit_kehinde",
    isPublished: true,
    createdAt: "2026-04-05T10:00:00Z",
    updatedAt: "2026-04-05T10:00:00Z",
  },
  {
    id: "review-5",
    authorName: "Chidinma E.",
    authorEmail: "",
    rating: 5,
    content: "The community here is amazing. I made connections that led to my first freelance client. The AI prompt engineering module alone was worth the entire fee.",
    courseId: "master-class",
    instructorId: "",
    editToken: "rev_edit_chidinma",
    isPublished: true,
    createdAt: "2026-03-18T10:00:00Z",
    updatedAt: "2026-03-18T10:00:00Z",
  },
];

async function seed() {
  console.log("Seeding courses...");
  await kv.set("courses", courses);
  console.log(`Seeded ${courses.length} courses.`);

  console.log("Seeding reviews...");
  await kv.set("reviews", reviews);
  console.log(`Seeded ${reviews.length} reviews.`);

  console.log("Done!");
}

seed().catch(console.error);
