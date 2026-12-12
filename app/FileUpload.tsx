"use client";

import { useRef, useState } from "react";
import type { ChangeEvent } from "react";

const MAX_FILE_BYTES = 4 * 1024 * 1024; // keep in step with lib/extract.ts

type Note = { kind: "ok" | "error"; text: string };

export default function FileUpload({ what, onText }: { what: string; onText: (text: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note | null>(null);

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same file can be picked again later
    if (!file) return;

    if (file.size > MAX_FILE_BYTES) {
      setNote({ kind: "error", text: "File is too large. Please use a file under 4 MB." });
      return;
    }

    setBusy(true);
    setNote(null);
    try {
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
    } catch {
      setNote({ kind: "error", text: "Could not reach the server. Check your internet and try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="upload">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
        className="sr-only"
        onChange={onPick}
        disabled={busy}
        tabIndex={-1}
        aria-label={`Choose a file for your ${what}`}
      />
      <button
        type="button"
        className="btn btn-small"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        aria-busy={busy}
      >
        {busy ? "Reading file..." : `Upload ${what} (PDF or Word)`}
      </button>
      {note && (
        <p className={note.kind === "error" ? "upload-note upload-error" : "upload-note"} role={note.kind === "error" ? "alert" : "status"}>
          {note.text}
        </p>
      )}
    </div>
  );
}