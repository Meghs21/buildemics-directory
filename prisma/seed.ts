/* Seeds 10 sample student profiles plus one demo account for reviewers.
 * Run: npm run db:seed  (re-running is safe: it upserts by email). */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { GoogleGenAI } from "@google/genai";

const db = new PrismaClient();

type S = {
  name: string; grade: string; school: string; city: string; headline: string; bio: string;
  skills: string[]; subjects: string[]; featured?: string;
  research?: { title: string; summary: string; mentor?: string; year?: string }[];
  projects?: { title: string; summary: string; tech: string[]; url?: string }[];
  links?: { label: string; url: string }[];
};

const students: S[] = [
  {
    name: "Aanya Iyer", grade: "Grade 12", school: "National Public School, HSR Layout", city: "Bengaluru",
    headline: "Measuring microplastics in Bengaluru's lakes", featured: "Buildemics Research Programme, Summer 2026",
    bio: "Aanya studies freshwater pollution. She sampled three Bengaluru lakes and built a low-cost filtration method to count microplastic particles.",
    skills: ["Field Sampling", "Microscopy", "Python", "Pandas", "Scientific Writing"], subjects: ["Environmental Science", "Chemistry"],
    research: [{ title: "Microplastic density in Bellandur, Agara and Ulsoor lakes", summary: "Collected 45 water samples over six weeks and found particle counts were highest near storm-water inlets. Presented as a poster at the Buildemics showcase.", mentor: "PhD mentor, Environmental Engineering", year: "2026" }],
    projects: [{ title: "LakeWatch dashboard", summary: "Built a small dashboard that plots sample results by location and date.", tech: ["Python", "Streamlit"] }],
    links: [{ label: "GitHub", url: "https://github.com/example/lakewatch" }],
  },
  {
    name: "Rohan Mehta", grade: "Grade 11", school: "Delhi Public School, Pune", city: "Pune",
    headline: "Predicting monsoon rainfall with simple machine learning", featured: "Buildemics Research Programme, Winter 2025",
    bio: "Rohan works on climate data. He compared linear and tree-based models for district-level monsoon rainfall in Maharashtra.",
    skills: ["Python", "Scikit-learn", "Data Visualisation", "Statistics"], subjects: ["Climate Science", "Computer Science"],
    research: [{ title: "Short-range monsoon rainfall prediction for Maharashtra districts", summary: "Used 30 years of IMD rainfall data; a gradient-boosted model beat a seasonal baseline by 18% mean absolute error.", mentor: "PhD mentor, Atmospheric Sciences", year: "2025" }],
    projects: [{ title: "Rain or Shine bot", summary: "Telegram bot that sends a daily rain probability for the user's district.", tech: ["Python", "Telegram API"] }],
  },
  {
    name: "Meera Krishnan", grade: "Grade 12", school: "Chettinad Vidyashram", city: "Chennai",
    headline: "Protein folding and drug targets for tuberculosis", featured: "Buildemics Research Programme, Summer 2026",
    bio: "Meera is interested in computational biology. She docked candidate molecules against a tuberculosis enzyme using open-source tools.",
    skills: ["Molecular Docking", "PyMOL", "AutoDock Vina", "Python", "Literature Review"], subjects: ["Biology", "Chemistry"],
    research: [{ title: "In-silico screening of inhibitors for M. tuberculosis InhA", summary: "Screened 120 compounds and shortlisted five with strong predicted binding; wrote a 12-page report reviewed by her mentor.", mentor: "PhD mentor, Biochemistry", year: "2026" }],
  },
  {
    name: "Kabir Singh", grade: "Grade 10", school: "The Shri Ram School", city: "Gurugram",
    headline: "Robotics and assistive devices for the visually impaired",
    bio: "Kabir builds hardware. His ultrasonic walking-stick attachment vibrates when an obstacle is close.",
    skills: ["Arduino", "C++", "3D Printing", "Circuit Design"], subjects: ["Physics", "Engineering"],
    projects: [
      { title: "SenseStick", summary: "Ultrasonic obstacle detector that clips onto a cane and gives haptic feedback; tested with two users.", tech: ["Arduino", "Ultrasonic Sensor", "Fusion 360"] },
      { title: "School robotics club", summary: "Co-founded the club and ran weekly sessions for 20 juniors.", tech: [] },
    ],
  },
  {
    name: "Ishita Rao", grade: "Grade 11", school: "Sri Kumaran Children's Home", city: "Bengaluru",
    headline: "Using NLP to detect misinformation in regional-language news",
    bio: "Ishita works on language technology for Kannada. She built a small labelled dataset and a classifier for misleading headlines.",
    skills: ["Python", "NLP", "Hugging Face", "Data Labelling"], subjects: ["Computer Science", "Linguistics"],
    research: [{ title: "Detecting misleading Kannada news headlines", summary: "Labelled 1,200 headlines and fine-tuned a multilingual model reaching 81% F1.", year: "2026" }],
    links: [{ label: "GitHub", url: "https://github.com/example/kannada-misinfo" }],
  },
  {
    name: "Arjun Nair", grade: "Grade 12", school: "Bhavan's Vidya Mandir", city: "Kochi",
    headline: "Studying mangrove carbon storage along the Kerala coast",
    bio: "Arjun combines fieldwork and satellite data to estimate how much carbon mangroves in Kochi store.",
    skills: ["Remote Sensing", "QGIS", "Google Earth Engine", "Field Sampling"], subjects: ["Environmental Science", "Geography", "Climate Science"],
    research: [{ title: "Mangrove canopy change in Kochi, 2015–2025", summary: "Mapped a 9% loss in canopy using Sentinel-2 imagery and estimated the carbon impact.", year: "2025" }],
  },
  {
    name: "Sara Khan", grade: "Grade 9", school: "Cathedral & John Connon School", city: "Mumbai",
    headline: "Young mathematician exploring number theory puzzles",
    bio: "Sara enjoys olympiad mathematics and writes short explainers on number theory for her school magazine.",
    skills: ["Problem Solving", "LaTeX", "Mathematical Writing"], subjects: ["Mathematics"],
    projects: [{ title: "Prime Patterns blog", summary: "Wrote eight illustrated posts on primes and modular arithmetic for younger students.", tech: ["LaTeX"] }],
  },
  {
    name: "Dev Patel", grade: "Grade 11", school: "Ahmedabad International School", city: "Ahmedabad",
    headline: "Building apps that help small shops go digital",
    bio: "Dev is a self-taught developer. He built an inventory app now used by three shops in his neighbourhood.",
    skills: ["React", "TypeScript", "Firebase", "UI Design"], subjects: ["Computer Science", "Economics"],
    projects: [{ title: "DukaanBook", summary: "Inventory and billing web app for kirana stores with offline support.", tech: ["React", "Firebase"], url: "https://example.com/dukaanbook" }],
  },
  {
    name: "Nandini Das", grade: "Grade 12", school: "South Point School", city: "Kolkata",
    headline: "Neuroscience of sleep and memory in teenagers",
    bio: "Nandini surveyed 200 students on sleep habits and compared them with recall-test performance.",
    skills: ["Survey Design", "R", "Statistics", "Scientific Writing"], subjects: ["Psychology", "Biology"],
    research: [{ title: "Sleep duration and short-term recall in Grade 9–12 students", summary: "Students sleeping under six hours scored 14% lower on a word-recall task; results written up as a short paper.", year: "2026" }],
  },
  {
    name: "Vihaan Reddy", grade: "Grade 10", school: "Oakridge International School", city: "Hyderabad",
    headline: "Solar-powered water purification for rural schools",
    bio: "Vihaan designed a low-cost solar still and tested its output across a Hyderabad summer.",
    skills: ["Prototyping", "Thermodynamics", "Data Logging", "Arduino"], subjects: ["Physics", "Environmental Science"],
    projects: [{ title: "SunStill", summary: "Solar still that produced up to 2.1 litres of clean water a day in testing; logged temperatures with an Arduino.", tech: ["Arduino", "DHT22"] }],
  },
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function embedText(text: string): Promise<number[]> {
  if (!process.env.GEMINI_API_KEY) return [];
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const r = await ai.models.embedContent({
      model: process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001",
      contents: text,
      config: { taskType: "RETRIEVAL_DOCUMENT", outputDimensionality: 768 },
    });
    return r.embeddings?.[0]?.values ?? [];
  } catch (e) {
    console.warn("embedding skipped:", (e as Error).message);
    return [];
  }
}

async function main() {
  const placeholderHash = await bcrypt.hash(crypto.randomUUID(), 10); // sample students cannot log in

  for (const s of students) {
    const email = `${slug(s.name)}@sample.buildemics.test`;
    const text = [s.name, s.grade, s.school, s.headline, s.bio, s.subjects.join(", "), s.skills.join(", "),
      ...(s.research ?? []).map((r) => `Research: ${r.title}. ${r.summary}`),
      ...(s.projects ?? []).map((p) => `Project: ${p.title}. ${p.summary}`)].join("\n");
    const data = {
      name: s.name, grade: s.grade, school: s.school, city: s.city, headline: s.headline, bio: s.bio,
      skills: s.skills, subjects: s.subjects,
      research: (s.research ?? []).map((r) => ({ role: "", url: "", mentor: "", year: "", ...r })),
      projects: (s.projects ?? []).map((p) => ({ url: "", ...p })),
      links: s.links ?? [],
      contactEmail: email, hideEmail: true,
      consent: true, consentAt: new Date(), published: true,
      featured: !!s.featured, programme: s.featured ?? "",
      embedding: await embedText(text),
    };
    await db.user.upsert({
      where: { email },
      update: { profile: { update: data } },
      create: { email, passwordHash: placeholderHash, profile: { create: { slug: slug(s.name), ...data } } },
    });
    console.log("seeded", s.name);
  }

  // Demo account for reviewers (also an admin, so the featured flag can be tried).
  const demoEmail = process.env.DEMO_EMAIL;
  const demoPassword = process.env.DEMO_PASSWORD;
  if (demoEmail && demoPassword) {
    const passwordHash = await bcrypt.hash(demoPassword, 10);
    await db.user.upsert({
      where: { email: demoEmail },
      update: { passwordHash, isAdmin: true },
      create: { email: demoEmail, passwordHash, isAdmin: true, profile: { create: { slug: "demo-student", skills: [], subjects: [], embedding: [] } } },
    });
    console.log("demo account ready:", demoEmail);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
