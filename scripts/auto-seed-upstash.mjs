const fs = require("fs");
const path = require("path");

// Load .env.local (same approach as seed.cjs) — never hardcode credentials in source.
const envPath = path.join(__dirname, "..", ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  for (const line of envContent.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    let k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if ((v[0] === '"' && v[v.length - 1] === '"') || (v[0] === "'" && v[v.length - 1] === "'")) v = v.slice(1, -1);
    if (!process.env[k]) process.env[k] = v;
  }
}

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

if (!UPSTASH_URL || !UPSTASH_TOKEN) {
  console.error("Missing UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN. Add them to .env.local and retry.");
  process.exit(1);
}

async function setKey(key, value) {
  const stringValue = JSON.stringify(value);
  const res = await fetch(`${UPSTASH_URL}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${UPSTASH_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["SET", key, stringValue]),
  });
  const data = await res.json();
  if (data.error) throw new Error(`${key}: ${data.error}`);
  return data;
}

async function main() {
  const courses = [
    {id:"basic-class",slug:"basic-class",title:"Basic Class",shortDescription:"Master computer fundamentals, typing, MS Word, PowerPoint, Excel, and file management in 12 weeks.",fullDescription:"Our Basic Class is designed for complete beginners who want to build a solid foundation in computer skills. Over 12 weeks, you will learn essential tools used in offices worldwide.",heroImage:"",gallery:[],price:15000,currency:"NGN",duration:"12 Weeks",level:"Basic",outcomes:["Type at least 30 words per minute","Create professional documents in Microsoft Word","Build presentations in PowerPoint","Manage data with Excel formulas and charts","Navigate file systems and manage files efficiently","Use internet and email for communication"],instructorIds:[],schedule:"Morning & Afternoon batches available",isPublished:true,order:1,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},
    {id:"master-class",slug:"master-class",title:"Master Class",shortDescription:"Learn graphic design, video editing, AI tools, prompt engineering, and AI image generation in 12 weeks.",fullDescription:"The Master Class takes your creative skills to the next level. Over 12 weeks, you will master design tools, edit videos like a pro, and harness the power of AI.",heroImage:"",gallery:[],price:20000,currency:"NGN",duration:"12 Weeks",level:"Master",outcomes:["Design logos, social media graphics, and brand identities","Edit videos professionally with CapCut and Premiere Pro","Use AI tools for content creation and productivity","Write effective prompts for AI image generation","Create complete brand packages from scratch","Build a portfolio of creative work"],instructorIds:[],schedule:"Morning & Afternoon batches available",isPublished:true,order:2,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},
    {id:"professional-class",slug:"professional-class",title:"Professional Class",shortDescription:"Master web development, video editing pro, research methods, SPSS, advanced Excel, and data visualization in 12 weeks.",fullDescription:"Our most comprehensive programme. The Professional Class equips you with job-ready skills across web development, data analysis, and advanced video production.",heroImage:"",gallery:[],price:30000,currency:"NGN",duration:"12 Weeks",level:"Professional",outcomes:["Build responsive websites with HTML, CSS, and JavaScript","Perform statistical analysis with SPSS","Create advanced Excel dashboards and macros","Produce professional video content with motion graphics","Design and conduct research studies","Visualize data for presentations and reports","Build a professional portfolio"],instructorIds:[],schedule:"Morning & Afternoon batches available",isPublished:true,order:3,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}
  ];

  const instructors = [
    {id:"inst-001",name:"Henry Daniel Elected",title:"Founder & Chief Executive Officer",bio:"Anchored in Matthew 5:14, Henry's supreme devotion is to glorify God by establishing an unshakeable launchpad that raises faith-filled, morally disciplined digital leaders. Fusing human psychology, statistical research methodology, and deep software engineering, he deconstructs complex technical mechanisms — moving scholars past surface-level technology consumption into practical, workstation-driven system architecture, multi-model AI integration, and rigorous problem-solving. His ultimate vision is to build an enduring West African EdTech powerhouse that transforms raw human potential into market-ready genius.",photo:"/Henry-Daniel.png",gallery:[],specialties:["Leadership","System Architecture","AI Integration","Strategic Vision"],social:{linkedin:"",twitter:"",website:""},order:1,isActive:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},
    {id:"inst-007",name:"Henry Mary Oluwayemisi",title:"Head of Operation",bio:"My passion is to build systems and people; my mission is to drive operational excellence that creates an environment where teachers thrive, students excel, and Lighthouse Intel Academy continually grows. As second-in-command to the Founder, I believe that great structure and genuine care for both staff and learners are what make a school truly great.",photo:"/Mary-Henry-1.png",gallery:["/Mary-Henry-2.png","/Mary-Henry-3.png"],specialties:["Operations","Student Support","Leadership","Systems & Processes"],social:{linkedin:"",twitter:"",website:""},order:2,isActive:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},
    {id:"inst-004",name:"Adebukola Samuel Similoluwa",title:"Lead Instructor, Master Class",bio:"My passion is to impact the life of every student I meet and help them learn practical skills that matter in today's world market. My mission is that every learner leaves empowered, able to use what they have been taught to serve their communities and glorify God through excellent, purposeful creative work. As the Lead Instructor for the Master Class, I bring a hands-on, industry-driven approach to design — guiding students to build real portfolios and turn creativity into opportunity.",photo:"/Samuel-Adebukola-1.png",gallery:["/Samuel-Adebukola-2.png"],specialties:["Graphic Design","Canva","Figma","Brand Identity","Master Class"],social:{linkedin:"",twitter:"",website:""},order:3,isActive:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},
    {id:"inst-005",name:"Adebukola Israel",title:"Lead Instructor, Professional Class",bio:"My passion is to impact and pass across all the knowledge I have in web design into my students to my very best capability. My mission is that every student leaves the session with something tangible and evident that will serve them from now well into the future. As the Lead Instructor for the Professional Class, I work to inculcate in students the act and art of discipline while carrying out tasks and committing to learning — all by God's grace.",photo:"/Adebukola-Israel.png",gallery:[],specialties:["Web Design","HTML/CSS","Professional Class","Mentoring"],social:{linkedin:"",twitter:"",website:""},order:4,isActive:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},
    {id:"inst-006",name:"Adeleke Esther Precious",title:"Admin Head & Lead Instructor, Basic Class",bio:"My passion is to empower people with practical digital skills that transform their lives and define their career path. My mission for the academy is to provide accessible and quality technology education that equips every student with relevant digital and professional skills. As Admin Head and Lead Instructor for the Basic Class, I'm dedicated to guiding students through computer management and Microsoft Office with clarity, patience and real-world relevance, so that each one leaves confident and capable in today's digital world.",photo:"/Esther-1.png",gallery:["/Esther-2.png"],specialties:["Basic Computer Management","MS Word","PowerPoint","Excel","Basic Class"],social:{linkedin:"",twitter:"",website:""},order:5,isActive:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},
    {id:"inst-002",name:"Daramola Similoluwa Samuel",title:"Co-Instructor, Professional Class",bio:"I'm passionate about being part of a school that doesn't just teach skills, but builds people. What drew me to this academy is its commitment to nurturing creativity and giving students real, practical tools to express themselves — that's something I deeply believe in, and I want to contribute to that vision with everything I've learned as a video editor and storyteller. My mission is to help this school grow into a place where students don't just learn video editing as a technical skill, but discover it as a craft they can be proud of — raising the standard of what students here can create and helping build the school's reputation as a place that produces genuinely skilled, confident creatives.",photo:"/Similoluwa.png.jpeg",gallery:[],specialties:["Video Editing","Storytelling","Professional Class"],social:{linkedin:"",twitter:"",website:""},order:6,isActive:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}
  ];

  const reviews = [];

  const certificates = [];

  console.log("Seeding courses...");
  const r1 = await setKey("courses", courses);
  console.log("courses:", r1);

  console.log("Seeding instructors...");
  const r2 = await setKey("instructors", instructors);
  console.log("instructors:", r2);

  console.log("Seeding reviews...");
  const r3 = await setKey("reviews", reviews);
  console.log("reviews:", r3);

  console.log("Seeding certificates...");
  const r4 = await setKey("certificates", certificates);
  console.log("certificates:", r4);

  console.log("DONE! All 4 keys seeded.");

  // Verify by reading back
  console.log("\n--- Verification ---");
  for (const key of ["courses", "instructors", "reviews", "certificates"]) {
    const vRes = await fetch(`${UPSTASH_URL}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${UPSTASH_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(["GET", key]),
    });
    const vData = await vRes.json();
    if (vData.result) {
      const decoded = JSON.parse(vData.result);
      console.log(`${key}: ${Array.isArray(decoded) ? decoded.length + " records" : "OK"}`);
    } else {
      console.log(`${key}: MISSING`);
    }
  }
}

main().catch(e => { console.error(e); process.exit(1); });
