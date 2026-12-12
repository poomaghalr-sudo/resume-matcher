import { ExtractError, MAX_FILE_BYTES, extractFromFile } from "../../../lib/extract";


function fail(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  // Cheap early check using the size the browser announces
  const announced = Number(request.headers.get("content-length") ?? "0");
  if (announced > MAX_FILE_BYTES + 100_000) {
    return fail("File is too large. Please use a file under 4 MB.", 413);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Send the file as form data.", 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) return fail("No file received.", 400);
  if (file.size > MAX_FILE_BYTES) return fail("File is too large. Please use a file under 4 MB.", 413);

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await extractFromFile(bytes, file.name);
    return Response.json(
      { text: result.text, kind: result.kind, chars: result.text.length, truncated: result.truncated },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof ExtractError) return fail(err.message, err.status);
    return fail("Could not read this file. Try another file or paste the text.", 500);
  }
}