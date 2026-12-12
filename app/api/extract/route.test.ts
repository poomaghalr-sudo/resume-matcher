import { describe, it, expect } from "vitest";
import JSZip from "jszip";
import { POST } from "./route";

async function docxBytes(text: string): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    "word/document.xml",
    `<w:document xmlns:w="x"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`
  );
  return await zip.generateAsync({ type: "uint8array" });
}

function upload(bytes: Uint8Array, name: string, field = "file"): Request {
  const form = new FormData();
  form.append(field, new File([bytes as BlobPart], name));
  return new Request("http://localhost/api/extract", { method: "POST", body: form });
}

describe("POST /api/extract", () => {
  it("returns the text of a .docx", async () => {
    const res = await POST(upload(await docxBytes("Skills: Python, SQL and REST APIs"), "resume.docx"));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.kind).toBe("docx");
    expect(data.text).toContain("Python, SQL and REST APIs");
    expect(data.chars).toBe(data.text.length);
    expect(data.truncated).toBe(false);
  });

  it("returns the text of a .txt file", async () => {
    const res = await POST(upload(new TextEncoder().encode("A plain text job description here"), "jd.txt"));
    expect(res.status).toBe(200);
    expect((await res.json()).kind).toBe("txt");
  });

  it("returns 400 when there is no file", async () => {
    const form = new FormData();
    form.append("note", "hello");
    const res = await POST(new Request("http://localhost/api/extract", { method: "POST", body: form }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("No file");
  });

  it("returns 400 when the field is text, not a file", async () => {
    const form = new FormData();
    form.append("file", "just text");
    const res = await POST(new Request("http://localhost/api/extract", { method: "POST", body: form }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when the body is not form data", async () => {
    const res = await POST(
      new Request("http://localhost/api/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ file: "x" }),
      })
    );
    expect(res.status).toBe(400);
  });

  it("returns 415 for an unsupported file", async () => {
    const res = await POST(upload(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]), "photo.png"));
    expect(res.status).toBe(415);
    expect((await res.json()).error).toContain("Unsupported");
  });

  it("returns 413 for a file that is too big", async () => {
    const res = await POST(upload(new Uint8Array(5 * 1024 * 1024), "big.txt"));
    expect(res.status).toBe(413);
  });

  it("returns 413 early when the announced size is too big", async () => {
    const req = new Request("http://localhost/api/extract", {
      method: "POST",
      headers: { "content-length": String(50 * 1024 * 1024) },
      body: new FormData(),
    });
    const res = await POST(req);
    expect(res.status).toBe(413);
  });

  it("returns 422 for a Word file with no text", async () => {
    const res = await POST(upload(await docxBytes(""), "empty.docx"));
    expect(res.status).toBe(422);
  });
});