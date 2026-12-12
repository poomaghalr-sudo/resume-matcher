import { describe, it, expect } from "vitest";
import { analyze, extractSkills, normalize } from "./scoring";

const JD = `Software Engineer Intern. We need JavaScript, TypeScript, Python, REST APIs,
databases and SQL. You will deploy applications to cloud platforms like AWS or Vercel,
use Git and GitHub, and test your code with Jest. Good UI/UX and responsive design
skills are a plus. You will use AI-assisted development tools such as Claude and Cursor.`;

const GOOD_RESUME = `Priya Sharma, priya@example.com, github.com/priya
Skills: JavaScript, TypeScript, Python, REST APIs, SQL, databases, Git, GitHub, AWS, Vercel,
Jest testing, UI/UX, responsive design, deployment on cloud platforms.
Projects: built and deployed an app using AI-assisted development with Claude and Cursor.
Reduced load time by 30%. Education: B.Tech 2027.`;

const WEAK_RESUME = `Ravi Kumar, ravi@example.com
Skills: Microsoft Word, Excel, data entry, typing, customer service, teamwork.
Projects: organised a college cultural event. Education: B.Com 2026. Hobbies: cricket, music.`;

describe("normalize", () => {
  it("lowercases and collapses spaces", () => {
    expect(normalize("  Hello    WORLD \n ok ")).toBe("hello world ok");
  });
});

describe("extractSkills", () => {
  it("finds JavaScript but does not confuse it with Java", () => {
    const found = extractSkills("I know JavaScript very well");
    expect(found.has("JavaScript")).toBe(true);
    expect(found.has("Java")).toBe(false);
  });

  it("finds C++ and C#", () => {
    const found = extractSkills("Experienced in C++ and C# programming");
    expect(found.has("C++")).toBe(true);
    expect(found.has("C#")).toBe(true);
  });

  it("understands aliases like nodejs and REST APIs", () => {
    const found = extractSkills("Built services with nodejs and REST APIs");
    expect(found.has("Node.js")).toBe(true);
    expect(found.has("REST API")).toBe(true);
  });

  it("handles dashes, like AI-assisted development", () => {
    const found = extractSkills("I use AI-assisted development tools daily");
    expect(found.has("AI-Assisted Development")).toBe(true);
  });

  it("returns nothing for text with no skills", () => {
    expect(extractSkills("I enjoy cricket and music").size).toBe(0);
  });
});

describe("analyze", () => {
  it("gives a strong resume a high score", () => {
    expect(analyze(GOOD_RESUME, JD).score).toBeGreaterThanOrEqual(80);
  });

  it("gives an unrelated resume a low score", () => {
    expect(analyze(WEAK_RESUME, JD).score).toBeLessThan(30);
  });

  it("scores the good resume higher than the weak one", () => {
    expect(analyze(GOOD_RESUME, JD).score).toBeGreaterThan(analyze(WEAK_RESUME, JD).score);
  });

  it("always keeps the score between 0 and 100", () => {
    for (const resume of [GOOD_RESUME, WEAK_RESUME, JD]) {
      const { score } = analyze(resume, JD);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    }
  });

  it("lists a skill as missing when the resume lacks it", () => {
    const resume = GOOD_RESUME.replace(/TypeScript, /g, "");
    const names = analyze(resume, JD).skills.missing.map((s) => s.name);
    expect(names).toContain("TypeScript");
  });

  it("lists a skill as matched when the resume has it", () => {
    const names = analyze(GOOD_RESUME, JD).skills.matched.map((s) => s.name);
    expect(names).toContain("Python");
  });

  it("gives the same answer every time for the same input", () => {
    expect(analyze(GOOD_RESUME, JD)).toEqual(analyze(GOOD_RESUME, JD));
  });

  it("does not crash on special characters", () => {
    const weird = GOOD_RESUME + " C++ (c#) [x] $^*+?{}|\\ \u{1F600} <script>alert(1)</script>";
    expect(() => analyze(weird, JD)).not.toThrow();
  });

  it("detects an email in the ATS checks", () => {
    const emailCheck = analyze(GOOD_RESUME, JD).ats.find((a) => a.check.includes("email"));
    expect(emailCheck?.pass).toBe(true);
  });
});

describe("analyze: bad input", () => {
  it("rejects an empty resume", () => {
    expect(() => analyze("", JD)).toThrow("too short");
  });

  it("rejects an empty job description", () => {
    expect(() => analyze(GOOD_RESUME, "")).toThrow("too short");
  });

  it("rejects text that is far too long", () => {
    expect(() => analyze("a ".repeat(20000), JD)).toThrow("too long");
  });

  it("rejects a job description with no usable keywords", () => {
    expect(() => analyze(GOOD_RESUME, "x".repeat(80))).toThrow("keywords");
  });
});