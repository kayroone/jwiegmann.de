import { PIXEL_SIZE } from "./pixel-size";

export interface FallParams {
  readonly sprite: readonly string[];
  readonly palette: readonly string[];
  readonly density: number;
  readonly speed: number;
  readonly driftAmplitude: number;
  readonly driftFrequency: number;
}

export interface FallPixel {
  x: number;
  y: number;
  color: string;
}

interface FallSeed {
  u: number;
  v: number;
  phase: number;
  colorIndex: number;
  speedFactor: number;
}

export const STILL_TIME = 0;

function positiveModulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

function getSpriteOffsets(
  sprite: readonly string[],
): { col: number; row: number }[] {
  const offsets: { col: number; row: number }[] = [];
  sprite.forEach((line, row) => {
    [...line].forEach((cell, col) => {
      if (cell === "X") {
        offsets.push({ col, row });
      }
    });
  });
  return offsets;
}

export class PixelFall {
  static readonly RESIZE_THRESHOLD = 0.25;

  private width: number;
  private wrapHeight: number;
  private count = 0;
  private readonly params: FallParams;
  private readonly random: () => number;
  private readonly seeds: FallSeed[] = [];
  private readonly spriteOffsets: { col: number; row: number }[];

  constructor(
    width: number,
    height: number,
    params: FallParams,
    random: () => number = Math.random,
  ) {
    this.params = params;
    this.random = random;
    this.width = width;
    this.wrapHeight = height;
    this.spriteOffsets = getSpriteOffsets(params.sprite);
    this.updateCount();
  }

  get particleCount(): number {
    return this.count;
  }

  getParticlePixels(time: number): FallPixel[] {
    const { speed, driftAmplitude, driftFrequency, palette } = this.params;
    const cols = Math.max(1, Math.floor(this.width / PIXEL_SIZE));
    const rows = Math.max(1, Math.floor(this.wrapHeight / PIXEL_SIZE));
    const pixels: FallPixel[] = [];

    for (const seed of this.seeds.slice(0, this.count)) {
      const anchorX =
        seed.u * this.width +
        driftAmplitude * Math.sin(time * driftFrequency + seed.phase);
      const anchorY =
        seed.v * this.wrapHeight + speed * seed.speedFactor * time;
      const cellX = Math.floor(anchorX / PIXEL_SIZE);
      const cellY = Math.floor(anchorY / PIXEL_SIZE);
      const color = palette[seed.colorIndex];

      for (const { col, row } of this.spriteOffsets) {
        pixels.push({
          x: positiveModulo(cellX + col, cols) * PIXEL_SIZE,
          y: positiveModulo(cellY + row, rows) * PIXEL_SIZE,
          color,
        });
      }
    }
    return pixels;
  }

  draw(ctx: CanvasRenderingContext2D, time: number): void {
    const pixels = this.getParticlePixels(time);

    for (const color of new Set(this.params.palette)) {
      const pixelsInColor = pixels.filter((pixel) => pixel.color === color);
      if (pixelsInColor.length === 0) {
        continue;
      }
      ctx.fillStyle = color;
      for (const pixel of pixelsInColor) {
        ctx.fillRect(pixel.x, pixel.y, PIXEL_SIZE, PIXEL_SIZE);
      }
    }
  }

  resize(width: number, height: number): void {
    const widthChanged = width !== this.width;
    const heightChanged =
      this.wrapHeight === 0 ||
      height > this.wrapHeight ||
      this.wrapHeight - height >= PixelFall.RESIZE_THRESHOLD * this.wrapHeight;
    if (!widthChanged && !heightChanged) {
      return;
    }

    this.width = width;
    this.wrapHeight = height;
    this.updateCount();
  }

  private updateCount() {
    const area = this.width * this.wrapHeight;
    this.count =
      area > 0 ? Math.max(1, Math.round(area * this.params.density)) : 0;

    while (this.seeds.length < this.count) {
      this.seeds.push({
        u: this.random(),
        v: this.random(),
        phase: this.random() * Math.PI * 2,
        colorIndex: Math.floor(this.random() * this.params.palette.length),
        speedFactor: 0.75 + this.random() * 0.5,
      });
    }
  }
}
