import { describe, it, expect } from "vitest";
import {
  BubbleAnimation,
  getBubbleProgress,
} from "@/components/pixel-art/bubble-animation";

function createStage(reducedMotion = false) {
  let time = 5000;
  let nextId = 1;
  const frames = new Map<number, () => void>();
  const drawn: number[] = [];
  let requested = 0;
  const animation = new BubbleAnimation({
    draw: (progress) => drawn.push(progress),
    now: () => time,
    requestFrame: (callback) => {
      requested++;
      frames.set(nextId, callback);
      return nextId++;
    },
    cancelFrame: (id) => {
      frames.delete(id);
    },
    reducedMotion,
  });
  return {
    animation,
    drawn,
    requested: () => requested,
    pending: () => frames.size,
    frameAt: (elapsed: number) => {
      time = 5000 + elapsed;
      const callbacks = [...frames.values()];
      frames.clear();
      callbacks.forEach((callback) => callback());
    },
  };
}

describe("getBubbleProgress", () => {
  it.each([
    [0, 0],
    [800, 0],
    [875, 0.25],
    [950, 0.5],
    [1025, 0.75],
    [1100, 1],
    [9000, 1],
  ])("is at %i ms at %f", (elapsed, expected) => {
    expect(getBubbleProgress(elapsed)).toBe(expected);
  });
});

describe("BubbleAnimation", () => {
  it("stops after the last stage", () => {
    const stage = createStage();
    stage.animation.start();
    stage.frameAt(400);
    stage.frameAt(875);
    expect(stage.pending()).toBe(1);

    stage.frameAt(1100);

    expect(stage.drawn.at(-1)).toBe(1);
    expect(stage.pending()).toBe(0);
  });

  it("shows the full bubble at once without motion", () => {
    const stage = createStage(true);
    stage.animation.start();

    expect(stage.drawn).toEqual([1]);
    expect(stage.requested()).toBe(0);
  });

  it("cancels the pending frame", () => {
    const stage = createStage();
    stage.animation.start();
    stage.animation.stop();

    expect(stage.pending()).toBe(0);
  });
});
