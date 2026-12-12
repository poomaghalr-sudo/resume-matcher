"use client";

import { useState } from "react";
import { buildRoadmap, formatDuration, totalDays } from "../lib/roadmap";
import type { SkillHit } from "../lib/scoring";

const FIRST_BATCH = 5;

export default function Roadmap({ missing }: { missing: SkillHit[] }) {
  const [showAll, setShowAll] = useState(false);

  if (missing.length === 0) return null;

  const shown = buildRoadmap(missing, showAll ? missing.length : FIRST_BATCH);
  const hidden = missing.length - shown.length;
  const total = totalDays(shown);

  return (
    <section className="card" aria-labelledby="roadmap-title">
      <div className="card-head">
        <h3 id="roadmap-title">
          Upskilling roadmap <span className="pill pill-warn">{shown.length}</span>
        </h3>
      </div>
      <p className="muted road-intro">
        Learn these in order. The skills the job repeats most come first. About{" "}
        <strong>{formatDuration(total)}</strong> in total for the {shown.length} below, at 1 to 2 hours a day.
      </p>

      <ol className="road-list">
        {shown.map((item, i) => (
          <li key={item.skill} className="road-item">
            <span className="road-num" aria-hidden="true">
              {i + 1}
            </span>
            <div className="road-body">
              <div className="road-top">
                <span className="road-skill">{item.skill}</span>
                <span className="road-time">{formatDuration(item.days)}</span>
              </div>
              <p className="road-project">
                <span className="road-label">First project:</span> {item.project}
              </p>
              {item.resource && (
                <a className="road-link" href={item.resource.url} target="_blank" rel="noopener noreferrer">
                  Free: {item.resource.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </div>
          </li>
        ))}
      </ol>

      {(hidden > 0 || showAll) && missing.length > FIRST_BATCH && (
        <button type="button" className="btn btn-small road-more" onClick={() => setShowAll((v) => !v)}>
          {showAll ? "Show fewer" : `Show all ${missing.length}`}
        </button>
      )}

      <p className="small muted">
        Times are rough estimates for a beginner. Add a skill to your resume only after you have really used it.
      </p>
    </section>
  );
}