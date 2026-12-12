import { describe, it, expect } from "vitest";
import JSZip from "jszip";
import {
  ExtractError,
  MAX_FILE_BYTES,
  MAX_TEXT_CHARS,
  cleanText,
  detectKind,
  docxXmlToText,
  extractFromFile,
} from "./extract";

// ---------- helpers that build small real files for the tests ----------

const bytesOf = (s: string) => new TextEncoder().encode(s);

async function makeDocx(paragraphs: string[], extraXml = ""): Promise<Uint8Array> {
  const body = paragraphs.map((p) => `<w:p><w:r><w:t xml:space="preserve">${p}</w:t></w:r></w:p>`).join("");
  const xml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}${extraXml}</w:body></w:document>`;
  const zip = new JSZip();
  zip.file("word/document.xml", xml);
  return await zip.generateAsync({ type: "uint8array" });
}

// Builds a tiny valid PDF. Pass null to make a page with no text (like a scan).
function makePdf(text: string | null): Uint8Array {
  const stream = text === null ? "" : `BT /F1 14 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xrefAt = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((off) => {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
  return bytesOf(pdf);
}

async function failure(p: Promise<unknown>): Promise<ExtractError | null> {
  try {
    await p;
  } catch (e) {
    return e as ExtractError;
  }
  return null;
}

// ---------- tests ----------

describe("cleanText", () => {
  it("fixes line endings and trims lines", () => {
    expect(cleanText("  a  \r\n  b\rc ").text).toBe("a\nb\nc");
  });

  it("collapses many blank lines into one", () => {
    expect(cleanText("a\n\n\n\n\nb").text).toBe("a\n\nb");
  });

  it("turns tabs into single spaces", () => {
    expect(cleanText("a\t\tb  c").text).toBe("a b c");
  });

  it("removes hidden characters", () => {
    expect(cleanText("he\u200Bllo\u0000 wor\uFEFFld").text).toBe("hello world");
  });

  it("cuts very long text and says so", () => {
    const r = cleanText("x".repeat(MAX_TEXT_CHARS + 500));
    expect(r.text.length).toBe(MAX_TEXT_CHARS);
    expect(r.truncated).toBe(true);
    expect(cleanText("short").truncated).toBe(false);
  });
});

describe("detectKind", () => {
  it("recognises a PDF by its first bytes, whatever the name", () => {
    expect(detectKind(bytesOf("%PDF-1.7 ..."), "resume.docx")).toBe("pdf");
  });

  it("recognises a zip (docx) by its first bytes", () => {
    expect(detectKind(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2]), "cv")).toBe("docx");
  });

  it("recognises an old .doc file", () => {
    expect(detectKind(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1]), "cv.doc")).toBe("legacy-doc");
  });

  it("accepts .txt only when it looks like text", () => {
    expect(detectKind(bytesOf("hello"), "notes.txt")).toBe("txt");
    expect(detectKind(new Uint8Array([1, 2, 0, 3]), "notes.txt")).toBe(null);
    expect(detectKind(bytesOf("hello"), "notes.png")).toBe(null);
  });

  it("handles tiny and empty input", () => {
    expect(detectKind(new Uint8Array([]), "a.txt")).toBe("txt");
    expect(detectKind(new Uint8Array([0x25]), "a")).toBe(null);
  });
});

describe("docxXmlToText", () => {
  it("puts each paragraph on its own line", () => {
    const xml = "<w:p><w:r><w:t>One</w:t></w:r></w:p><w:p><w:r><w:t>Two</w:t></w:r></w:p>";
    expect(docxXmlToText(xml)).toBe("One\nTwo\n");
  });

  it("keeps tabs and line breaks", () => {
    const xml = "<w:p><w:r><w:t>A</w:t><w:tab/><w:t>B</w:t><w:br/><w:t>C</w:t></w:r></w:p>";
    expect(docxXmlToText(xml)).toBe("A\tB\nC\n");
  });

  it("decodes special characters", () => {
    const xml = "<w:p><w:r><w:t>R&amp;D &lt;3 &quot;x&quot; &#65; &#x42;</w:t></w:r></w:p>";
    expect(docxXmlToText(xml)).toContain('R&D <3 "x" A B');
  });

  it("ignores invalid character codes instead of crashing", () => {
    expect(docxXmlToText("<w:t>a&#99999999999;b</w:t>")).toBe("ab");
  });

  it("drops field codes, deleted text and duplicate text-box copies", () => {
    const xml =
      '<w:p><w:r><w:instrText> HYPERLINK "https://x.y" </w:instrText></w:r><w:r><w:t>Real</w:t></w:r>' +
      "<w:r><w:delText>Gone</w:delText></w:r></w:p>" +
      "<mc:AlternateContent><mc:Choice><w:p><w:r><w:t>Box</w:t></w:r></w:p></mc:Choice>" +
      "<mc:Fallback><w:p><w:r><w:t>Box</w:t></w:r></w:p></mc:Fallback></mc:AlternateContent>";
    const text = docxXmlToText(xml);
    expect(text).toContain("Real");
    expect(text).toContain("Box");
    expect(text.includes("HYPERLINK")).toBe(false);
    expect(text.includes("Gone")).toBe(false);
    expect(text.split("Box").length - 1).toBe(1);
  });
});

describe("extractFromFile: Word", () => {
  it("reads text from a .docx", async () => {
    const file = await makeDocx(["Asha Raman", "Skills: Python, JavaScript, SQL", "Built a REST API"]);
    const r = await extractFromFile(file, "resume.docx");
    expect(r.kind).toBe("docx");
    expect(r.text).toContain("Skills: Python, JavaScript, SQL");
    expect(r.text.split("\n").length).toBe(3);
    expect(r.truncated).toBe(false);
  });

  it("rejects a zip that is not a Word file", async () => {
    const zip = new JSZip();
    zip.file("hello.txt", "hi");
    const bytes = await zip.generateAsync({ type: "uint8array" });
    const err = await failure(extractFromFile(bytes, "x.docx"));
    expect(err?.status).toBe(415);
  });

  it("rejects a damaged zip", async () => {
    const err = await failure(extractFromFile(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 9, 9, 9, 9]), "x.docx"));
    expect(err?.status).toBe(422);
  });

  it("reports a Word file with no text", async () => {
    const err = await failure(extractFromFile(await makeDocx([""]), "blank.docx"));
    expect(err?.status).toBe(422);
  });
});

describe("extractFromFile: text and bad files", () => {
  it("reads a .txt file", async () => {
    const r = await extractFromFile(bytesOf("Plain text resume with enough words in it"), "cv.txt");
    expect(r.kind).toBe("txt");
    expect(r.text).toContain("enough words");
  });

  it("rejects an empty file", async () => {
    const err = await failure(extractFromFile(new Uint8Array([]), "a.pdf"));
    expect(err?.status).toBe(400);
  });

  it("rejects a file over the size limit", async () => {
    const err = await failure(extractFromFile(new Uint8Array(MAX_FILE_BYTES + 1), "big.txt"));
    expect(err?.status).toBe(413);
  });

  it("rejects an old .doc with a helpful message", async () => {
    const err = await failure(extractFromFile(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 1, 2, 3]), "cv.doc"));
    expect(err?.status).toBe(415);
    expect(err?.message).toContain(".docx");
  });

  it("rejects an unsupported file", async () => {
    const err = await failure(extractFromFile(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2]), "photo.png"));
    expect(err?.status).toBe(415);
  });
});

describe("extractFromFile: PDF", () => {
  it("reads text from a PDF", async () => {
    const r = await extractFromFile(makePdf("Skills Python JavaScript SQL REST API"), "resume.pdf");
    expect(r.kind).toBe("pdf");
    expect(r.text).toContain("Python JavaScript SQL");
  });

  it("explains when a PDF has no text (a scan)", async () => {
    const err = await failure(extractFromFile(makePdf(null), "scan.pdf"));
    expect(err?.status).toBe(422);
    expect(err?.message).toContain("No text");
  });

  it("rejects a damaged PDF", async () => {
    const err = await failure(extractFromFile(bytesOf("%PDF-1.4 this is not really a pdf"), "bad.pdf"));
    expect(err?.status).toBe(422);
  });
});