import { describe, it, expect } from "vitest";
import { POST } from "./route";

const JD = `Software Engineer Intern. We need JavaScript, TypeScript, Python, REST APIs,
databases and SQL. You will deploy applications to cloud platforms like AWS or Vercel,
use Git and GitHub, and test your code with Jest. Good UI/UX and responsive design
skills are a plus. You will use AI-assisted development tools such as Claude and Cursor.`;

const RESUME = `Priya Sharma, priya@example.com, github.com/priya
Skills: JavaScript, Python, REST APIs, SQL, Git, GitHub, AWS, Jest testing, UI/UX.
Projects: built and deployed an app using AI-assisted development with Claude.
Education: B.Tech 2027.`;

function call(body: string) {
  return POST(
    new Request("http://localhost/api/analyze", { method: "POST", body })
  );
}

describe("POST /api/analyze", () => {
  it("returns a score for valid input", async () => {
    const res = await call(JSON.stringify({ resume: RESUME, jd: JD }));
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(typeof data.score).toBe("number");
    expect(data.score).toBeGreaterThan(0);
    expect(data.score).toBeLessThanOrEqual(100);
  });

  it("returns 400 for invalid JSON", async () => {
    const res = await call("this is not json");
    expect(res.status).toBe(400);
  });

  it("returns 400 when a field is missing", async () => {
    const res = await call(JSON.stringify({ resume: RESUME }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when a field is not text", async () => {
    const res = await call(JSON.stringify({ resume: 123, jd: JD }));
    expect(res.status).toBe(400);
  });

  it("returns 400 with a helpful message for a too-short resume", async () => {
    const res = await call(JSON.stringify({ resume: "hi", jd: JD }));
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.error).toContain("too short");
  });

  it("returns 413 for a huge request", async () => {
    const res = await call(JSON.stringify({ resume: "a".repeat(150000), jd: JD }));
    expect(res.status).toBe(413);
  });

  it("returns 400 for a JSON null body", async () => {
    const res = await call("null");
    expect(res.status).toBe(400);
  });
});