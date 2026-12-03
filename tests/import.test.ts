import { describe, expect, it } from "vitest";
import { courseCodeIn, courseFor, instructorProvidedFor, isJunk, kindFor } from "@/lib/import/classify";
import { initials } from "@/lib/format";

describe("bulk import: course detection", () => {
  it("reads course codes in common spellings", () => {
    expect(courseCodeIn("AOE 2054 Electronics")).toBe("AOE 2054");
    expect(courseCodeIn("MATH4564_exam1_review")).toBe("MATH 4564");
    expect(courseCodeIn("me-2004 notes")).toBe("ME 2004");
    expect(courseCodeIn("Week 12 notes")).toBeNull();
  });
  it("uses the closest folder with a course code, keeping its full name", () => {
    expect(courseFor("Fall/AOE 2054 Electronics/Lecture 3.pdf", "junior 2026")).toBe("AOE 2054 Electronics");
  });
  it("falls back to a code in the file name, then the top folder, then the root", () => {
    expect(courseFor("MATH4564_hw5.pdf", "junior 2026")).toBe("MATH 4564");
    expect(courseFor("Thin Walled/notes week 2.docx", "junior 2026")).toBe("Thin Walled");
    expect(courseFor("random notes.txt", "junior 2026")).toBe("junior 2026");
  });
  it("honors an explicit --course", () => {
    expect(courseFor("AOE 2054/Lecture 3.pdf", "x", "My Course")).toBe("My Course");
  });
});

describe("bulk import: document type", () => {
  it("classifies by name", () => {
    expect(kindFor("AOE 2054/Lecture 3 slides.pptx")).toBe("lecture");
    expect(kindFor("HW5.pdf")).toBe("homework");
    expect(kindFor("hw_7_graded.pdf")).toBe("homework");
    expect(kindFor("Midterm 2 practice.pdf")).toBe("practice_exam");
    expect(kindFor("Chapters 4-8 study guide.docx")).toBe("study_guide");
    expect(kindFor("AOE 2054 Exam Study Guide Chapters 4-8.md")).toBe("study_guide");
    expect(kindFor("my notes.docx")).toBe("notes");
  });
  it("treats instructor material as non-public", () => {
    expect(instructorProvidedFor("lecture")).toBe(true);
    expect(instructorProvidedFor("practice_exam")).toBe(true);
    expect(instructorProvidedFor("notes")).toBe(false);
    expect(instructorProvidedFor("homework")).toBe(false);
  });
  it("skips lock files and OS metadata", () => {
    expect(isJunk("~$Lecture 3.docx")).toBe(true);
    expect(isJunk(".DS_Store")).toBe(true);
    expect(isJunk("Thumbs.db")).toBe(true);
    expect(isJunk("Lecture 3.docx")).toBe(false);
  });
});

describe("initials", () => {
  it("uses letters and digits only", () => {
    expect(initials("Nick (test)")).toBe("NT");
    expect(initials("Jordan Rivera")).toBe("JR");
    expect(initials("  ")).toBe("?");
  });
});
