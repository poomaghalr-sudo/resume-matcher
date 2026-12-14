import { describe, it, expect } from "vitest";
import { getSql } from "./db";

describe("getSql", () => {
  it("returns null when no database is set up", async () => {
    const saved = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
      expect(await getSql()).toBeNull();
    } finally {
      if (saved !== undefined) process.env.DATABASE_URL = saved;
    }
  });
});