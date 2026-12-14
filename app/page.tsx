"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import type { Analysis } from "../lib/scoring";
import Roadmap from "./Roadmap";
import FileUpload from "./FileUpload";
import History from "./History";
import { getClientId } from "../lib/clientId";

const MAX_CHARS = 30000;
const STORAGE_KEY = "shortlist-draft-v1";

const SAMPLE_JD = `Software Engineer Intern - AI-Assisted Development

We are looking for a self-driven developer who builds real applications with modern tools and AI coding assistants.

Responsibilities
- Design, develop, test and deploy web applications using AI-assisted development tools such as Claude Code, Cursor or GitHub Copilot.
- Build responsive, user-friendly interfaces with strong attention to UI/UX, typography and layout.
- Work with REST APIs and databases (SQL).
- Review and debug AI-generated code for security and performance.
- Deploy applications to cloud platforms such as AWS, Vercel or Azure, using Git and GitHub.
- Write tests and perform regression testing.

Required skills
JavaScript, TypeScript or Python. Frontend and backend development. Git, GitHub, Figma. Strong problem solving and ownership of projects from concept to deployment.`;

const SAMPLE_RESUME = `Asha Raman | asha.raman@example.com | github.com/asha-raman | Chennai

Summary
Final-year B.Tech student who builds and deploys small web applications. Comfortable with Python and JavaScript, and uses AI coding tools such as Claude to learn faster and debug problems. Enjoys turning an idea into a working, good-looking product.

Skills
Python, JavaScript, HTML, CSS, Git, GitHub, Figma, Streamlit, Claude, Canva

Projects
Budget Tracker | Python, Streamlit
- Built a web app with charts and category filters, deployed to Streamlit Cloud.
- Used by 40+ classmates to track monthly spending.
Portfolio Redesign | Figma
- Designed a responsive portfolio with a clear layout, typography system and colour palette.
- Improved readability scores in usability feedback from 12 users.

Experience
Design Intern | Local startup | 2 months
- Created social media posts and landing page mockups, and worked with developers to hand off designs.

Education
B.Tech Artificial Intelligence and Data Science, 2023 to 2027, CGPA 8.0`;

type Tone = "great" | "good" | "fair" | "low";

function toneFor(score: number): Tone {
  if (score >= 80) return "great";
  if (score >= 60) return "good";
  if (score >= 40) return "fair";
  return "low";
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function ScoreRing({ score, tone }: { score: number; tone: Tone }) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? score : 0));

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let raf = 0;
    const start = performance.now();
    const duration = 1100;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setShown(Math.round(score * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [score]);

  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - shown / 100);

  return (
    <div className={`ring ring-${tone}`} role="img" aria-label={`Match score ${score} out of 100`}>
      <svg viewBox="0 0 160 160" width="168" height="168" aria-hidden="true">
        <circle className="ring-track" cx="80" cy="80" r={radius} fill="none" strokeWidth="12" />
        <circle
          className="ring-bar"
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 80 80)"
        />
      </svg>
      <div className="ring-text" aria-hidden="true">
        <span className="ring-number">{shown}</span>
        <span className="ring-unit">/ 100</span>
      </div>
    </div>
  );
}

export default function Home() {
  const [resume, setResume] = useState("");
  const [jd, setJd] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const [copied, setCopied] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const resumeRef = useRef<HTMLTextAreaElement>(null);
  const jdRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Load the saved draft (it stays on this device only)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as { resume?: unknown; jd?: unknown };
        if (typeof draft.resume === "string") setResume(draft.resume.slice(0, MAX_CHARS));
        if (typeof draft.jd === "string") setJd(draft.jd.slice(0, MAX_CHARS));
      }
    } catch {
      // private mode or blocked storage: the app still works
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ resume, jd }));
    } catch {
      // ignore
    }
  }, [resume, jd, hydrated]);

  // Bring the result into view and move focus there (good for keyboard and screen readers)
  useEffect(() => {
    if (!result || !resultRef.current) return;
    resultRef.current.focus({ preventScroll: true });
    resultRef.current.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  }, [result]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    if (resume.trim().length < 50) {
      setError("Paste your full resume first. It looks too short.");
      resumeRef.current?.focus();
      return;
    }
    if (jd.trim().length < 50) {
      setError("Paste the full job description first. It looks too short.");
      jdRef.current?.focus();
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
       headers: { "Content-Type": "application/json", "x-client-id": getClientId() },
        body: JSON.stringify({ resume, jd }),
      });
      let data: unknown = null;
      try {
        data = await res.json();
      } catch {
        // not JSON
      }
      if (!res.ok) {
        const message =
          data && typeof data === "object" && "error" in data && typeof (data as { error: unknown }).error === "string"
            ? (data as { error: string }).error
            : "Something went wrong. Please try again.";
        throw new Error(message);
      }
      setResult(data as Analysis);
    } catch (err) {
      if (err instanceof TypeError) {
        setError("Could not reach the server. Check your internet and try again.");
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  function loadExample() {
    setResume(SAMPLE_RESUME);
    setJd(SAMPLE_JD);
    setResult(null);
    setError("");
  }

  async function copyMissing() {
    if (!result) return;
    const text = result.skills.missing.map((s) => s.name).join(", ");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy. Select the keywords and copy them by hand.");
    }
  }

  const tone = result ? toneFor(result.score) : "low";

  return (
    <div className="page">
      <header className="top">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
          <span className="brand-name">Shortlist</span>
        </div>
        <span className="top-note">Free. No sign-up.</span>
      </header>

      <main>
        <section className="hero">
          <p className="eyebrow">Resume vs job description</p>
          <h1>Will your resume get shortlisted?</h1>
          <p className="lead">
            Paste your resume and a job description. See your match score, the keywords you are missing, and what to fix before you apply.
          </p>
        </section>

        <form ref={formRef} onSubmit={onSubmit} noValidate>
          <div className="inputs">
            <div className="field">
              <div className="field-head">
                <label htmlFor="resume">Your resume</label>
                <span className="count">{resume.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}</span>
              </div>
              <textarea
                id="resume"
                ref={resumeRef}
                value={resume}
                onChange={(e) => setResume(e.target.value)}
                onKeyDown={onKeyDown}
                maxLength={MAX_CHARS}
                placeholder="Paste your resume text here..."
                spellCheck={false}
              />
              <FileUpload what="resume" onText={setResume} />
            </div>
            <div className="field">
              <div className="field-head">
                <label htmlFor="jd">Job description</label>
                <span className="count">{jd.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}</span>
              </div>
              <textarea
                id="jd"
                ref={jdRef}
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                onKeyDown={onKeyDown}
                maxLength={MAX_CHARS}
                placeholder="Paste the job description here..."
                spellCheck={false}
              />
              <FileUpload what="job description" onText={setJd} />
            </div>
          </div>

          {error && (
            <div className="alert" role="alert">
              {error}
            </div>
          )}

          <div className="actions">
            <button type="submit" className="btn btn-primary" disabled={loading} aria-busy={loading}>
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true" /> Checking...
                </>
              ) : (
                "Check my match"
              )}
            </button>
            <button type="button" className="btn btn-ghost" onClick={loadExample}>
              Try an example
            </button>
            {(resume || jd) && (
              <button
                type="button"
                className="btn btn-link"
                onClick={() => {
                  setResume("");
                  setJd("");
                  setResult(null);
                  setError("");
                }}
              >
                Clear all
              </button>
            )}
            <span className="hint">Tip: press Ctrl + Enter. Your draft is saved only in this browser.</span>
          </div>
        </form>

        {result && (
          <section ref={resultRef} tabIndex={-1} className="results" aria-labelledby="result-title">
            <h2 id="result-title" className="sr-only">
              Your results
            </h2>

            <div className="grid-top">
              <div className="card score-card">
                <ScoreRing key={result.score + result.verdict.label} score={result.score} tone={tone} />
                <div>
                  <p className={`verdict verdict-${tone}`}>{result.verdict.label}</p>
                  <p className="verdict-msg">{result.verdict.message}</p>
                </div>
              </div>

              <div className="card">
                <h3>Where you match</h3>
                {result.byCategory.length === 0 ? (
                  <p className="muted">No skill categories were found in this job description.</p>
                ) : (
                  <ul className="bars">
                    {result.byCategory.map((c) => {
                      const pct = c.total === 0 ? 0 : Math.round((c.matched / c.total) * 100);
                      return (
                        <li key={c.category}>
                          <div className="bar-head">
                            <span>{c.category}</span>
                            <span className="muted">
                              {c.matched} of {c.total}
                            </span>
                          </div>
                          <div className="bar" aria-hidden="true">
                            <div className={`bar-fill bar-${toneFor(pct)}`} style={{ width: `${pct}%` }} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            <div className="grid-two">
              <div className="card">
                <h3>
                  Matched <span className="pill pill-good">{result.skills.matched.length}</span>
                </h3>
                {result.skills.matched.length === 0 ? (
                  <p className="muted">No matching skills yet.</p>
                ) : (
                  <ul className="chips">
                    {result.skills.matched.map((s) => (
                      <li key={s.name} className="chip chip-good">
                        {s.name}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="card">
                <div className="card-head">
                  <h3>
                    Missing <span className="pill pill-warn">{result.skills.missing.length}</span>
                  </h3>
                  {result.skills.missing.length > 0 && (
                    <button type="button" className="btn btn-small" onClick={copyMissing}>
                      {copied ? "Copied" : "Copy list"}
                    </button>
                  )}
                </div>
                {result.skills.missing.length === 0 ? (
                  <p className="muted">Nothing missing. Nice work.</p>
                ) : (
                  <>
                    <ul className="chips">
                      {result.skills.missing.map((s) => (
                        <li
                          key={s.name}
                          className="chip chip-warn"
                          title={`Mentioned ${s.count} time${s.count === 1 ? "" : "s"} in the job description`}
                        >
                          {s.name}
                          {s.count > 1 && <span className="chip-count">x{s.count}</span>}
                        </li>
                      ))}
                    </ul>
                    <p className="small muted">Only add a skill if you have really used it.</p>
                  </>
                )}
              </div>
            </div>

            <Roadmap missing={result.skills.missing} />
            {result.keywords.missing.length > 0 && (
              <div className="card">
                <h3>Words the job repeats that your resume does not use</h3>
                <ul className="chips">
                  {result.keywords.missing.map((w) => (
                    <li key={w} className="chip chip-plain">
                      {w}
                    </li>
                  ))}
                </ul>
                <p className="small muted">These are word stems, so &quot;applic&quot; covers application and applications.</p>
              </div>
            )}

            <div className="grid-two">
              <div className="card">
                <h3>Resume health</h3>
                <ul className="checks">
                  {result.ats.map((a) => (
                    <li key={a.check} className={a.pass ? "check check-pass" : "check check-fail"}>
                      <span className="check-icon" aria-hidden="true">
                        {a.pass ? "✓" : "!"}
                      </span>
                      <div>
                        <span className="check-title">{a.check}</span>
                        <span className="sr-only">{a.pass ? " passed" : " needs work"}</span>
                        {!a.pass && <span className="check-tip">{a.tip}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="card">
                <h3>What to do next</h3>
                {result.tips.length === 0 ? (
                  <p className="muted">Your resume already fits this job well. Proofread it and apply.</p>
                ) : (
                  <ol className="tips">
                    {result.tips.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </section>
        )}
        <History trigger={result} />
      </main>

      <footer className="foot">
        <p>
          Shortlist is a keyword guide, not a guarantee. Real recruiters and tracking systems differ. Built with Next.js,
          TypeScript and Vitest.
        </p>
      </footer>
    </div>
  );
}