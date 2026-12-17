import { GLYPH_SIZE, drawSprite, getGlyph } from "./pixel-font";
import { PIXEL_SIZE } from "./pixel-size";

export const BUBBLE_COLOR = "#ffffff";
export const TEXT_COLOR = "#c0392b";

const LINES = ["MERRY", "CHRISTMAS"];
const PADDING_COLS = 8;
const PADDING_ROWS = 3;
const LINE_GAP = 2;
const LETTER_GAP = 1;
const EDGE_INSETS = [10, 6, 4, 3, 2, 1, 1];
const TAIL_COL = 20;
const TAIL_WIDTHS = [4, 3, 2, 1];
const EDGE_MARGIN = 16;
const TOP_MARGIN = 8;
const STAGES = 4;
const GROWTH_STAGES = STAGES - 1;

const BODY_COLS = Math.max(...LINES.map(getLineCols)) + 2 * PADDING_COLS;
const BODY_ROWS =
  LINES.length * (GLYPH_SIZE + LINE_GAP) - LINE_GAP + 2 * PADDING_ROWS;

export const BUBBLE_WIDTH = BODY_COLS * PIXEL_SIZE;
export const BUBBLE_HEIGHT = (BODY_ROWS + TAIL_WIDTHS.length) * PIXEL_SIZE;
export const TAIL_TIP_X = (TAIL_COL + 0.5) * PIXEL_SIZE;

function getLineCols(line: string): number {
  return line.length * (GLYPH_SIZE + LETTER_GAP) - LETTER_GAP;
}

function fillCells(
  ctx: CanvasRenderingContext2D,
  col: number,
  row: number,
  count: number,
) {
  ctx.fillRect(
    col * PIXEL_SIZE,
    row * PIXEL_SIZE,
    count * PIXEL_SIZE,
    PIXEL_SIZE,
  );
}

function drawBody(ctx: CanvasRenderingContext2D, scale: number) {
  const rows = Math.ceil(BODY_ROWS * scale);

  for (let row = 0; row < rows; row++) {
    const fullRow = Math.floor(row / scale);
    const inset = EDGE_INSETS[Math.min(fullRow, BODY_ROWS - 1 - fullRow)] ?? 0;
    const reachLeft = Math.round((TAIL_COL - inset) * scale);
    const reachRight = Math.round((BODY_COLS - 1 - inset - TAIL_COL) * scale);
    fillCells(
      ctx,
      TAIL_COL - reachLeft,
      BODY_ROWS - 1 - row,
      reachLeft + reachRight + 1,
    );
  }
}

function drawTail(ctx: CanvasRenderingContext2D) {
  TAIL_WIDTHS.forEach((width, row) => {
    fillCells(ctx, TAIL_COL, BODY_ROWS + row, width);
  });
}

function drawText(ctx: CanvasRenderingContext2D) {
  LINES.forEach((line, lineIndex) => {
    const left = (BODY_COLS - getLineCols(line)) / 2;
    const top = PADDING_ROWS + lineIndex * (GLYPH_SIZE + LINE_GAP);

    [...line].forEach((char, charIndex) => {
      const charLeft = left + charIndex * (GLYPH_SIZE + LETTER_GAP);
      drawSprite(ctx, getGlyph(char) ?? [], charLeft, top, PIXEL_SIZE);
    });
  });
}

export function drawBubble(
  ctx: CanvasRenderingContext2D,
  progress: number,
): void {
  const stage = Math.ceil(Math.min(1, Math.max(0, progress)) * STAGES);
  if (stage === 0) {
    return;
  }

  ctx.fillStyle = BUBBLE_COLOR;
  drawBody(ctx, Math.min(1, stage / GROWTH_STAGES));
  drawTail(ctx);

  if (stage === STAGES) {
    ctx.fillStyle = TEXT_COLOR;
    drawText(ctx);
  }
}

export function getBubbleLeft(
  wordCenter: number,
  viewportWidth: number,
): number {
  const rightmost = viewportWidth - EDGE_MARGIN - BUBBLE_WIDTH;
  return Math.round(
    Math.max(EDGE_MARGIN, Math.min(wordCenter - TAIL_TIP_X, rightmost)),
  );
}

export function getRoomForBubble(nameTop: number, gap: number): number {
  return Math.max(0, 2 * (TOP_MARGIN + BUBBLE_HEIGHT + gap - nameTop));
}
