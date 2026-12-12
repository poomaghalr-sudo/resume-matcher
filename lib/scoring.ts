// Resume vs JD scoring engine.
// Pure functions only (no network, no database), so it is easy to test.

export interface SkillHit {
  name: string;
  category: string;
  count: number; // how many times it appears in the text
}

export interface Analysis {
  score: number; // 0 to 100
  verdict: { label: string; message: string };
  skills: { matched: SkillHit[]; missing: SkillHit[]; extra: string[] };
  keywords: { matched: string[]; missing: string[] };
  byCategory: { category: string; matched: number; total: number }[];
  ats: { check: string; pass: boolean; tip: string }[];
  tips: string[];
}

interface SkillDef {
  name: string;
  category: string;
  aliases?: string[];
}

const def = (
  category: string,
  name: string,
  aliases: string[] = []
): SkillDef => ({ name, category, aliases });

export const SKILLS: SkillDef[] = [
  // Languages
  def("Languages", "JavaScript", ["js", "ecmascript", "es6"]),
  def("Languages", "TypeScript", ["ts"]),
  def("Languages", "Python"),
  def("Languages", "Java"),
  def("Languages", "C++", ["cpp"]),
  def("Languages", "C#", ["csharp"]),
  def("Languages", "Golang"),
  def("Languages", "PHP"),
  def("Languages", "Kotlin"),
  def("Languages", "HTML", ["html5"]),
  def("Languages", "CSS", ["css3"]),

  // Frontend
  def("Frontend", "Frontend Development", ["frontend", "front-end", "front end"]),
  def("Frontend", "React", ["reactjs", "react.js"]),
  def("Frontend", "Next.js", ["nextjs", "next js"]),
  def("Frontend", "Vue", ["vue.js", "vuejs"]),
  def("Frontend", "Angular"),
  def("Frontend", "Tailwind CSS", ["tailwind"]),
  def("Frontend", "Bootstrap"),
  def("Frontend", "Redux"),
  def("Frontend", "Responsive Design", ["responsive", "mobile-first"]),
  def("Frontend", "Accessibility", ["a11y", "wcag"]),

  // Backend
  def("Backend", "Backend Development", ["backend", "back-end", "back end"]),
  def("Backend", "Full Stack", ["full-stack", "fullstack"]),
  def("Backend", "Node.js", ["nodejs", "node js", "node"]),
  def("Backend", "Express.js", ["expressjs", "express js"]),
  def("Backend", "Django"),
  def("Backend", "Flask"),
  def("Backend", "FastAPI"),
  def("Backend", "Spring Boot", ["springboot"]),
  def("Backend", "REST API", ["rest apis", "restful", "restful api", "restful apis"]),
  def("Backend", "GraphQL"),
  def("Backend", "Microservices"),
  def("Backend", "Authentication", ["jwt", "oauth"]),

  // Databases
  def("Databases", "SQL"),
  def("Databases", "Databases", ["database", "dbms", "rdbms"]),
  def("Databases", "MySQL"),
  def("Databases", "PostgreSQL", ["postgres"]),
  def("Databases", "MongoDB", ["mongo"]),
  def("Databases", "SQLite"),
  def("Databases", "Redis"),
  def("Databases", "Firebase"),
  def("Databases", "Supabase"),
  def("Databases", "Prisma"),

  // Cloud and DevOps
  def("Cloud & DevOps", "Cloud Platforms", [
    "cloud",
    "cloud hosting",
    "cloud platform",
    "cloud deployment",
    "cloud computing",
  ]),
  def("Cloud & DevOps", "AWS", ["amazon web services"]),
  def("Cloud & DevOps", "Azure"),
  def("Cloud & DevOps", "Google Cloud", ["gcp", "google cloud platform"]),
  def("Cloud & DevOps", "Vercel"),
  def("Cloud & DevOps", "Netlify"),
  def("Cloud & DevOps", "Docker"),
  def("Cloud & DevOps", "Kubernetes", ["k8s"]),
  def("Cloud & DevOps", "CI/CD", ["cicd", "continuous integration"]),
  def("Cloud & DevOps", "Linux"),
  def("Cloud & DevOps", "Git"),
  def("Cloud & DevOps", "GitHub"),
  def("Cloud & DevOps", "GitLab"),
  def("Cloud & DevOps", "Deployment", ["deploy", "deployed", "deploying", "deployments"]),
  def("Cloud & DevOps", "Environment Configuration", [
    "environment configurations",
    "environment variables",
    "env configuration",
  ]),

  // AI and tools
  def("AI & Tools", "AI-Assisted Development", [
    "ai assisted",
    "ai coding",
    "ai coding tools",
    "ai-powered development",
  ]),
  def("AI & Tools", "Claude", ["claude code"]),
  def("AI & Tools", "ChatGPT", ["codex", "openai"]),
  def("AI & Tools", "Cursor"),
  def("AI & Tools", "GitHub Copilot", ["copilot"]),
  def("AI & Tools", "Prompt Engineering"),
  def("AI & Tools", "LLM", ["llms", "large language model", "large language models"]),
  def("AI & Tools", "Machine Learning", ["ml"]),
  def("AI & Tools", "Deep Learning"),
  def("AI & Tools", "NLP", ["natural language processing"]),
  def("AI & Tools", "Agentic AI", ["agentic", "ai agents", "agentic workflows"]),
  def("AI & Tools", "Generative AI", ["gen ai", "genai"]),

  // Testing and quality
  def("Testing & QA", "Testing", ["software testing", "test cases"]),
  def("Testing & QA", "Unit Testing", ["unit tests"]),
  def("Testing & QA", "Automated Testing", ["test automation", "automation testing"]),
  def("Testing & QA", "Jest"),
  def("Testing & QA", "Vitest"),
  def("Testing & QA", "Pytest"),
  def("Testing & QA", "Playwright"),
  def("Testing & QA", "Cypress"),
  def("Testing & QA", "Selenium"),
  def("Testing & QA", "Postman"),
  def("Testing & QA", "QA", ["quality assurance"]),
  def("Testing & QA", "Debugging", ["debug", "troubleshoot", "troubleshooting"]),

  // Design
  def("Design", "UI/UX", ["ux/ui", "ui and ux", "ui & ux", "ui ux", "ux design", "ui design"]),
  def("Design", "Figma"),
  def("Design", "Typography"),
  def("Design", "Colour Theory", ["color theory", "colour combinations", "color combinations"]),
  def("Design", "Layouts", ["layout"]),
  def("Design", "Wireframing", ["wireframes"]),
  def("Design", "Prototyping", ["prototype", "prototypes"]),
  def("Design", "Design Systems", ["design system"]),
  def("Design", "Canva"),

  // Practices
  def("Practices", "Agile", ["scrum"]),
  def("Practices", "SDLC", [
    "software development lifecycle",
    "software development life cycle",
  ]),
  def("Practices", "Code Review", ["code reviews"]),
  def("Practices", "Data Structures", ["algorithms"]),
  def("Practices", "OOP", ["object-oriented", "object oriented"]),
  def("Practices", "Problem Solving", ["problem-solving"]),
  def("Practices", "Communication"),
  def("Practices", "Ownership"),
];

const STOPWORDS = new Set(
  (
    "a about above after again all also am an and any are as at be because been before being below between both but by " +
    "can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its " +
    "just me more most my no nor not of off on once only or other our out over own same she should so some such than that the their them then " +
    "there these they this those through to too under until up very was we were what when where which while who whom why will with would you your " +
    "ability able including include includes etc using use used work working well strong good new must may per via within across year years " +
    "candidate candidates role roles company team join looking seeking required preferred responsibilities qualifications requirements " +
    "experience eligible eligibility package employment type full time fresher intern internship post degree bachelor knowledge understanding " +
    "basic hands practical excellent continuously willingness"
  ).split(" ")
);

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‐-―−]/g, "-") // fancy dashes to a normal dash
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
}

// Builds a regex that matches a term as a whole word.
// "java" must not match inside "javascript", and "c++" must work too.
function termRegex(term: string): RegExp {
  const parts = normalize(term).split(/[\s-]+/).map(escapeRegex);
  const body = parts.join("[\\s\\-]+");
  return new RegExp(`(?<![a-z0-9+#])${body}(?![a-z0-9+#])`, "g");
}

const COMPILED = SKILLS.map((s) => ({
  skill: s,
  regexes: [s.name, ...(s.aliases ?? [])].map(termRegex),
}));

export function extractSkills(text: string): Map<string, SkillHit> {
  const t = normalize(text);
  const found = new Map<string, SkillHit>();
  for (const { skill, regexes } of COMPILED) {
    let count = 0;
    for (const re of regexes) {
      re.lastIndex = 0;
      count += (t.match(re) ?? []).length;
    }
    if (count > 0) {
      found.set(skill.name, { name: skill.name, category: skill.category, count });
    }
  }
  return found;
}

function stem(word: string): string {
  if (word.length <= 5) return word;
  return word.replace(/(ations?|ments?|ness|ings?|ies|ied|ed|es|s)$/, "");
}

function tokens(text: string): string[] {
  return normalize(text)
    .split(/[^a-z0-9+#.]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter((w) => w.length >= 3 && !/^\d+$/.test(w));
}

// Words that already belong to a known skill (so we do not count them twice)
const SKILL_WORDS = new Set(
  SKILLS.flatMap((s) => [s.name, ...(s.aliases ?? [])])
    .flatMap((x) => normalize(x).split(/[^a-z0-9+#.]+/))
    .map(stem)
);

function topKeywords(jd: string, limit = 12): string[] {
  const counts = new Map<string, number>();
  for (const w of tokens(jd)) {
    if (STOPWORDS.has(w)) continue;
    const s = stem(w);
    if (SKILL_WORDS.has(s) || STOPWORDS.has(s)) continue;
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([w]) => w);
}

function weightOf(count: number): number {
  return 1 + 0.5 * Math.min(count - 1, 2); // mentioned more in the JD = matters more
}

function verdictFor(score: number): { label: string; message: string } {
  if (score >= 80)
    return { label: "Strong match", message: "Your resume speaks this job's language. Polish and apply." };
  if (score >= 60)
    return { label: "Good match", message: "You are close. Add the missing keywords you genuinely have." };
  if (score >= 40)
    return { label: "Fair match", message: "Some gaps. Tailor your skills and projects to this job." };
  return { label: "Low match", message: "Big gaps. Build or add relevant projects before applying." };
}

function atsChecks(resume: string) {
  const t = normalize(resume);
  const words = t.split(" ").filter(Boolean).length;
  const has = (re: RegExp) => re.test(t);
  return [
    {
      check: "Has an email address",
      pass: has(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/),
      tip: "Put your email at the top as plain text.",
    },
    {
      check: "Has a GitHub or LinkedIn link",
      pass: has(/github\.com|linkedin\.com/),
      tip: "Recruiters for tech roles check GitHub or LinkedIn first.",
    },
    {
      check: "Has a Skills section",
      pass: has(/\bskills\b/),
      tip: 'Add a heading named exactly "Skills" or "Technical Skills".',
    },
    {
      check: "Has a Projects section",
      pass: has(/\bprojects?\b/),
      tip: 'Add a "Projects" section. Freshers are hired on projects.',
    },
    {
      check: "Has an Education section",
      pass: has(/\beducation\b/),
      tip: 'Add an "Education" heading with your degree and year.',
    },
    {
      check: "Shows measurable results (numbers or %)",
      pass: has(/\d+\s?%|\b\d+\+/),
      tip: 'Add numbers, like "reduced load time by 30%" or "used by 50+ people".',
    },
    {
      check: "Good length (150 to 1000 words)",
      pass: words >= 150 && words <= 1000,
      tip: words < 150 ? "Your resume looks too short." : "Your resume looks too long. Keep it to one page.",
    },
  ];
}

export function analyze(resumeText: string, jdText: string): Analysis {
  if (typeof resumeText !== "string" || typeof jdText !== "string") {
    throw new Error("Resume and job description must be text.");
  }
  const resume = resumeText.trim();
  const jd = jdText.trim();
  if (resume.length < 50) throw new Error("Your resume text is too short. Paste the full resume.");
  if (jd.length < 50) throw new Error("The job description is too short. Paste the full job description.");
  if (resume.length > 30000 || jd.length > 30000) {
    throw new Error("Text is too long. Please keep each part under 30,000 characters.");
  }

  const jdSkills = extractSkills(jd);
  const resumeSkills = extractSkills(resume);

  const matched: SkillHit[] = [];
  const missing: SkillHit[] = [];
  let matchedWeight = 0;
  let totalWeight = 0;
  for (const hit of jdSkills.values()) {
    const w = weightOf(hit.count);
    totalWeight += w;
    if (resumeSkills.has(hit.name)) {
      matched.push(hit);
      matchedWeight += w;
    } else {
      missing.push(hit);
    }
  }
  const byImportance = (a: SkillHit, b: SkillHit) => b.count - a.count || a.name.localeCompare(b.name);
  matched.sort(byImportance);
  missing.sort(byImportance);

  const extra = [...resumeSkills.values()]
    .filter((h) => !jdSkills.has(h.name))
    .map((h) => h.name)
    .slice(0, 12);

  // General keywords (non-skill words the JD repeats, like "applications", "ownership")
  const jdWords = topKeywords(jd);
  const resumeStems = new Set(tokens(resume).map(stem));
  const kwMatched = jdWords.filter((w) => resumeStems.has(w));
  const kwMissing = jdWords.filter((w) => !resumeStems.has(w));

  const skillRatio = totalWeight > 0 ? matchedWeight / totalWeight : 0;
  const kwRatio = jdWords.length > 0 ? kwMatched.length / jdWords.length : 0;

  let raw: number;
  if (totalWeight > 0 && jdWords.length >= 3) raw = 0.75 * skillRatio + 0.25 * kwRatio;
  else if (totalWeight > 0) raw = skillRatio;
  else if (jdWords.length >= 3) raw = kwRatio;
  else {
    throw new Error("Could not find enough keywords in the job description. Paste the full text.");
  }
  const score = Math.max(0, Math.min(100, Math.round(raw * 100)));

  const cats = new Map<string, { matched: number; total: number }>();
  for (const hit of jdSkills.values()) {
    const c = cats.get(hit.category) ?? { matched: 0, total: 0 };
    c.total += 1;
    if (resumeSkills.has(hit.name)) c.matched += 1;
    cats.set(hit.category, c);
  }
  const byCategory = [...cats.entries()]
    .map(([category, v]) => ({ category, ...v }))
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category));

  const ats = atsChecks(resume);

  const tips: string[] = [];
  for (const m of missing.slice(0, 5)) {
    tips.push(
      m.category === "Practices"
        ? `Show "${m.name}" in a project or experience bullet, with a real example.`
        : `Add "${m.name}" to your Skills section if you have used it. If not, build a small project with it first.`
    );
  }
  if (kwMissing.length > 0) {
    tips.push(`Use the job's own words where they are true for you: ${kwMissing.slice(0, 5).join(", ")}.`);
  }
  for (const a of ats.filter((x) => !x.pass).slice(0, 2)) tips.push(a.tip);

  return {
    score,
    verdict: verdictFor(score),
    skills: { matched, missing, extra },
    keywords: { matched: kwMatched, missing: kwMissing },
    byCategory,
    ats,
    tips,
  };
}
