"use client";

import { useEffect, useRef } from "react";
import { PixelFall, STILL_TIME } from "@/components/pixel-art/pixel-fall";
import { CRYSTAL_FALL_CALM } from "@/components/pixel-art/crystals";

const CANVAS_HEIGHT = 120;

export default function StaticCrystals() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = CANVAS_HEIGHT;

    const crystals = new PixelFall(
      canvas.width,
      CANVAS_HEIGHT,
      CRYSTAL_FALL_CALM,
    );
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let animationId = 0;

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const time = performance.now() * 0.0008;
      crystals.draw(ctx, time);

      animationId = requestAnimationFrame(draw);
    }

    if (prefersReducedMotion) {
      crystals.draw(ctx, STILL_TIME);
    } else {
      animationId = requestAnimationFrame(draw);
    }

    const handleResize = () => {
      if (window.innerWidth === canvas.width) return;
      canvas.width = window.innerWidth;
      crystals.resize(canvas.width, CANVAS_HEIGHT);
      if (prefersReducedMotion) {
        crystals.draw(ctx, STILL_TIME);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed bottom-0 left-0 w-full pointer-events-none z-0"
      style={{ height: `${CANVAS_HEIGHT}px` }}
    />
  );
}
