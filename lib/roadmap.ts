// Upskilling roadmap: for each missing skill, a rough time to learn the basics,
// a small first project, and a free place to learn. Pure data and pure functions.
//
// Times are rough estimates for a beginner studying 1 to 2 hours a day.
// They are a guide, not a promise.

import type { SkillHit } from "./scoring";

export interface Resource {
  label: string;
  url: string;
}

export interface RoadmapEntry {
  days: number; // rough days to learn the basics
  project: string; // a small first project to prove the skill
  resource?: Resource;
}

export interface RoadmapItem extends RoadmapEntry {
  skill: string;
  category: string;
  count: number; // times the job description mentions it
}

const r = (days: number, project: string, label?: string, url?: string): RoadmapEntry => ({
  days,
  project,
  resource: label && url ? { label, url } : undefined,
});

// Keys must match skill names in SKILLS (lib/scoring.ts). A test checks this.
export const ROADMAP: Record<string, RoadmapEntry> = {
  // Languages
  JavaScript: r(21, "A to-do list app that saves items in the browser", "javascript.info", "https://javascript.info"),
  TypeScript: r(10, "Convert one small JavaScript project to TypeScript", "TypeScript handbook", "https://www.typescriptlang.org/docs/handbook/typescript-from-scratch.html"),
  Python: r(21, "A script that cleans a CSV file and prints a summary", "Official Python tutorial", "https://docs.python.org/3/tutorial/"),
  Java: r(30, "A command-line library manager using classes", "Dev.java learn", "https://dev.java/learn/"),
  HTML: r(5, "A one-page personal profile page", "MDN learn web development", "https://developer.mozilla.org/en-US/docs/Learn_web_development"),
  CSS: r(7, "Style that profile page so it works on phone and laptop", "MDN learn web development", "https://developer.mozilla.org/en-US/docs/Learn_web_development"),

  // Frontend
  "Frontend Development": r(21, "A weather page that calls a free API and shows the result", "MDN learn web development", "https://developer.mozilla.org/en-US/docs/Learn_web_development"),
  React: r(21, "A notes app with add, edit and delete", "react.dev learn", "https://react.dev/learn"),
  "Next.js": r(10, "A small blog with two pages and one API route", "Next.js Learn", "https://nextjs.org/learn"),
  "Tailwind CSS": r(5, "Rebuild one of your Figma screens with Tailwind", "Tailwind docs", "https://tailwindcss.com/docs"),
  "Responsive Design": r(4, "Make a page that looks good on phone, tablet and laptop", "web.dev Learn Responsive Design", "https://web.dev/learn/design"),
  Accessibility: r(4, "Fix colour contrast and keyboard use on one page", "web.dev Learn Accessibility", "https://web.dev/learn/accessibility"),

  // Backend
  "Backend Development": r(21, "A small server with 3 routes that read and save data", "Node.js learn", "https://nodejs.org/en/learn"),
  "Full Stack": r(30, "A notes app with a page, an API and a database", "The Odin Project", "https://www.theodinproject.com"),
  "Node.js": r(14, "A small server that returns JSON", "Node.js learn", "https://nodejs.org/en/learn"),
  "Express.js": r(7, "A to-do API with GET, POST and DELETE", "Express guide", "https://expressjs.com/en/starter/installing.html"),
  Django: r(21, "A blog with login", "Django tutorial", "https://docs.djangoproject.com/en/stable/intro/tutorial01/"),
  Flask: r(7, "A tiny API that returns JSON", "Flask quickstart", "https://flask.palletsprojects.com/en/stable/quickstart/"),
  FastAPI: r(7, "A tiny API with automatic docs", "FastAPI tutorial", "https://fastapi.tiangolo.com/tutorial/"),
  "REST API": r(7, "A to-do API with GET, POST, PUT and DELETE, tested with Postman", "MDN HTTP overview", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview"),
  Authentication: r(7, "Add sign up and login to a small app", "OWASP authentication cheat sheet", "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html"),

  // Databases
  SQL: r(14, "A student marks database with 3 tables and 10 queries", "SQLBolt", "https://sqlbolt.com"),
  Databases: r(14, "Design a small database for a food-order app", "SQLBolt", "https://sqlbolt.com"),
  MySQL: r(7, "Load a sample table and run 10 queries", "MySQL tutorial", "https://dev.mysql.com/doc/refman/8.0/en/tutorial.html"),
  PostgreSQL: r(10, "Store the scan history of an app in Postgres", "PostgreSQL tutorial", "https://www.postgresql.org/docs/current/tutorial.html"),
  MongoDB: r(7, "Save and read notes from MongoDB", "MongoDB University", "https://learn.mongodb.com"),
  SQLite: r(4, "A notes script that saves to a local database file", "SQLite tutorial", "https://www.sqlitetutorial.net"),
  Firebase: r(7, "A login page and a saved-notes list", "Firebase docs", "https://firebase.google.com/docs/web/setup"),
  Supabase: r(7, "A table, a login and one saved list", "Supabase docs", "https://supabase.com/docs"),

  // Cloud and DevOps
  "Cloud Platforms": r(7, "Deploy one app on a free tier and write what each step did", "Vercel docs", "https://vercel.com/docs"),
  AWS: r(21, "Host a static website on S3", "AWS getting started", "https://aws.amazon.com/getting-started/"),
  Azure: r(14, "Deploy a small web app on Azure App Service", "Microsoft Learn Azure", "https://learn.microsoft.com/en-us/training/azure/"),
  "Google Cloud": r(14, "Run a small container on Cloud Run", "Google Cloud Skills Boost", "https://www.cloudskillsboost.google"),
  Vercel: r(1, "Deploy any Next.js app from GitHub (you just did this)", "Vercel docs", "https://vercel.com/docs"),
  Netlify: r(1, "Deploy a static site from GitHub", "Netlify docs", "https://docs.netlify.com"),
  Docker: r(10, "Put a small app in a container and run it", "Docker get started", "https://docs.docker.com/get-started/"),
  Kubernetes: r(30, "Run one container on a local cluster", "Kubernetes basics", "https://kubernetes.io/docs/tutorials/kubernetes-basics/"),
  "CI/CD": r(5, "A GitHub Action that runs your tests on every push", "GitHub Actions docs", "https://docs.github.com/en/actions/get-started/quickstart"),
  Linux: r(14, "Practise 30 common commands in a terminal", "Linux Journey", "https://linuxjourney.com"),
  Git: r(4, "Make a repo, a branch and a pull request", "Pro Git book", "https://git-scm.com/book/en/v2"),
  GitHub: r(3, "Push a project and write a clear README", "GitHub Skills", "https://skills.github.com"),
  Deployment: r(3, "Deploy one app and note the build and environment steps", "Vercel docs", "https://vercel.com/docs"),
  "Environment Configuration": r(2, "Move a secret key into an environment variable", "Vercel environment variables", "https://vercel.com/docs/environment-variables"),

  // AI and tools
  "AI-Assisted Development": r(7, "Build a small feature with an AI tool, then review every line it wrote", "Claude Code docs", "https://docs.claude.com/en/docs/claude-code/overview"),
  Claude: r(3, "Use Claude to explain, then fix, a bug in your own code", "Claude docs", "https://docs.claude.com"),
  ChatGPT: r(3, "Use it to explain a bug, then confirm the fix yourself", "OpenAI docs", "https://platform.openai.com/docs"),
  Cursor: r(3, "Build one small feature using Cursor", "Cursor docs", "https://docs.cursor.com"),
  "GitHub Copilot": r(3, "Write one function with Copilot and test it", "GitHub Copilot docs", "https://docs.github.com/en/copilot"),
  "Prompt Engineering": r(5, "Write 5 prompts for one task and compare the answers", "Prompt engineering guide", "https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/overview"),
  LLM: r(10, "A small app that sends a question to an LLM API and shows the answer", "Claude docs", "https://docs.claude.com"),
  "Machine Learning": r(30, "Train a simple classifier on a public dataset", "Google ML crash course", "https://developers.google.com/machine-learning/crash-course"),
  "Deep Learning": r(30, "Train a small image classifier", "fast.ai course", "https://course.fast.ai"),
  NLP: r(21, "Classify short reviews as positive or negative", "Hugging Face NLP course", "https://huggingface.co/learn/nlp-course"),
  "Agentic AI": r(10, "An AI helper that uses 2 tools to finish one task", "Claude docs", "https://docs.claude.com"),
  "Generative AI": r(7, "Generate text and images with a free tool and compare", "Google Generative AI learning path", "https://www.cloudskillsboost.google"),

  // Testing and QA
  Testing: r(7, "Write 10 tests for one of your projects", "Vitest guide", "https://vitest.dev/guide/"),
  "Unit Testing": r(5, "Test 3 functions with normal and edge-case inputs", "Vitest guide", "https://vitest.dev/guide/"),
  "Automated Testing": r(7, "Run your tests automatically on every push", "GitHub Actions docs", "https://docs.github.com/en/actions/get-started/quickstart"),
  Jest: r(4, "Write 10 tests for a small function file", "Jest docs", "https://jestjs.io/docs/getting-started"),
  Vitest: r(3, "Add 10 tests to a project", "Vitest guide", "https://vitest.dev/guide/"),
  Pytest: r(4, "Write 10 tests for a Python script", "pytest docs", "https://docs.pytest.org/en/stable/getting-started.html"),
  Playwright: r(5, "Automate one login flow in a browser", "Playwright docs", "https://playwright.dev/docs/intro"),
  Cypress: r(5, "Automate one form in a browser", "Cypress docs", "https://docs.cypress.io/app/get-started/why-cypress"),
  Selenium: r(7, "Automate a search in a browser", "Selenium docs", "https://www.selenium.dev/documentation/"),
  Postman: r(2, "Test every route of a small API and save the collection", "Postman Learning Center", "https://learning.postman.com"),
  QA: r(5, "Write a test checklist and bug report for any app", "Ministry of Testing", "https://www.ministryoftesting.com"),
  Debugging: r(3, "Fix 3 bugs using the browser dev tools and breakpoints", "Chrome DevTools docs", "https://developer.chrome.com/docs/devtools"),

  // Design (you are already strong here)
  "UI/UX": r(3, "Write a short case study for one project you designed"),
  Figma: r(2, "Refresh one screen and share its prototype link", "Figma help", "https://help.figma.com"),

  // Practices
  Agile: r(2, "Plan one project in sprints on a free Trello or GitHub Projects board", "Atlassian Agile guide", "https://www.atlassian.com/agile"),
  SDLC: r(2, "Write the 6 stages of one project you built, in your own words"),
  "Code Review": r(3, "Review one pull request and write 5 comments", "Google code review guide", "https://google.github.io/eng-practices/review/"),
  "Data Structures": r(30, "Solve 30 easy problems on arrays, strings and hash maps", "NeetCode roadmap", "https://neetcode.io/roadmap"),
  OOP: r(7, "A small library system using classes", "Python classes tutorial", "https://docs.python.org/3/tutorial/classes.html"),
  "Problem Solving": r(14, "Solve 20 easy coding problems and write your approach for each", "NeetCode roadmap", "https://neetcode.io/roadmap"),
  Communication: r(1, "Add one resume bullet with a clear result, in one sentence"),
  Ownership: r(1, "Write one bullet about a project you took from idea to launch"),
};

// Used when a skill has no entry above, so the roadmap never shows a blank.
const FALLBACK_DAYS: Record<string, number> = {
  Languages: 21,
  Frontend: 14,
  Backend: 14,
  Databases: 10,
  "Cloud & DevOps": 10,
  "AI & Tools": 7,
  "Testing & QA": 5,
  Design: 5,
  Practices: 5,
};

export function entryFor(skill: string, category: string): RoadmapEntry {
  return (
    ROADMAP[skill] ?? {
      days: FALLBACK_DAYS[category] ?? 7,
      project: `Build one small project that uses ${skill}, then add it to your resume`,
    }
  );
}

// Keeps the order of the missing list (the job's most repeated skills come first).
export function buildRoadmap(missing: SkillHit[], limit = missing.length): RoadmapItem[] {
  return missing.slice(0, Math.max(0, limit)).map((m) => ({
    skill: m.name,
    category: m.category,
    count: m.count,
    ...entryFor(m.name, m.category),
  }));
}

export function formatDuration(days: number): string {
  const d = Math.max(1, Math.round(days));
  if (d < 7) return `${d} day${d === 1 ? "" : "s"}`;
  const weeks = Math.round(d / 7);
  return `${weeks} week${weeks === 1 ? "" : "s"}`;
}

export function totalDays(items: RoadmapItem[]): number {
  return items.reduce((sum, i) => sum + i.days, 0);
}