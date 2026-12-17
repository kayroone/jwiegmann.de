import { describe, it, expect, vi } from "vitest";
import { drawName, getNameLayout } from "@/components/pixel-art/pixel-name";

const PAGE_PADDING = 32;

function record(availableWidth: number) {
  const layout = getNameLayout(availableWidth);
  const rects: number[][] = [];
  const context = {
    fillStyle: "",
    fillRect: vi.fn((...rect: number[]) => {
      rects.push(rect);
    }),
  };
  drawName(context as unknown as CanvasRenderingContext2D, layout);
  return { layout, rects, color: context.fillStyle };
}

describe("getNameLayout", () => {
  it.each([1280, 768, 667, 568])("is one line at %i px", (viewportWidth) => {
    expect(getNameLayout(viewportWidth - PAGE_PADDING).lines).toEqual([
      "JAN WIEGMANN",
    ]);
  });

  it.each([430, 375, 320])("is two lines at %i px", (viewportWidth) => {
    expect(getNameLayout(viewportWidth - PAGE_PADDING).lines).toEqual([
      "JAN",
      "WIEGMANN",
    ]);
  });

  it("always fits and uses whole pixels", () => {
    for (let available = 288; available <= 2000; available++) {
      const { width, height, pixelSize } = getNameLayout(available);

      expect(width).toBeLessThanOrEqual(available);
      expect(Number.isInteger(pixelSize)).toBe(true);
      expect(width % pixelSize).toBe(0);
      expect(height % pixelSize).toBe(0);
    }
  });

  it("does not grow forever", () => {
    expect(getNameLayout(5000)).toEqual(getNameLayout(1248));
  });
});

describe("drawName", () => {
  it.each([1248, 343, 288])("fills its size exactly at %i px", (available) => {
    const { layout, rects } = record(available);

    expect(Math.min(...rects.map(([x]) => x))).toBe(0);
    expect(Math.min(...rects.map(([, y]) => y))).toBe(0);
    expect(Math.max(...rects.map(([x, , width]) => x + width))).toBe(
      layout.width,
    );
    expect(Math.max(...rects.map(([, y, , height]) => y + height))).toBe(
      layout.height,
    );
  });

  it("stays on its own pixel grid", () => {
    const { layout, rects } = record(343);

    for (const value of rects.flat()) {
      expect(value % layout.pixelSize).toBe(0);
    }
  });

  it("is white like the plain name", () => {
    expect(record(1248).color).toBe("#ffffff");
  });

  it("knows the center of the first word", () => {
    const wide = record(1248);
    const firstGap = wide.layout.pixelSize * 23;
    const jan = wide.rects.filter(([x]) => x < firstGap);

    expect(wide.layout.firstWordCenter).toBe(firstGap / 2);
    expect(Math.max(...jan.map(([x, , width]) => x + width))).toBe(firstGap);

    const narrow = getNameLayout(343);
    expect(narrow.firstWordCenter).toBe(narrow.width / 2);
  });
});
