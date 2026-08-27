const fs = require("fs");
const path = require("path");

// Load .env.local (same approach as seed.cjs)
const envPath = path.join(__dirname, "..", ".env.local");
const envContent = fs.readFileSync(envPath, "utf8");
for (const line of envContent.split("\n")) {
  const t = line.trim();
  if (!t || t.startsWith("#")) continue;
  const i = t.indexOf("=");
  if (i === -1) continue;
  let k = t.slice(0, i).trim();
  let v = t.slice(i + 1).trim();
  if ((v[0] === '"' && v[v.length - 1] === '"') || (v[0] === "'" && v[v.length - 1] === "'")) v = v.slice(1, -1);
  process.env[k] = v;
}

// Canonical team: matches scripts/seed.cjs
const instructors = [
  { id: "inst-001", name: "Henry Daniel Elected", title: "Founder & Chief Executive Officer", bio: "Anchored in Matthew 5:14, Henry's supreme devotion is to glorify God by establishing an unshakeable launchpad that raises faith-filled, morally disciplined digital leaders. Fusing human psychology, statistical research methodology, and deep software engineering, he deconstructs complex technical mechanisms — moving scholars past surface-level technology consumption into practical, workstation-driven system architecture, multi-model AI integration, and rigorous problem-solving. His ultimate vision is to build an enduring West African EdTech powerhouse that transforms raw human potential into market-ready genius.", photo: "/Henry-Daniel.png", gallery: [], specialties: ["Leadership", "System Architecture", "AI Integration", "Strategic Vision"], social: { linkedin: "", twitter: "", website: "" }, order: 1, isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: "inst-007", name: "Henry Mary Oluwayemisi", title: "Head of Operation", bio: "My passion is to build systems and people; my mission is to drive operational excellence that creates an environment where teachers thrive, students excel, and Lighthouse Intel Academy continually grows. As second-in-command to the Founder, I believe that great structure and genuine care for both staff and learners are what make a school truly great.", photo: "/Mary-Henry-1.png", gallery: ["/Mary-Henry-2.png", "/Mary-Henry-3.png"], specialties: ["Operations", "Student Support", "Leadership", "Systems & Processes"], social: { linkedin: "", twitter: "", website: "" }, order: 2, isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: "inst-004", name: "Adebukola Samuel Similoluwa", title: "Lead Instructor, Master Class", bio: "My passion is to impact the life of every student I meet and help them learn practical skills that matter in today's world market. My mission is that every learner leaves empowered, able to use what they have been taught to serve their communities and glorify God through excellent, purposeful creative work. As the Lead Instructor for the Master Class, I bring a hands-on, industry-driven approach to design — guiding students to build real portfolios and turn creativity into opportunity.", photo: "/Samuel-Adebukola-1.png", gallery: ["/Samuel-Adebukola-2.png"], specialties: ["Graphic Design", "Canva", "Figma", "Brand Identity", "Master Class"], social: { linkedin: "", twitter: "", website: "" }, order: 3, isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: "inst-005", name: "Adebukola Israel", title: "Lead Instructor, Professional Class", bio: "My passion is to impact and pass across all the knowledge I have in web design into my students to my very best capability. My mission is that every student leaves the session with something tangible and evident that will serve them from now well into the future. As the Lead Instructor for the Professional Class, I work to inculcate in students the act and art of discipline while carrying out tasks and committing to learning — all by God's grace.", photo: "/Adebukola-Israel.png", gallery: [], specialties: ["Web Design", "HTML/CSS", "Professional Class", "Mentoring"], social: { linkedin: "", twitter: "", website: "" }, order: 4, isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: "inst-006", name: "Adeleke Esther Precious", title: "Admin Head & Lead Instructor, Basic Class", bio: "My passion is to empower people with practical digital skills that transform their lives and define their career path. My mission for the academy is to provide accessible and quality technology education that equips every student with relevant digital and professional skills. As Admin Head and Lead Instructor for the Basic Class, I'm dedicated to guiding students through computer management and Microsoft Office with clarity, patience and real-world relevance, so that each one leaves confident and capable in today's digital world.", photo: "/Esther-1.png", gallery: ["/Esther-2.png"], specialties: ["Basic Computer Management", "MS Word", "PowerPoint", "Excel", "Basic Class"], social: { linkedin: "", twitter: "", website: "" }, order: 5, isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: "inst-002", name: "Daramola Similoluwa Samuel", title: "Co-Instructor, Professional Class", bio: "I'm passionate about being part of a school that doesn't just teach skills, but builds people. What drew me to this academy is its commitment to nurturing creativity and giving students real, practical tools to express themselves — that's something I deeply believe in, and I want to contribute to that vision with everything I've learned as a video editor and storyteller. My mission is to help this school grow into a place where students don't just learn video editing as a technical skill, but discover it as a craft they can be proud of — raising the standard of what students here can create and helping build the school's reputation as a place that produces genuinely skilled, confident creatives.", photo: "/Similoluwa.png.jpeg", gallery: [], specialties: ["Video Editing", "Storytelling", "Professional Class"], social: { linkedin: "", twitter: "", website: "" }, order: 6, isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
];

async function main() {
  const { Redis } = await import("@upstash/redis");
  const kv = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });

  console.log("Updating ONLY the 'instructors' key in production...");
  await kv.set("instructors", instructors);
  console.log("Updated " + instructors.length + " instructors.");

  const back = await kv.get("instructors");
  console.log("Verify count:", Array.isArray(back) ? back.length : "ERROR");
  console.log("Names in order:", Array.isArray(back) ? back.map((i) => `${i.order}: ${i.name}`).join(" | ") : "n/a");
  console.log("DONE. courses / reviews / certificates left untouched.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
