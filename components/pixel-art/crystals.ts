import type { FallParams } from "./pixel-fall";

export const CRYSTAL_SPRITE: readonly string[] = ["X.X", ".X.", "X.X"];

export const CRYSTAL_PALETTE: readonly string[] = [
  "rgba(255, 255, 255, 0.6)",
  "rgba(200, 230, 255, 0.6)",
];

export const CRYSTAL_FALL: FallParams = {
  sprite: CRYSTAL_SPRITE,
  palette: CRYSTAL_PALETTE,
  density: 1 / 60000,
  speed: 60,
  driftAmplitude: 12,
  driftFrequency: 1,
};

export const CRYSTAL_FALL_CALM: FallParams = {
  ...CRYSTAL_FALL,
  speed: CRYSTAL_FALL.speed * 0.5,
  density: 1 / 22500,
};
