import { describe, it, expect, vi, afterEach } from "vitest";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const HEADING_PATH = "@/components/christmas-heading";

async function renderHeading(): Promise<string> {
  const { default: Hero } = await import("@/app/components/hero-animation");
  const markup = renderToStaticMarkup(createElement(Hero));
  return /<h1[^>]*>(.*?)<\/h1>/.exec(markup)?.[1] ?? "";
}

afterEach(() => {
  vi.doUnmock(HEADING_PATH);
  vi.resetModules();
});

describe("ChristmasHeading", () => {
  it("renders only the plain name on the server", async () => {
    const { default: ChristmasHeading } = await import(HEADING_PATH);

    expect(
      renderToStaticMarkup(createElement(ChristmasHeading, null, "A NAME")),
    ).toBe("A NAME");
  });
});

describe("hero heading", () => {
  it("wraps the name", async () => {
    vi.doMock(HEADING_PATH, () => ({
      default: ({ children }: { children: ReactNode }) =>
        createElement("i", null, children),
    }));

    expect(await renderHeading()).toBe("<i>JAN WIEGMANN</i>");
  });

  it("contains only the name on the server", async () => {
    expect(await renderHeading()).toBe("JAN WIEGMANN");
  });
});
