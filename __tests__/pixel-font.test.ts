import { describe, it, expect } from "vitest";
import { GLYPH_SIZE, getGlyph } from "@/components/pixel-art/pixel-font";

const LETTERS = [...new Set("MERRYCHRISTMAS")];

describe("getGlyph", () => {
  it.each([...LETTERS, " "])("has a square sprite for '%s'", (char) => {
    const glyph = getGlyph(char);

    expect(GLYPH_SIZE).toBe(5);
    expect(glyph).toHaveLength(GLYPH_SIZE);
    for (const line of glyph ?? []) {
      expect(line).toMatch(/^[X.]{5}$/);
    }
  });

  it("draws every letter differently", () => {
    const shapes = LETTERS.map((char) => getGlyph(char)?.join("\n"));

    expect(new Set(shapes).size).toBe(LETTERS.length);
  });

  it("keeps the space blank", () => {
    expect(getGlyph(" ")?.join("")).not.toContain("X");
  });

  it("has no sprite for an unknown character", () => {
    expect(getGlyph("?")).toBeUndefined();
  });
});
