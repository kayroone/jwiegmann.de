import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { PIXEL_SIZE } from "@/components/pixel-art/pixel-size";
import { getGlyph } from "@/components/pixel-art/pixel-font";
import {
  BUBBLE_COLOR,
  BUBBLE_HEIGHT,
  BUBBLE_WIDTH,
  TAIL_TIP_X,
  TEXT_COLOR,
  drawBubble,
  getBubbleLeft,
  getRoomForBubble,
} from "@/components/pixel-art/speech-bubble";

const COLS = BUBBLE_WIDTH / PIXEL_SIZE;
const ROWS = BUBBLE_HEIGHT / PIXEL_SIZE;

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

function record(progress: number): Rect[] {
  const rects: Rect[] = [];
  const context = {
    fillStyle: "",
    fillRect: vi.fn((x: number, y: number, width: number, height: number) => {
      rects.push({ x, y, width, height, color: context.fillStyle });
    }),
  };
  drawBubble(context as unknown as CanvasRenderingContext2D, progress);
  return rects;
}

function cells(rects: Rect[], color: string): Set<string> {
  const covered = new Set<string>();
  for (const rect of rects.filter((candidate) => candidate.color === color)) {
    for (let y = rect.y; y < rect.y + rect.height; y += PIXEL_SIZE) {
      for (let x = rect.x; x < rect.x + rect.width; x += PIXEL_SIZE) {
        covered.add(`${x / PIXEL_SIZE},${y / PIXEL_SIZE}`);
      }
    }
  }
  return covered;
}

function toLines(covered: Set<string>): string[] {
  return Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: COLS }, (_, col) =>
      covered.has(`${col},${row}`) ? "X" : ".",
    ).join(""),
  );
}

function renderLine(text: string): string[] {
  return Array.from({ length: 5 }, (_, row) => {
    const line = [...text].map((char) => getGlyph(char)?.[row]).join(".");
    const left = (COLS - line.length) / 2;
    return line.padStart(left + line.length, ".").padEnd(COLS, ".");
  });
}

function contrast(first: string, second: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
      .map((value) =>
        value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
      );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [dark, light] = [luminance(first), luminance(second)].sort(
    (a, b) => a - b,
  );
  return (light + 0.05) / (dark + 0.05);
}

describe("bubble shape", () => {
  const shape = toLines(cells(record(1), BUBBLE_COLOR));
  const widths = shape.map((line) => line.replaceAll(".", "").length);

  it("fits next to the page edge on a small phone", () => {
    expect(BUBBLE_WIDTH).toBeLessThanOrEqual(320 - 32);
  });

  it("is round at the top and the bottom", () => {
    const body = widths.slice(0, -4);

    expect(body).toEqual([...body].reverse());
    expect(body[0]).toBeLessThan(COLS);
    expect(Math.max(...body)).toBe(COLS);
  });

  it("has a tail with a straight left edge that ends in one pixel", () => {
    const tail = shape.slice(-4);
    const tipCol = Math.floor(TAIL_TIP_X / PIXEL_SIZE);

    expect(tail.map((line) => line.indexOf("X"))).toEqual(
      tail.map(() => tipCol),
    );
    expect(widths.slice(-4)).toEqual([4, 3, 2, 1]);
    expect(tipCol).toBeLessThan(COLS / 2);
  });
});

describe("drawBubble", () => {
  it("draws nothing before it starts", () => {
    expect(record(0)).toEqual([]);
  });

  it("writes the greeting centered on two lines", () => {
    const text = toLines(cells(record(1), TEXT_COLOR));

    expect(text.filter((line) => line.includes("X"))).toEqual([
      ...renderLine("MERRY"),
      ...renderLine("CHRISTMAS"),
    ]);
  });

  it("keeps white space around every letter", () => {
    const rects = record(1);
    const white = cells(rects, BUBBLE_COLOR);

    for (const cell of cells(rects, TEXT_COLOR)) {
      const [col, row] = cell.split(",").map(Number);
      for (const dx of [-2, 0, 2]) {
        for (const dy of [-2, 0, 2]) {
          expect(white.has(`${col + dx},${row + dy}`)).toBe(true);
        }
      }
    }
  });

  it("stays on the pixel grid and inside its size", () => {
    for (const { x, y, width, height } of record(1)) {
      for (const value of [x, y, width, height]) {
        expect(value % PIXEL_SIZE).toBe(0);
      }
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(BUBBLE_WIDTH);
      expect(y + height).toBeLessThanOrEqual(BUBBLE_HEIGHT);
    }
  });

  it("draws the same bubble on every call", () => {
    expect(record(1)).toEqual(record(1));
  });

  it("keeps the text readable", () => {
    expect(contrast(TEXT_COLOR, BUBBLE_COLOR)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("bubble stages", () => {
  it("grows from the tail", () => {
    const tip = `${Math.floor(TAIL_TIP_X / PIXEL_SIZE)},${ROWS - 1}`;
    const areas = [0.25, 0.5, 0.75, 1].map((progress) =>
      cells(record(progress), BUBBLE_COLOR),
    );

    for (const area of areas) {
      expect(area.has(tip)).toBe(true);
    }
    for (const [index, area] of areas.slice(0, 2).entries()) {
      expect(area.size).toBeLessThan(areas[index + 1].size);
      expect([...area].every((cell) => areas[index + 1].has(cell))).toBe(true);
    }
    expect(areas[3]).toEqual(areas[2]);
  });

  it("shows the text in the last stage only", () => {
    for (const progress of [0.25, 0.5, 0.75]) {
      expect(cells(record(progress), TEXT_COLOR).size).toBe(0);
    }
    expect(cells(record(1), TEXT_COLOR).size).toBeGreaterThan(0);
  });

  it("moves in whole stages", () => {
    expect(record(0.1)).toEqual(record(0.25));
    expect(record(1.5)).toEqual(record(1));
  });
});

describe("getBubbleLeft", () => {
  it("points the tail at the word", () => {
    const left = getBubbleLeft(368.3, 1280);

    expect(Number.isInteger(left)).toBe(true);
    expect(Math.abs(left + TAIL_TIP_X - 368.3)).toBeLessThanOrEqual(0.5);
  });

  it.each([
    [187.5, 375, 130, 245],
    [160, 320, 102, 217],
  ])(
    "stays on screen at %f of %i px and still points at the word",
    (wordCenter, viewportWidth, wordLeft, wordRight) => {
      const left = getBubbleLeft(wordCenter, viewportWidth);

      expect(left).toBeGreaterThanOrEqual(0);
      expect(left + BUBBLE_WIDTH).toBeLessThan(viewportWidth);
      expect(left + TAIL_TIP_X).toBeGreaterThan(wordLeft);
      expect(left + TAIL_TIP_X).toBeLessThan(wordRight);
    },
  );
});

describe("getRoomForBubble", () => {
  it("leaves the name in place when there is enough room", () => {
    expect(getRoomForBubble(294, 16)).toBe(0);
  });

  it.each([
    [92, 14],
    [60, 12],
  ])("moves a centered name at %i px down far enough", (nameTop, gap) => {
    const movedTop = nameTop + getRoomForBubble(nameTop, gap) / 2;

    expect(movedTop - gap - BUBBLE_HEIGHT).toBeGreaterThan(0);
  });
});

describe("module isolation", () => {
  it.each([
    "components/pixel-art/pixel-font.ts",
    "components/pixel-art/speech-bubble.ts",
    "components/pixel-art/bubble-animation.ts",
    "components/pixel-art/pixel-name.ts",
  ])("%s stays free of the hero and the DOM", (path) => {
    const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

    expect(source).not.toMatch(
      /hero-animation|framer-motion|lucide-react|\bwindow\b|\bdocument\b|matchMedia/,
    );
  });
});
