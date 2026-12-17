export const GLYPH_SIZE = 5;

const GLYPHS: ReadonlyMap<string, readonly string[]> = new Map([
  ["A", [".XXX.", "X...X", "XXXXX", "X...X", "X...X"]],
  ["C", [".XXXX", "X....", "X....", "X....", ".XXXX"]],
  ["E", ["XXXXX", "X....", "XXXX.", "X....", "XXXXX"]],
  ["H", ["X...X", "X...X", "XXXXX", "X...X", "X...X"]],
  ["I", ["XXXXX", "..X..", "..X..", "..X..", "XXXXX"]],
  ["M", ["X...X", "XX.XX", "X.X.X", "X...X", "X...X"]],
  ["R", ["XXXX.", "X...X", "XXXX.", "X..X.", "X...X"]],
  ["S", [".XXXX", "X....", ".XXX.", "....X", "XXXX."]],
  ["T", ["XXXXX", "..X..", "..X..", "..X..", "..X.."]],
  ["Y", ["X...X", ".X.X.", "..X..", "..X..", "..X.."]],
  [" ", [".....", ".....", ".....", ".....", "....."]],
]);

export function getGlyph(char: string): readonly string[] | undefined {
  return GLYPHS.get(char);
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: readonly string[],
  col: number,
  row: number,
  pixelSize: number,
): void {
  sprite.forEach((line, lineIndex) => {
    [...line].forEach((cell, cellIndex) => {
      if (cell === "X") {
        ctx.fillRect(
          (col + cellIndex) * pixelSize,
          (row + lineIndex) * pixelSize,
          pixelSize,
          pixelSize,
        );
      }
    });
  });
}
