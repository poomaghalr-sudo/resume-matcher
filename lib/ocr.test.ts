import { describe, it, expect } from "vitest";
import { MAX_IMAGE_SIDE, MAX_OCR_CHARS, cleanOcrText, fitSize, isImageFile } from "./ocr";

describe("isImageFile", () => {
  it("accepts png, jpg, jpeg and webp by type", () => {
    expect(isImageFile({ name: "x", type: "image/png" })).toBe(true);
    expect(isImageFile({ name: "x", type: "image/jpeg" })).toBe(true);
    expect(isImageFile({ name: "x", type: "image/webp" })).toBe(true);
  });

  it("falls back to the file name when the type is empty", () => {
    expect(isImageFile({ name: "Photo.JPG", type: "" })).toBe(true);
    expect(isImageFile({ name: "shot.jpeg", type: "" })).toBe(true);
  });

  it("rejects documents and other pictures", () => {
    expect(isImageFile({ name: "cv.pdf", type: "application/pdf" })).toBe(false);
    expect(isImageFile({ name: "cv.docx", type: "" })).toBe(false);
    expect(isImageFile({ name: "icon.gif", type: "image/gif" })).toBe(false);
    expect(isImageFile({ name: "png", type: "" })).toBe(false);
  });
});

describe("fitSize", () => {
  it("keeps small pictures as they are", () => {
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitSize(MAX_IMAGE_SIDE, 100)).toEqual({ width: MAX_IMAGE_SIDE, height: 100 });
  });

  it("shrinks a big landscape picture and keeps the shape", () => {
    const r = fitSize(4400, 3300);
    expect(r.width).toBe(MAX_IMAGE_SIDE);
    expect(r.height).toBe(1650);
  });

  it("shrinks a tall phone screenshot", () => {
    const r = fitSize(1080, 4400);
    expect(r.height).toBe(MAX_IMAGE_SIDE);
    expect(r.width).toBe(540);
  });

  it("never returns a zero size", () => {
    const r = fitSize(100000, 1);
    expect(r.width).toBe(MAX_IMAGE_SIDE);
    expect(r.height).toBe(1);
  });
});

describe("cleanOcrText", () => {
  it("trims lines and collapses spaces and blank lines", () => {
    expect(cleanOcrText("  Hello   world \r\n\r\n\r\n\r\n  Skills:  Python  ").text).toBe("Hello world\n\nSkills: Python");
  });

  it("removes control and hidden characters but keeps normal text", () => {
    expect(cleanOcrText("a\u0000b\u200Bc\u000Cd").text).toBe("abcd");
  });

  it("returns empty text for empty input", () => {
    expect(cleanOcrText("").text).toBe("");
    expect(cleanOcrText(" \n \n ").text).toBe("");
  });

  it("cuts very long text and says so", () => {
    const r = cleanOcrText("x".repeat(MAX_OCR_CHARS + 10));
    expect(r.text.length).toBe(MAX_OCR_CHARS);
    expect(r.truncated).toBe(true);
    expect(cleanOcrText("short").truncated).toBe(false);
  });
});