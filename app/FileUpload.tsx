"use client";

import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { MAX_IMAGE_BYTES, cleanOcrText, isImageFile, ocrImage } from "../lib/ocr";

const MAX_FILE_BYTES = 4 * 1024 * 1024; // keep in step with lib/extract.ts

type Note = { kind: "ok" | "error"; text: string };

export default function FileUpload({ what, onText }: { what: string; onText: (text: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [percent, setPercent] = useState<number | null>(null);
  const [note, setNote] = useState<Note | null>(null);

  // PDF, Word and .txt files are read on our server
  async function readDocument(file: File) {
    if (file.size > MAX_FILE_BYTES) {
      setNote({ kind: "error", text: "File is too large. Please use a file under 4 MB." });
      return;
    }
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/extract", { method: "POST", body });

    let data: { text?: unknown; truncated?: unknown; error?: unknown } = {};
    try {
      data = await res.json();
    } catch {
      // the server did not send JSON; the message below covers it
    }

    if (!res.ok || typeof data.text !== "string") {
      setNote({
        kind: "error",
        text: typeof data.error === "string" ? data.error : "Could not read this file. Try another file or paste the text.",
      });
      return;
    }

    onText(data.text);
    setNote({
      kind: "ok",
      text:
        `Loaded ${file.name}. Check the text below and fix any mistakes.` +
        (data.truncated === true ? " It was long, so only the first 30,000 characters were kept." : ""),
    });
  }

  // Pictures are read inside the browser, so they never leave the device
  async function readPicture(file: File) {
    if (file.size > MAX_IMAGE_BYTES) {
      setNote({ kind: "error", text: "This picture is too large. Please use one under 12 MB." });
      return;
    }
    setPercent(0);
    let raw = "";
    try {
      raw = await ocrImage(file, setPercent);
    } catch {
      setNote({
        kind: "error",
        text: "Could not read this picture. Check your internet (a small reading helper downloads the first time) and try again.",
      });
      return;
    }
    const { text, truncated } = cleanOcrText(raw);
    if (text.length < 20) {
      setNote({
        kind: "error",
        text: "Could not find readable text in this picture. Try a clearer, straighter photo or screenshot, or paste the text.",
      });
      return;
    }
    onText(text);
    setNote({
      kind: "ok",
      text:
        `Read the text from ${file.name}. Pictures can have mistakes, so check every line below and fix it.` +
        (truncated ? " It was long, so only the first 30,000 characters were kept." : ""),
    });
  }

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same file can be picked again later
    if (!file) return;

    setBusy(true);
    setNote(null);
    setPercent(null);
    try {
      if (isImageFile(file)) await readPicture(file);
      else await readDocument(file);
    } catch {
      setNote({ kind: "error", text: "Could not reach the server. Check your internet and try again." });
    } finally {
      setBusy(false);
      setPercent(null);
    }
  }

  const busyLabel = percent === null ? "Reading file..." : `Reading picture... ${percent}%`;

  return (
    <div className="upload">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={onPick}
        disabled={busy}
        tabIndex={-1}
        aria-label={`Choose a file or picture for your ${what}`}
      />
      <button
        type="button"
        className="btn btn-small"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        aria-busy={busy}
      >
        {busy ? busyLabel : `Upload ${what} (PDF, Word or picture)`}
      </button>
      {note && (
        <p className={note.kind === "error" ? "upload-note upload-error" : "upload-note"} role={note.kind === "error" ? "alert" : "status"}>
          {note.text}
        </p>
      )}
    </div>
  );
}