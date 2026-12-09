import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { PIXEL_SIZE } from "@/components/pixel-art/pixel-size";
import { PIXEL_SIZE as HERO_PIXEL_SIZE } from "@/app/components/hero-animation";
import {
  PixelFall,
  STILL_TIME,
  type FallParams,
  type FallPixel,
} from "@/components/pixel-art/pixel-fall";
import {
  CRYSTAL_FALL,
  CRYSTAL_FALL_CALM,
  CRYSTAL_PALETTE,
  CRYSTAL_SPRITE,
} from "@/components/pixel-art/crystals";

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sequence(values: number[]): () => number {
  let index = 0;
  return () => values[index++] ?? 0;
}

function createRecordingContext() {
  const fillStyles: string[] = [];
  let fillStyle = "";
  let fillStyleAssignments = 0;
  const context = {
    get fillStyle() {
      return fillStyle;
    },
    set fillStyle(value: string) {
      fillStyle = value;
      fillStyleAssignments++;
    },
    fillRect: vi.fn(
      (_x: number, _y: number, _width: number, _height: number) => {
        fillStyles.push(fillStyle);
      },
    ),
  };
  return {
    context,
    fillStyles,
    assignments: () => fillStyleAssignments,
  };
}

const WHITE = "rgb(255, 255, 255)";
const ICE = "rgb(200, 230, 255)";

const TEST_PARAMS: FallParams = {
  sprite: ["X"],
  palette: [WHITE],
  density: 0.001,
  speed: 40,
  driftAmplitude: 0,
  driftFrequency: 1,
};

const xs = (pixels: FallPixel[]) => pixels.map((pixel) => pixel.x);
const ys = (pixels: FallPixel[]) => pixels.map((pixel) => pixel.y);

describe("PIXEL_SIZE module", () => {
  it("defines the shared pixel size", () => {
    expect(PIXEL_SIZE).toBe(4);
  });

  it("is the same value the hero animation exports", () => {
    expect(HERO_PIXEL_SIZE).toBe(PIXEL_SIZE);
  });
});

describe("PixelFall", () => {
  describe("particle count", () => {
    it.each([
      [800, 600, 480],
      [375, 667, 250],
      [1920, 1080, 2074],
      [1, 1, 1],
      [0, 0, 0],
      [0, 600, 0],
      [800, 0, 0],
    ])("%ix%i holds %i particles", (width, height, expected) => {
      const fall = new PixelFall(width, height, TEST_PARAMS, mulberry32(42));

      expect(fall.particleCount).toBe(expected);
    });

    it("grows with the canvas area", () => {
      const large = new PixelFall(1920, 1080, TEST_PARAMS, mulberry32(42));
      const small = new PixelFall(375, 667, TEST_PARAMS, mulberry32(42));
      const ratio = large.particleCount / small.particleCount;

      expect(ratio).toBeGreaterThan(8.2);
      expect(ratio).toBeLessThan(8.4);
    });

    it("draws five seeds per particle from the random source", () => {
      const random = vi.fn(mulberry32(42));
      new PixelFall(800, 600, TEST_PARAMS, random);

      expect(random).toHaveBeenCalledTimes(5 * 480);
    });

    it("falls back to Math.random", () => {
      expect(() => new PixelFall(800, 600, TEST_PARAMS)).not.toThrow();
    });
  });

  describe("getParticlePixels", () => {
    it("keeps every pixel on the grid and inside the canvas", () => {
      const fall = new PixelFall(800, 600, TEST_PARAMS, mulberry32(42));

      for (const time of [0, 0.37, 3.5, 1_000_000]) {
        for (const pixel of fall.getParticlePixels(time)) {
          expect(pixel.x % PIXEL_SIZE).toBe(0);
          expect(pixel.y % PIXEL_SIZE).toBe(0);
          expect(pixel.x).toBeGreaterThanOrEqual(0);
          expect(pixel.x).toBeLessThan(800);
          expect(pixel.y).toBeGreaterThanOrEqual(0);
          expect(pixel.y).toBeLessThan(600);
        }
      }
    });

    it("is deterministic for the same seeds and time", () => {
      const first = new PixelFall(800, 600, TEST_PARAMS, mulberry32(42));
      const second = new PixelFall(800, 600, TEST_PARAMS, mulberry32(42));

      expect(first.getParticlePixels(3.5)).toEqual(
        second.getParticlePixels(3.5),
      );
    });

    it("draws no randomness and keeps no state", () => {
      const random = vi.fn(mulberry32(42));
      const fall = new PixelFall(800, 600, TEST_PARAMS, random);
      random.mockClear();

      const first = fall.getParticlePixels(2);
      const second = fall.getParticlePixels(2);

      expect(random).not.toHaveBeenCalled();
      expect(first).toEqual(second);
    });

    it("moves particles down over time", () => {
      const fall = new PixelFall(800, 600, TEST_PARAMS, mulberry32(42));
      const before = fall.getParticlePixels(0);
      const after = fall.getParticlePixels(1);
      const upperHalf = before
        .map((pixel, index) => index)
        .filter((index) => before[index].y < 300);

      expect(upperHalf.length).toBeGreaterThan(0);
      for (const index of upperHalf) {
        expect(after[index].y).toBeGreaterThan(before[index].y);
      }
    });

    it("wraps particles back to the top", () => {
      const fall = new PixelFall(800, 600, TEST_PARAMS, mulberry32(42));
      const times = Array.from({ length: 61 }, (_, step) => step * 0.5);
      const frames = times.map((time) => ys(fall.getParticlePixels(time)));

      for (let index = 0; index < fall.particleCount; index++) {
        const path = frames.map((frame) => frame[index]);
        const wraps = path.some((y, step) => step > 0 && y < path[step - 1]);
        expect(wraps).toBe(true);
      }
    });

    it("scatters particles over the height at time zero", () => {
      const fall = new PixelFall(800, 600, TEST_PARAMS, mulberry32(42));
      const heights = ys(fall.getParticlePixels(0));

      expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(300);
      expect(new Set(heights).size).toBeGreaterThan(10);
    });

    it("places sprite pixels at their grid offsets", () => {
      const fall = new PixelFall(
        800,
        600,
        { ...TEST_PARAMS, sprite: ["X.", ".X"], density: 1e-9 },
        mulberry32(42),
      );
      const [first, second] = fall.getParticlePixels(1.3);

      expect(fall.particleCount).toBe(1);
      expect(fall.getParticlePixels(1.3)).toHaveLength(2);
      expect(second.x).toBe((first.x + PIXEL_SIZE) % 800);
      expect(second.y).toBe((first.y + PIXEL_SIZE) % 600);
    });

    it("returns no pixels for an empty sprite", () => {
      const fall = new PixelFall(
        800,
        600,
        { ...TEST_PARAMS, sprite: ["...", "..."] },
        mulberry32(42),
      );

      expect(fall.getParticlePixels(2)).toEqual([]);
    });

    it("handles degenerate canvases", () => {
      expect(
        new PixelFall(0, 0, TEST_PARAMS, mulberry32(42)).getParticlePixels(2),
      ).toEqual([]);
      expect(
        new PixelFall(1, 1, TEST_PARAMS, mulberry32(42)).getParticlePixels(2),
      ).toEqual([{ x: 0, y: 0, color: WHITE }]);
    });
  });

  describe("drift", () => {
    it("keeps x fixed without drift", () => {
      const fall = new PixelFall(800, 600, TEST_PARAMS, mulberry32(42));

      expect(xs(fall.getParticlePixels(1.7))).toEqual(
        xs(fall.getParticlePixels(0)),
      );
      expect(xs(fall.getParticlePixels(5))).toEqual(
        xs(fall.getParticlePixels(0)),
      );
    });

    it("sways particles sideways inside the canvas", () => {
      const fall = new PixelFall(
        800,
        600,
        { ...TEST_PARAMS, driftAmplitude: 16 },
        mulberry32(42),
      );

      expect(xs(fall.getParticlePixels(1))).not.toEqual(
        xs(fall.getParticlePixels(0)),
      );
      for (const x of xs(fall.getParticlePixels(1_000_000))) {
        expect(x % PIXEL_SIZE).toBe(0);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThan(800);
      }
    });

    it("wraps a particle drifting past the right edge to the left", () => {
      const params = {
        ...TEST_PARAMS,
        density: 1e-9,
        driftAmplitude: 8,
        driftFrequency: 0.7,
      };
      const fall = new PixelFall(800, 600, params, sequence([798 / 800]));
      const quarterSwing = Math.PI / 2 / params.driftFrequency;

      expect(fall.getParticlePixels(0)[0].x).toBe(796);
      expect(fall.getParticlePixels(quarterSwing)[0].x).toBe(4);
    });
  });

  describe("colors", () => {
    const twoTone = { ...TEST_PARAMS, palette: [WHITE, ICE] };

    it("gives every particle a palette color", () => {
      const fall = new PixelFall(800, 600, twoTone, mulberry32(42));
      const colors = fall.getParticlePixels(2).map((pixel) => pixel.color);

      expect(new Set(colors)).toEqual(new Set([WHITE, ICE]));
    });

    it("keeps the color of a particle over time", () => {
      const fall = new PixelFall(800, 600, twoTone, mulberry32(42));

      expect(fall.getParticlePixels(5).map((pixel) => pixel.color)).toEqual(
        fall.getParticlePixels(0).map((pixel) => pixel.color),
      );
    });
  });

  describe("draw", () => {
    it("sets each palette color at most once", () => {
      const fall = new PixelFall(
        800,
        600,
        { ...TEST_PARAMS, palette: [WHITE, ICE] },
        mulberry32(42),
      );
      const { context, fillStyles, assignments } = createRecordingContext();

      fall.draw(context as unknown as CanvasRenderingContext2D, 2);

      expect(new Set(fillStyles)).toEqual(new Set([WHITE, ICE]));
      expect(assignments()).toBe(2);
    });

    it("sets a single color once per frame", () => {
      const fall = new PixelFall(800, 600, TEST_PARAMS, mulberry32(42));

      for (let frame = 0; frame < 2; frame++) {
        const { context, assignments } = createRecordingContext();
        fall.draw(context as unknown as CanvasRenderingContext2D, frame);
        expect(assignments()).toBe(1);
      }
    });

    it("paints one grid cell per pixel", () => {
      const fall = new PixelFall(800, 600, TEST_PARAMS, mulberry32(42));
      const { context } = createRecordingContext();

      fall.draw(context as unknown as CanvasRenderingContext2D, 2);

      expect(context.fillRect.mock.calls).toEqual(
        fall
          .getParticlePixels(2)
          .map((pixel) => [pixel.x, pixel.y, PIXEL_SIZE, PIXEL_SIZE]),
      );
    });

    it("paints nothing for an empty sprite", () => {
      const fall = new PixelFall(
        800,
        600,
        { ...TEST_PARAMS, sprite: ["."] },
        mulberry32(42),
      );
      const { context, assignments } = createRecordingContext();

      fall.draw(context as unknown as CanvasRenderingContext2D, 2);

      expect(context.fillRect).not.toHaveBeenCalled();
      expect(assignments()).toBe(0);
    });
  });
});

describe("PixelFall resize", () => {
  const drifting = { ...TEST_PARAMS, driftAmplitude: 8 };

  it("ignores a small loss of height", () => {
    const fall = new PixelFall(800, 600, drifting, mulberry32(42));
    const before = fall.getParticlePixels(2);

    fall.resize(800, 540);

    expect(fall.getParticlePixels(2)).toEqual(before);
    expect(fall.particleCount).toBe(480);
  });

  it("follows any gain in height", () => {
    const fall = new PixelFall(800, 600, drifting, mulberry32(42));

    fall.resize(800, 656);

    expect(fall.particleCount).toBe(Math.round(800 * 656 * 0.001));
    expect(Math.max(...ys(fall.getParticlePixels(2)))).toBeGreaterThan(600);
  });

  it("keeps the larger height when it shrinks a little again", () => {
    const fall = new PixelFall(800, 600, drifting, mulberry32(42));
    fall.resize(800, 656);
    const grown = fall.getParticlePixels(2);

    fall.resize(800, 600);

    expect(fall.getParticlePixels(2)).toEqual(grown);
  });

  it("follows a loss of height from the threshold on", () => {
    const fall = new PixelFall(800, 600, drifting, mulberry32(42));

    fall.resize(800, 450);

    expect(fall.particleCount).toBe(360);
    expect(Math.max(...ys(fall.getParticlePixels(2)))).toBeLessThan(450);
  });

  it("follows a narrower canvas", () => {
    const fall = new PixelFall(800, 600, drifting, mulberry32(42));

    fall.resize(375, 600);

    expect(fall.particleCount).toBe(225);
    expect(Math.max(...xs(fall.getParticlePixels(2)))).toBeLessThan(375);
  });

  it("fills a wider canvas", () => {
    const fall = new PixelFall(375, 600, drifting, mulberry32(42));

    fall.resize(1920, 600);

    expect(fall.particleCount).toBe(1152);
    expect(Math.max(...xs(fall.getParticlePixels(2)))).toBeGreaterThan(1500);
  });

  it("keeps the seeds when the canvas comes back", () => {
    const fall = new PixelFall(800, 600, drifting, mulberry32(42));
    const before = fall.getParticlePixels(2);

    fall.resize(375, 600);
    fall.resize(800, 600);

    expect(fall.getParticlePixels(2)).toEqual(before);
  });

  it("starts falling after the first layout", () => {
    const fall = new PixelFall(0, 0, drifting, mulberry32(42));

    fall.resize(800, 600);

    expect(fall.particleCount).toBe(480);
    for (const pixel of fall.getParticlePixels(2)) {
      expect(pixel.x).toBeLessThan(800);
      expect(pixel.y).toBeLessThan(600);
    }
  });

  it("draws no randomness when shrinking", () => {
    const random = vi.fn(mulberry32(42));
    const fall = new PixelFall(800, 600, drifting, random);
    random.mockClear();

    fall.resize(375, 600);

    expect(random).not.toHaveBeenCalled();
  });
});

describe("crystal presets", () => {
  it("makes the calm preset half as fast", () => {
    expect(CRYSTAL_FALL_CALM.speed).toBeCloseTo(CRYSTAL_FALL.speed * 0.5);
    expect(CRYSTAL_FALL_CALM.sprite).toBe(CRYSTAL_FALL.sprite);
    expect(CRYSTAL_FALL_CALM.palette).toBe(CRYSTAL_FALL.palette);
  });

  it("uses translucent rgba colors", () => {
    expect(CRYSTAL_PALETTE.length).toBeGreaterThan(0);
    for (const color of CRYSTAL_PALETTE) {
      expect(color).toMatch(/^rgba\(\d+, \d+, \d+, 0?\.\d+\)$/);
    }
  });

  it("draws the crystal on a rectangular pixel grid", () => {
    const width = CRYSTAL_SPRITE[0].length;

    for (const line of CRYSTAL_SPRITE) {
      expect(line).toHaveLength(width);
      expect(line).toMatch(/^[X.]+$/);
    }
    expect(CRYSTAL_SPRITE.join("")).toContain("X");
  });

  it("keeps at least one crystal in a narrow blog strip", () => {
    const strip = new PixelFall(320, 120, CRYSTAL_FALL_CALM, mulberry32(7));

    expect(strip.particleCount).toBeGreaterThanOrEqual(1);
  });
});

describe("still frame", () => {
  it("shows the same crystals on every call", () => {
    const still = new PixelFall(1440, 900, CRYSTAL_FALL, mulberry32(7));
    const first = still.getParticlePixels(STILL_TIME);

    expect(first.length).toBeGreaterThan(0);
    expect(still.getParticlePixels(STILL_TIME)).toEqual(first);
  });
});

describe("module isolation", () => {
  it.each([
    "components/pixel-art/pixel-size.ts",
    "components/pixel-art/pixel-fall.ts",
    "components/pixel-art/crystals.ts",
  ])("%s stays free of the hero and the DOM", (path) => {
    const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

    expect(source).not.toMatch(
      /hero-animation|framer-motion|lucide-react|\bwindow\b|\bdocument\b|matchMedia/,
    );
  });
});
