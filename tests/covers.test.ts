import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { coverBackground, coverForCourse, coverForPost } from "@/lib/media/covers";

const course = (name: string, code = "", subject = "general") => ({ id: name, name, code, subject });
const post = (id: string, c: ReturnType<typeof course>, topic: string | null) => ({ id, course: c, topic: topic ? { name: topic } : null });

describe("cover art", () => {
  it("matches topics to the right subject", () => {
    expect(coverForPost(post("a", course("Engineering Physics II", "PHYS 2306", "physics"), "Lenz’s Law"))?.id).toBe("electromagnetism");
    expect(coverForPost(post("b", course("AOE 2054 Electronics"), "Complex numbers and phasors"))?.id).toBe("circuits");
    expect(coverForPost(post("c", course("AOE 2054 Electronics"), "Fourier series"))?.id).toBe("signals");
    expect(coverForPost(post("d", course("MATH 4564"), "Laplace transforms"))?.id).toBe("diffeq");
    expect(coverForPost(post("e", course("Thin Walled"), "notes week 2"))?.id).toBe("structures");
    expect(coverForPost(post("f", course("Intro to Aerospace", "AOE 2104", "aerospace"), "Mach Number & Compressibility"))?.id).toBe("aerospace");
    expect(coverForPost(post("g", course("Data Structures & Algorithms", "CS 2114", "cs"), "Hash Tables"))?.id).toBe("computing");
  });
  it("keeps the plain gradient when nothing matches", () => {
    expect(coverForPost(post("h", course("junior 2026"), "random notes"))).toBeNull();
    expect(coverBackground(null, "#123456", "FALLBACK")).toBe("FALLBACK");
  });
  it("uses topic names for generic course names", () => {
    expect(coverForCourse(course("MATH 4564"), ["Laplace transforms", "Heat equation"])?.id).toBe("diffeq");
  });
  it("picks a stable variant per post", () => {
    const p = post("same-id", course("Physics", "", "physics"), "Faraday's Law");
    expect(coverForPost(p)?.src).toBe(coverForPost(p)?.src);
  });
  it("only references images that exist", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "x1", "x2", "x3"];
    const topics = ["Lenz", "phasors", "Fourier", "Laplace", "beam", "Mach", "Hash", "magnetic flux", "capacitor", "integral"];
    for (const [i, t] of topics.entries()) {
      const src = coverForPost(post(ids[i], course("C"), t))?.src;
      expect(src, t).toBeTruthy();
      expect(fs.existsSync(path.join(__dirname, "../public", src!)), src).toBe(true);
    }
  });
});
