const START_DELAY = 800;
const POP_DURATION = 300;

export interface BubbleAnimationOptions {
  readonly draw: (progress: number) => void;
  readonly now: () => number;
  readonly requestFrame: (callback: () => void) => number;
  readonly cancelFrame: (id: number) => void;
  readonly reducedMotion: boolean;
}

export function getBubbleProgress(elapsed: number): number {
  return Math.min(1, Math.max(0, (elapsed - START_DELAY) / POP_DURATION));
}

export class BubbleAnimation {
  private readonly options: BubbleAnimationOptions;
  private startTime = 0;
  private frameId = 0;

  constructor(options: BubbleAnimationOptions) {
    this.options = options;
  }

  start(): void {
    this.startTime = this.options.now();
    this.tick();
  }

  stop(): void {
    this.options.cancelFrame(this.frameId);
  }

  private tick() {
    const progress = this.getProgress();
    this.options.draw(progress);
    if (progress < 1) {
      this.frameId = this.options.requestFrame(() => this.tick());
    }
  }

  private getProgress(): number {
    return this.options.reducedMotion
      ? 1
      : getBubbleProgress(this.options.now() - this.startTime);
  }
}
