// Saves a short summary of each scan so people can see their recent scans.
// We never store the resume or job description text, only the score, verdict and skill names.

// The shape of the Neon query function: sql`SELECT ... ${value}`
export type Sql = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Record<string, unknown>[]>;

export const MAX_SCANS_PER_CLIENT = 50; // older scans are removed automatically
export const LIST_LIMIT = 20;

export interface ScanSummary {
  score: number;
  verdict: string;
  jdTitle: string;
  matched: string[];
  missing: string[];
}

export interface SavedScan extends ScanSummary {
  id: string;
  createdAt: string;
}

export interface ScanStats {
  total: number;
  average: number;
  best: number;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isClientId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

// The first real line of the job description, used as a label.
export function titleFromJd(jd: string): string {
  for (const line of jd.split(/\r?\n/)) {
    const t = line.replace(/[*#_`>|]/g, " ").replace(/\s+/g, " ").trim();
    if (t.length >= 3) return t.length > 80 ? t.slice(0, 77).trimEnd() + "..." : t;
  }
  return "";
}

function cleanList(list: unknown, maxItems = 40): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((x): x is string => typeof x === "string")
    .map((x) => x.trim().slice(0, 40))
    .filter((x) => x.length > 0)
    .slice(0, maxItems);
}

export function cleanSummary(input: Partial<ScanSummary>): ScanSummary {
  const score = Math.round(Number(input.score));
  return {
    score: Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : 0,
    verdict: String(input.verdict ?? "").trim().slice(0, 40),
    jdTitle: String(input.jdTitle ?? "").trim().slice(0, 80),
    matched: cleanList(input.matched),
    missing: cleanList(input.missing),
  };
}

function toStringList(value: unknown): string[] {
  if (Array.isArray(value)) return cleanList(value);
  if (typeof value === "string") {
    try {
      return cleanList(JSON.parse(value));
    } catch {
      return [];
    }
  }
  return [];
}

function toIsoDate(value: unknown): string {
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

function toScan(row: Record<string, unknown>): SavedScan {
  return {
    id: String(row.id),
    createdAt: toIsoDate(row.created_at),
    score: Number(row.score),
    verdict: String(row.verdict ?? ""),
    jdTitle: String(row.jd_title ?? ""),
    matched: toStringList(row.matched),
    missing: toStringList(row.missing),
  };
}

export async function saveScan(sql: Sql, clientId: string, summary: Partial<ScanSummary>): Promise<void> {
  const s = cleanSummary(summary);
  await sql`
    INSERT INTO scans (client_id, score, verdict, jd_title, matched, missing)
    VALUES (${clientId}, ${s.score}, ${s.verdict}, ${s.jdTitle}, ${JSON.stringify(s.matched)}::jsonb, ${JSON.stringify(s.missing)}::jsonb)
    RETURNING id`;
  // keep only the newest scans for this person
  await sql`
    DELETE FROM scans
    WHERE client_id = ${clientId}
      AND id NOT IN (
        SELECT id FROM scans
        WHERE client_id = ${clientId}
        ORDER BY created_at DESC, id DESC
        LIMIT ${MAX_SCANS_PER_CLIENT}
      )
    RETURNING id`;
}

export async function listScans(sql: Sql, clientId: string, limit = LIST_LIMIT): Promise<SavedScan[]> {
  const rows = await sql`
    SELECT id, created_at, score, verdict, jd_title, matched, missing
    FROM scans
    WHERE client_id = ${clientId}
    ORDER BY created_at DESC, id DESC
    LIMIT ${Math.max(1, Math.min(limit, MAX_SCANS_PER_CLIENT))}`;
  return rows.map(toScan);
}

export async function scanStats(sql: Sql, clientId: string): Promise<ScanStats> {
  const rows = await sql`
    SELECT count(*)::int AS total, round(avg(score))::int AS average, max(score)::int AS best
    FROM scans
    WHERE client_id = ${clientId}`;
  const row = rows[0] ?? {};
  return { total: Number(row.total ?? 0), average: Number(row.average ?? 0), best: Number(row.best ?? 0) };
}

export async function deleteScan(sql: Sql, clientId: string, id: string): Promise<boolean> {
  if (!/^\d{1,15}$/.test(id)) return false;
  const rows = await sql`DELETE FROM scans WHERE id = ${id} AND client_id = ${clientId} RETURNING id`;
  return rows.length > 0;
}

export async function clearScans(sql: Sql, clientId: string): Promise<number> {
  const rows = await sql`DELETE FROM scans WHERE client_id = ${clientId} RETURNING id`;
  return rows.length;
}

// Called after every analysis. It never throws: history must not break a scan.
export async function recordScan(
  clientId: string | null,
  jd: string,
  analysis: { score: number; verdict: { label: string }; skills: { matched: { name: string }[]; missing: { name: string }[] } },
  sql: Sql | null
): Promise<boolean> {
  if (!sql || !isClientId(clientId)) return false;
  try {
    await saveScan(sql, clientId, {
      score: analysis.score,
      verdict: analysis.verdict.label,
      jdTitle: titleFromJd(jd),
      matched: analysis.skills.matched.map((s) => s.name),
      missing: analysis.skills.missing.map((s) => s.name),
    });
    return true;
  } catch (err) {
    console.error("Could not save scan history", err);
    return false;
  }
}