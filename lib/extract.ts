// Reads text out of an uploaded PDF, Word (.docx) or .txt file.
// Runs on the server. Nothing is saved: the file lives in memory for one request.

import JSZip from "jszip";

export const MAX_FILE_BYTES = 4 * 1024 * 1024; // Vercel accepts about 4.5 MB per request
export const MAX_TEXT_CHARS = 30_000; // same limit as the text boxes
const MAX_PDF_PAGES = 30;
const MAX_XML_BYTES = 20 * 1024 * 1024; // guards against "zip bombs"

export type FileKind = "pdf" | "docx" | "txt" | "legacy-doc";

export class ExtractError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "ExtractError";
    this.status = status;
  }
}

const startsWith = (bytes: Uint8Array, signature: number[]) =>
  bytes.length >= signature.length && signature.every((b, i) => bytes[i] === b);

// We trust the first bytes of the file, not the file name.
export function detectKind(bytes: Uint8Array, filename: string): FileKind | null {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf"; // %PDF-
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) return "docx"; // zip (a .docx is a zip)
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0])) return "legacy-doc"; // old Word .doc
  if (filename.toLowerCase().endsWith(".txt")) {
    const head = bytes.subarray(0, 1000);
    if (!head.includes(0)) return "txt"; // no NUL bytes: looks like plain text
  }
  return null;
}

export function cleanText(raw: string): { text: string; truncated: boolean } {
  let t = raw
    .replace(/[\u0000\u200B-\u200D\u2060\uFEFF]/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\t ]+/g, " ")
    .replace(/ {2,}/g, " ");
  t = t
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (t.length > MAX_TEXT_CHARS) return { text: t.slice(0, MAX_TEXT_CHARS), truncated: true };
  return { text: t, truncated: false };
}

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_m, code: string) => {
    switch (code) {
      case "amp":
        return "&";
      case "lt":
        return "<";
      case "gt":
        return ">";
      case "quot":
        return '"';
      case "apos":
        return "'";
    }
    const n = code[1] === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    try {
      return String.fromCodePoint(n);
    } catch {
      return "";
    }
  });
}

// Turns the XML inside a .docx (word/document.xml) into plain text.
export function docxXmlToText(xml: string): string {
  const withBreaks = xml
    .replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, "") // text boxes are stored twice
    .replace(/<w:instrText\b[^>]*>[\s\S]*?<\/w:instrText>/g, "") // field codes, not real text
    .replace(/<w:delText\b[^>]*>[\s\S]*?<\/w:delText>/g, "") // deleted (tracked) text
    .replace(/<w:tab\b[^>]*\/>/g, "\t")
    .replace(/<w:(?:br|cr)\b[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n");
  return decodeEntities(withBreaks.replace(/<[^>]+>/g, ""));
}

async function extractDocxText(bytes: Uint8Array): Promise<string> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(bytes);
  } catch {
    throw new ExtractError("Could not open this file. It may be damaged.", 422);
  }
  const entry = zip.file("word/document.xml");
  if (!entry) throw new ExtractError("This file is not a Word .docx document.", 415);
  const size = (entry as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize;
  if (typeof size === "number" && size > MAX_XML_BYTES) {
    throw new ExtractError("This document is too large to read.", 413);
  }
  return docxXmlToText(await entry.async("string"));
}

async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const unpdf = await import("unpdf"); // loaded only when a PDF arrives
  let pdf: Awaited<ReturnType<typeof unpdf.getDocumentProxy>>;
  try {
    pdf = await unpdf.getDocumentProxy(bytes);
  } catch {
    throw new ExtractError("Could not open this PDF. It may be damaged or password-protected.", 422);
  }
  if (pdf.numPages > MAX_PDF_PAGES) {
    throw new ExtractError(
      `This PDF has ${pdf.numPages} pages. A resume or job description should be under ${MAX_PDF_PAGES} pages.`,
      413
    );
  }
  const { text } = await unpdf.extractText(pdf, { mergePages: true });
  return text;
}

export async function extractFromFile(
  bytes: Uint8Array,
  filename: string
): Promise<{ kind: FileKind; text: string; truncated: boolean }> {
  if (bytes.length === 0) throw new ExtractError("The file is empty.", 400);
  if (bytes.length > MAX_FILE_BYTES) {
    throw new ExtractError("File is too large. Please use a file under 4 MB.", 413);
  }

  const kind = detectKind(bytes, filename);
  if (kind === "legacy-doc") {
    throw new ExtractError("Old .doc files are not supported. In Word, use Save As and choose .docx or PDF.", 415);
  }
  if (!kind) {
    throw new ExtractError("Unsupported file. Please upload a PDF, a Word .docx or a .txt file.", 415);
  }

  const raw =
    kind === "pdf"
      ? await extractPdfText(bytes)
      : kind === "docx"
        ? await extractDocxText(bytes)
        : new TextDecoder("utf-8").decode(bytes);

  const { text, truncated } = cleanText(raw);
  if (text.length < 20) {
    throw new ExtractError(
      kind === "pdf"
        ? "No text found in this PDF. It may be a scan. Take a screenshot of it and upload that as a picture, or paste the text."
        : "No readable text found in this file.",
      422
    );
  }
  return { kind, text, truncated };
}