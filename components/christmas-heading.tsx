"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { getThemeForDate } from "@/app/components/theme";
import { BubbleAnimation } from "@/components/pixel-art/bubble-animation";
import { drawName, getNameLayout } from "@/components/pixel-art/pixel-name";
import {
  BUBBLE_HEIGHT,
  BUBBLE_WIDTH,
  drawBubble,
  getBubbleLeft,
  getRoomForBubble,
} from "@/components/pixel-art/speech-bubble";

const PAGE_PADDING = 16;
const BUBBLE_GAP = 3;

export default function ChristmasHeading({
  children,
}: {
  children: ReactNode;
}) {
  const nameRef = useRef<HTMLCanvasElement>(null);
  const bubbleRef = useRef<HTMLCanvasElement>(null);
  const [isChristmas, setIsChristmas] = useState(false);

  useEffect(() => {
    setIsChristmas(getThemeForDate(new Date()) === "christmas");
  }, []);

  useEffect(() => {
    const name = nameRef.current;
    const bubble = bubbleRef.current;
    const heading = name?.parentElement;
    const nameCtx = name?.getContext("2d");
    const bubbleCtx = bubble?.getContext("2d");
    if (!name || !bubble || !heading || !nameCtx || !bubbleCtx) return;

    const layout = () => {
      const nameLayout = getNameLayout(window.innerWidth - 2 * PAGE_PADDING);
      const gap = BUBBLE_GAP * nameLayout.pixelSize;

      name.width = nameLayout.width;
      name.height = nameLayout.height;
      drawName(nameCtx, nameLayout);

      name.style.marginTop = "0px";
      const nameTop = heading.offsetTop + name.offsetTop;
      name.style.marginTop = `${getRoomForBubble(nameTop, gap)}px`;

      const nameLeft = heading.offsetLeft + name.offsetLeft;
      const bubbleLeft = getBubbleLeft(
        nameLeft + nameLayout.firstWordCenter,
        window.innerWidth,
      );
      bubble.style.left = `${bubbleLeft - heading.offsetLeft}px`;
      bubble.style.top = `${name.offsetTop - gap - BUBBLE_HEIGHT}px`;
    };

    const animation = new BubbleAnimation({
      draw: (progress) => drawBubble(bubbleCtx, progress),
      now: () => performance.now(),
      requestFrame: (callback) => requestAnimationFrame(callback),
      cancelFrame: (id) => cancelAnimationFrame(id),
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)")
        .matches,
    });

    layout();
    animation.start();

    window.addEventListener("resize", layout);
    return () => {
      animation.stop();
      window.removeEventListener("resize", layout);
    };
  }, [isChristmas]);

  if (!isChristmas) return children;

  return (
    <>
      <span className="sr-only">{children}</span>
      <canvas
        ref={nameRef}
        aria-hidden="true"
        className="mx-auto mb-3 block"
        style={{ imageRendering: "pixelated" }}
      />
      <canvas
        ref={bubbleRef}
        width={BUBBLE_WIDTH}
        height={BUBBLE_HEIGHT}
        aria-hidden="true"
        className="absolute pointer-events-none"
        style={{ imageRendering: "pixelated" }}
      />
    </>
  );
}
