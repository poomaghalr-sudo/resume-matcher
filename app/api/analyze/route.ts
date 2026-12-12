import { analyze } from "../../../lib/scoring";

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

  try {
    return Response.json(analyze(resume, jd), { status: 200 });
  } catch (err) {
    return fail(err instanceof Error ? err.message : "Something went wrong.", 400);
  }
}