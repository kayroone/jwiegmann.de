import { drawSprite } from "./pixel-font";

const NAME_COLOR = "#ffffff";
const WORDS = ["JAN", "WIEGMANN"];
const GLYPH_ROWS = 9;
const LETTER_GAP = 1;
const LINE_GAP = 3;
const MAX_PIXEL_SIZE = 8;
const MIN_SINGLE_LINE_PIXEL_SIZE = 5;

const GLYPHS: Readonly<Record<string, readonly string[]>> = {
  A: [
    "..XXX..",
    ".XXXXX.",
    "XX...XX",
    "XX...XX",
    "XXXXXXX",
    "XXXXXXX",
    "XX...XX",
    "XX...XX",
    "XX...XX",
  ],
  E: [
    "XXXXXX",
    "XXXXXX",
    "XX....",
    "XXXXX.",
    "XXXXX.",
    "XX....",
    "XX....",
    "XXXXXX",
    "XXXXXX",
  ],
  G: [
    ".XXXXX.",
    "XXXXXXX",
    "XX.....",
    "XX.....",
    "XX.XXXX",
    "XX.XXXX",
    "XX...XX",
    "XXXXXXX",
    ".XXXXX.",
  ],
  I: ["XX", "XX", "XX", "XX", "XX", "XX", "XX", "XX", "XX"],
  J: [
    ".....XX",
    ".....XX",
    ".....XX",
    ".....XX",
    ".....XX",
    ".....XX",
    "XX...XX",
    "XXXXXXX",
    ".XXXXX.",
  ],
  M: [
    "XX...XX",
    "XXX.XXX",
    "XXXXXXX",
    "XXXXXXX",
    "XX.X.XX",
    "XX...XX",
    "XX...XX",
    "XX...XX",
    "XX...XX",
  ],
  N: [
    "XX...XX",
    "XXX..XX",
    "XXXX.XX",
    "XXXXXXX",
    "XX.XXXX",
    "XX..XXX",
    "XX...XX",
    "XX...XX",
    "XX...XX",
  ],
  W: [
    "XX...XX",
    "XX...XX",
    "XX...XX",
    "XX...XX",
    "XX.X.XX",
    "XXXXXXX",
    "XXXXXXX",
    "XXX.XXX",
    "XX...XX",
  ],
  " ": Array(GLYPH_ROWS).fill(".."),
};

export interface NameLayout {
  readonly lines: readonly string[];
  readonly pixelSize: number;
  readonly width: number;
  readonly height: number;
  readonly firstWordCenter: number;
}

function getLineCols(line: string): number {
  return [...line].reduce(
    (cols, char) => cols + GLYPHS[char][0].length + LETTER_GAP,
    -LETTER_GAP,
  );
}

function getCols(lines: readonly string[]): number {
  return Math.max(...lines.map(getLineCols));
}

function getPixelSize(
  lines: readonly string[],
  availableWidth: number,
): number {
  return Math.max(
    1,
    Math.min(MAX_PIXEL_SIZE, Math.floor(availableWidth / getCols(lines))),
  );
}

export function getNameLayout(availableWidth: number): NameLayout {
  const singleLine = [WORDS.join(" ")];
  const lines =
    getPixelSize(singleLine, availableWidth) >= MIN_SINGLE_LINE_PIXEL_SIZE
      ? singleLine
      : WORDS;
  const pixelSize = getPixelSize(lines, availableWidth);
  const cols = getCols(lines);
  const rows = lines.length * (GLYPH_ROWS + LINE_GAP) - LINE_GAP;
  const firstWordCols = lines.length === 1 ? getLineCols(WORDS[0]) : cols;

  return {
    lines,
    pixelSize,
    width: cols * pixelSize,
    height: rows * pixelSize,
    firstWordCenter: (firstWordCols * pixelSize) / 2,
  };
}

export function drawName(
  ctx: CanvasRenderingContext2D,
  { lines, pixelSize }: NameLayout,
): void {
  const cols = getCols(lines);
  ctx.fillStyle = NAME_COLOR;

  lines.forEach((line, lineIndex) => {
    const row = lineIndex * (GLYPH_ROWS + LINE_GAP);
    let col = (cols - getLineCols(line)) / 2;

    for (const char of line) {
      drawSprite(ctx, GLYPHS[char], col, row, pixelSize);
      col += GLYPHS[char][0].length + LETTER_GAP;
    }
  });
}
