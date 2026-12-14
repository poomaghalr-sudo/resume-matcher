"use client";

import { useCallback, useEffect, useState } from "react";
import { getClientId } from "../lib/clientId";
import type { SavedScan, ScanStats } from "../lib/history";

type State = { enabled: boolean; scans: SavedScan[]; stats: ScanStats | null };

function when(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

// "trigger" changes after every new scan, so the list reloads and shows it
export default function History({ trigger }: { trigger: unknown }) {
  const [data, setData] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/history", { headers: { "x-client-id": getClientId() }, cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as State;
      if (json && typeof json.enabled === "boolean" && Array.isArray(json.scans)) setData(json);
    } catch {
      // history is a bonus, so a failure just hides it
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, trigger]);

  async function remove(id?: string) {
    setBusy(true);
    setError("");
    try {
      const url = id === undefined ? "/api/history" : `/api/history?id=${encodeURIComponent(id)}`;
      const res = await fetch(url, { method: "DELETE", headers: { "x-client-id": getClientId() } });
      if (!res.ok) setError("Could not delete. Please try again.");
      await load();
    } catch {
      setError("Could not reach the server. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  function removeAll() {
    if (window.confirm("Delete all your saved scans?")) void remove();
  }

  if (!data || !data.enabled || data.scans.length === 0) return null;

  return (
    <section className="card history" aria-labelledby="history-title">
      <div className="history-head">
        <h3 id="history-title">Your recent scans</h3>
        {data.stats && (
          <p className="small muted">
            {data.stats.total} saved, average {data.stats.average}, best {data.stats.best}
          </p>
        )}
      </div>
      <ul className="history-list">
        {data.scans.map((s) => (
          <li key={s.id} className="history-item">
            <span className="history-score" aria-label={`Score ${s.score}`}>
              {s.score}
            </span>
            <div className="history-body">
              <span className="history-title">{s.jdTitle || "Job description"}</span>
              <span className="small muted">
                {when(s.createdAt)} | {s.verdict}
                {s.missing.length > 0 ? ` | missing: ${s.missing.slice(0, 3).join(", ")}` : ""}
              </span>
            </div>
            <button type="button" className="btn btn-link" onClick={() => remove(s.id)} disabled={busy}>
              Delete
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p className="upload-note upload-error" role="alert">
          {error}
        </p>
      )}
      <p className="small muted">
        Only the score, verdict and skill names are saved, never your resume text. They are linked to a random id in this
        browser.
      </p>
      <button type="button" className="btn btn-link" onClick={removeAll} disabled={busy}>
        Delete all my history
      </button>
    </section>
  );
}