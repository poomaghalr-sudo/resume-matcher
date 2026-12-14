import { analyze } from "../../../lib/scoring";
import type { Analysis } from "../../../lib/scoring";
import { getSql } from "../../../lib/db";
import { recordScan } from "../../../lib/history";

const MAX_BODY_CHARS = 100_000;

function fail(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return fail("Could not read the request.", 400);
  }
  if (raw.length > MAX_BODY_CHARS) {
    return fail("Request is too large.", 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("Send valid JSON with 'resume' and 'jd'.", 400);
  }

  const { resume, jd } = (body ?? {}) as { resume?: unknown; jd?: unknown };
  if (typeof resume !== "string" || typeof jd !== "string") {
    return fail("Both 'resume' and 'jd' must be text.", 400);
  }

  let analysis: Analysis;
  try {
    analysis = analyze(resume, jd);
  } catch (err) {
    return fail(err instanceof Error ? err.message : "Something went wrong.", 400);
  }

  // Save a short summary to the database. This never stops the result from being returned.
  await recordScan(request.headers.get("x-client-id"), jd, analysis, await getSql());

  return Response.json(analysis, { status: 200 });
}