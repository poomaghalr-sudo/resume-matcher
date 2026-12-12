import { describe, it, expect } from "vitest";
import { SKILLS, analyze } from "./scoring";
import { ROADMAP, entryFor, buildRoadmap, formatDuration, totalDays } from "./roadmap";

describe("roadmap data", () => {
  it("every roadmap key is a real skill name", () => {
    const names = new Set(SKILLS.map((s) => s.name));
    const unknown = Object.keys(ROADMAP).filter((k) => !names.has(k));
    expect(unknown).toEqual([]);
  });

  it("every skill gets a usable entry (data or fallback)", () => {
    for (const s of SKILLS) {
      const e = entryFor(s.name, s.category);
      expect(e.days).toBeGreaterThan(0);
      expect(e.project.length).toBeGreaterThan(10);
    }
  });

  it("every link is https", () => {
    for (const [name, e] of Object.entries(ROADMAP)) {
      if (e.resource) {
        expect(e.resource.url.startsWith("https://"), name).toBe(true);
        expect(e.resource.label.length, name).toBeGreaterThan(0);
      }
    }
  });

  it("uses a fallback for an unknown skill", () => {
    const e = entryFor("Zig", "Languages");
    expect(e.days).toBe(21);
    expect(e.project).toContain("Zig");
    expect(e.resource).toBeUndefined();
  });

  it("uses a default of 7 days for an unknown category", () => {
    expect(entryFor("Thing", "Nope").days).toBe(7);
  });
});

describe("buildRoadmap", () => {
  const missing = [
    { name: "TypeScript", category: "Languages", count: 3 },
    { name: "SQL", category: "Databases", count: 2 },
    { name: "AWS", category: "Cloud & DevOps", count: 1 },
  ];

  it("keeps the order of the missing list", () => {
    expect(buildRoadmap(missing).map((i) => i.skill)).toEqual(["TypeScript", "SQL", "AWS"]);
  });

  it("respects the limit, including 0 and negative", () => {
    expect(buildRoadmap(missing, 2)).toHaveLength(2);
    expect(buildRoadmap(missing, 0)).toHaveLength(0);
    expect(buildRoadmap(missing, -5)).toHaveLength(0);
  });

  it("returns an empty list for nothing missing", () => {
    expect(buildRoadmap([])).toEqual([]);
    expect(totalDays([])).toBe(0);
  });

  it("adds up the days", () => {
    const items = buildRoadmap(missing);
    expect(totalDays(items)).toBe(ROADMAP.TypeScript.days + ROADMAP.SQL.days + ROADMAP.AWS.days);
  });

  it("works on a real analysis result", () => {
    const resume =
      "Jane. jane@x.com github.com/jane. Skills: Python, Git. Projects: built a tool, cut time by 30%. Education: B.Tech. " +
      "I worked on many things for a long time with great care and learned lots. ".repeat(12);
    const jd =
      "We need TypeScript, SQL, REST API, AWS and Docker. TypeScript is a must. Build REST API services with SQL databases and deploy on AWS using Docker.";
    const a = analyze(resume, jd);
    const road = buildRoadmap(a.skills.missing);
    expect(road.length).toBe(a.skills.missing.length);
    expect(road.every((i) => i.days > 0)).toBe(true);
  });
});

describe("formatDuration", () => {
  it("formats days and weeks", () => {
    expect(formatDuration(1)).toBe("1 day");
    expect(formatDuration(3)).toBe("3 days");
    expect(formatDuration(6)).toBe("6 days");
    expect(formatDuration(7)).toBe("1 week");
    expect(formatDuration(14)).toBe("2 weeks");
    expect(formatDuration(30)).toBe("4 weeks");
  });

  it("never shows 0 or negative", () => {
    expect(formatDuration(0)).toBe("1 day");
    expect(formatDuration(-4)).toBe("1 day");
  });
});