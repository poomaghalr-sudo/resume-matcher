import { describe, it, expect } from "vitest";
import {
  MAX_SCANS_PER_CLIENT,
  clearScans,
  cleanSummary,
  deleteScan,
  isClientId,
  listScans,
  recordScan,
  saveScan,
  scanStats,
  titleFromJd,
} from "./history";
import type { Sql } from "./history";
import { handleDelete, handleList } from "./historyApi";

const ID = "3f2b8c1e-5a4d-4e6f-9b7a-1c2d3e4f5a6b";

// A fake database: it remembers every query and returns the rows we give it.
function fakeSql(results: Record<string, unknown>[][] = []) {
  const calls: { text: string; values: unknown[] }[] = [];
  const sql: Sql = async (strings, ...values) => {
    calls.push({ text: strings.join("?").replace(/\s+/g, " ").trim(), values });
    return results.shift() ?? [];
  };
  return { sql, calls };
}

const brokenSql: Sql = async () => {
  throw new Error("database is down");
};

const analysis = {
  score: 72.4,
  verdict: { label: "Good match" },
  skills: { matched: [{ name: "Python" }, { name: "Git" }], missing: [{ name: "SQL" }] },
};

describe("isClientId", () => {
  it("accepts a normal id and rejects everything else", () => {
    expect(isClientId(ID)).toBe(true);
    expect(isClientId(ID.toUpperCase())).toBe(true);
    expect(isClientId("hello")).toBe(false);
    expect(isClientId("")).toBe(false);
    expect(isClientId(null)).toBe(false);
    expect(isClientId(ID + "x")).toBe(false);
    expect(isClientId("'; DROP TABLE scans; --")).toBe(false);
  });
});

describe("titleFromJd", () => {
  it("uses the first real line and removes markdown marks", () => {
    expect(titleFromJd("\n\n*Job Description* - Software Engineer - Intern\nMore text")).toBe(
      "Job Description - Software Engineer - Intern"
    );
  });

  it("cuts a very long first line", () => {
    const t = titleFromJd("a".repeat(200));
    expect(t.length).toBe(80);
    expect(t.endsWith("...")).toBe(true);
  });

  it("returns an empty text when there is nothing to use", () => {
    expect(titleFromJd("")).toBe("");
    expect(titleFromJd("  \n ** \n")).toBe("");
  });
});

describe("cleanSummary", () => {
  it("rounds and limits the score", () => {
    expect(cleanSummary({ score: 72.6 }).score).toBe(73);
    expect(cleanSummary({ score: 500 }).score).toBe(100);
    expect(cleanSummary({ score: -5 }).score).toBe(0);
    expect(cleanSummary({ score: Number.NaN }).score).toBe(0);
  });

  it("keeps only clean text lists", () => {
    const s = cleanSummary({ matched: ["Python", "  ", 5 as unknown as string, "x".repeat(100)], missing: "nope" as unknown as string[] });
    expect(s.matched).toEqual(["Python", "x".repeat(40)]);
    expect(s.missing).toEqual([]);
  });

  it("limits how many skills are kept", () => {
    const many = Array.from({ length: 100 }, (_, i) => `skill${i}`);
    expect(cleanSummary({ matched: many }).matched.length).toBe(40);
  });
});

describe("saveScan", () => {
  it("inserts the summary, then removes the oldest scans", async () => {
    const { sql, calls } = fakeSql();
    await saveScan(sql, ID, { score: 70, verdict: "Good match", jdTitle: "Intern", matched: ["Git"], missing: ["SQL"] });
    expect(calls.length).toBe(2);
    expect(calls[0].text).toContain("INSERT INTO scans");
    expect(calls[0].values).toEqual([ID, 70, "Good match", "Intern", '["Git"]', '["SQL"]']);
    expect(calls[1].text).toContain("DELETE FROM scans");
    expect(calls[1].values).toEqual([ID, ID, MAX_SCANS_PER_CLIENT]);
  });
});

describe("listScans", () => {
  it("turns database rows into scans", async () => {
    const { sql, calls } = fakeSql([
      [
        { id: "7", created_at: new Date("2026-12-13T10:00:00Z"), score: 72, verdict: "Good match", jd_title: "Intern", matched: ["Git"], missing: '["SQL"]' },
        { id: 6, created_at: "2026-12-12T09:00:00.000Z", score: "40", verdict: null, jd_title: null, matched: null, missing: "not json" },
      ],
    ]);
    const scans = await listScans(sql, ID);
    expect(calls[0].values).toEqual([ID, 20]);
    expect(scans[0]).toEqual({
      id: "7",
      createdAt: "2026-12-13T10:00:00.000Z",
      score: 72,
      verdict: "Good match",
      jdTitle: "Intern",
      matched: ["Git"],
      missing: ["SQL"],
    });
    expect(scans[1].id).toBe("6");
    expect(scans[1].score).toBe(40);
    expect(scans[1].missing).toEqual([]);
    expect(scans[1].verdict).toBe("");
  });

  it("keeps the limit between 1 and the maximum", async () => {
    const a = fakeSql();
    await listScans(a.sql, ID, 0);
    expect(a.calls[0].values[1]).toBe(1);
    const b = fakeSql();
    await listScans(b.sql, ID, 9999);
    expect(b.calls[0].values[1]).toBe(MAX_SCANS_PER_CLIENT);
  });
});

describe("scanStats", () => {
  it("reads the totals", async () => {
    const { sql } = fakeSql([[{ total: 3, average: 61, best: 80 }]]);
    expect(await scanStats(sql, ID)).toEqual({ total: 3, average: 61, best: 80 });
  });

  it("handles a person with no scans", async () => {
    const { sql } = fakeSql([[{ total: 0, average: null, best: null }]]);
    expect(await scanStats(sql, ID)).toEqual({ total: 0, average: 0, best: 0 });
    expect(await scanStats(fakeSql().sql, ID)).toEqual({ total: 0, average: 0, best: 0 });
  });
});

describe("deleteScan and clearScans", () => {
  it("deletes one scan of this person", async () => {
    const { sql, calls } = fakeSql([[{ id: "5" }]]);
    expect(await deleteScan(sql, ID, "5")).toBe(true);
    expect(calls[0].text).toContain("AND client_id");
    expect(calls[0].values).toEqual(["5", ID]);
  });

  it("reports false when nothing was deleted", async () => {
    expect(await deleteScan(fakeSql([[]]).sql, ID, "5")).toBe(false);
  });

  it("refuses an id that is not a number, without asking the database", async () => {
    const { sql, calls } = fakeSql();
    expect(await deleteScan(sql, ID, "5; DROP TABLE scans")).toBe(false);
    expect(await deleteScan(sql, ID, "")).toBe(false);
    expect(calls.length).toBe(0);
  });

  it("clears everything for this person and counts it", async () => {
    const { sql } = fakeSql([[{ id: "1" }, { id: "2" }]]);
    expect(await clearScans(sql, ID)).toBe(2);
  });
});

describe("recordScan", () => {
  it("saves a summary of the analysis", async () => {
    const { sql, calls } = fakeSql();
    expect(await recordScan(ID, "Software Engineer Intern\nMore", analysis, sql)).toBe(true);
    expect(calls[0].values).toEqual([ID, 72, "Good match", "Software Engineer Intern", '["Python","Git"]', '["SQL"]']);
  });

  it("skips quietly when there is no database or no valid id", async () => {
    const { sql, calls } = fakeSql();
    expect(await recordScan(ID, "jd", analysis, null)).toBe(false);
    expect(await recordScan(null, "jd", analysis, sql)).toBe(false);
    expect(await recordScan("bad-id", "jd", analysis, sql)).toBe(false);
    expect(calls.length).toBe(0);
  });

  it("never throws when the database fails", async () => {
    expect(await recordScan(ID, "jd", analysis, brokenSql)).toBe(false);
  });
});

describe("handleList", () => {
  it("says history is off when there is no database", async () => {
    const res = await handleList(ID, null);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ enabled: false, scans: [], stats: null });
  });

  it("rejects a missing or bad client id", async () => {
    expect((await handleList(null, fakeSql().sql)).status).toBe(400);
    expect((await handleList("nope", fakeSql().sql)).status).toBe(400);
  });

  it("returns scans and stats", async () => {
    const { sql } = fakeSql([
      [{ id: "1", created_at: "2026-12-13T10:00:00.000Z", score: 60, verdict: "Fair", jd_title: "x", matched: [], missing: ["SQL"] }],
      [{ total: 1, average: 60, best: 60 }],
    ]);
    const res = await handleList(ID, sql);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const data = await res.json();
    expect(data.enabled).toBe(true);
    expect(data.scans.length).toBe(1);
    expect(data.stats).toEqual({ total: 1, average: 60, best: 60 });
  });

  it("returns no stats when there are no scans", async () => {
    const { sql } = fakeSql([[], [{ total: 0, average: null, best: null }]]);
    expect((await (await handleList(ID, sql)).json()).stats).toBeNull();
  });

  it("returns 500 with a friendly message when the database fails", async () => {
    const res = await handleList(ID, brokenSql);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toContain("Could not load");
  });
});

describe("handleDelete", () => {
  it("says history is off when there is no database", async () => {
    expect((await handleDelete(ID, null, null)).status).toBe(200);
  });

  it("rejects a bad client id", async () => {
    expect((await handleDelete("nope", null, fakeSql().sql)).status).toBe(400);
  });

  it("deletes one scan, or answers 404", async () => {
    expect((await handleDelete(ID, "5", fakeSql([[{ id: "5" }]]).sql)).status).toBe(200);
    expect((await handleDelete(ID, "5", fakeSql([[]]).sql)).status).toBe(404);
    expect((await handleDelete(ID, "abc", fakeSql().sql)).status).toBe(404);
  });

  it("deletes everything when there is no id", async () => {
    const res = await handleDelete(ID, null, fakeSql([[{ id: "1" }, { id: "2" }]]).sql);
    expect((await res.json()).deleted).toBe(2);
  });

  it("returns 500 when the database fails", async () => {
    expect((await handleDelete(ID, null, brokenSql)).status).toBe(500);
  });
});