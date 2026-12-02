// The graph's drawing: the EV axis labels, their size, and how the overlaid
// channels blend with the panel's background.

import { describe, expect, it } from "vitest";
import { drawGraph, graphHeight, isLightColour, type GraphLook, type Palette } from "../src/draw";
import { measure } from "../src/ev";
import type { Layout } from "../src/prefs";

const PALETTE: Palette = { grid: "g", label: "l", clipShadow: "s", clipHighlight: "h" };
const DARK: GraphLook = { fontPx: 8, fontFamily: "system-ui", lightSurface: false };

interface Text {
  text: string;
  left: number;
  right: number;
  top: number;
  font: string;
}

/** A 2D context that keeps the text it is asked to draw, sized as a font
 *  whose glyphs are each 0.6 of its size wide, and the blend of each fill. */
function recorder() {
  const texts: Text[] = [];
  const fills: string[] = [];
  const state = { font: "", textAlign: "start", globalCompositeOperation: "source-over" };
  const px = () => Number(/(\d+(?:\.\d+)?)px/.exec(state.font)?.[1] ?? 10);
  const ctx = {
    ...Object.fromEntries(
      ["clearRect", "beginPath", "moveTo", "lineTo", "stroke", "closePath", "fillRect"].map((k) => [k, () => {}]),
    ),
    fill: () => void fills.push(state.globalCompositeOperation),
    measureText: (text: string) => ({ width: text.length * px() * 0.6 }),
    fillText(text: string, x: number, y: number) {
      const width = text.length * px() * 0.6;
      const left = state.textAlign === "center" ? x - width / 2 : state.textAlign === "right" ? x - width : x;
      texts.push({ text, left, right: left + width, top: y, font: state.font });
    },
  };
  const proxy = new Proxy(ctx, {
    set(target, key, value) {
      if (key in state) Reflect.set(state, key, value);
      return Reflect.set(target, key, value);
    },
    get(target, key) {
      if (key in state) return Reflect.get(state, key);
      return Reflect.get(target, key);
    },
  });
  return { ctx: proxy as unknown as CanvasRenderingContext2D, texts, fills };
}

function frame(): Float32Array {
  return new Float32Array([0.18, 0.05, 0.6, 1, 0.02, 0.4, 0.1, 1]);
}

describe("drawGraph's EV axis", () => {
  const cases = [200, 245, 280, 295, 400].flatMap((w) =>
    (["stacked", "overlay"] as Layout[]).flatMap((layout) => [8, 10].map((fontPx) => ({ w, layout, fontPx }))),
  );

  it.each(cases)("labels every other stop and the unit without overlap at $w px, $layout, $fontPx px", ({ w, layout, fontPx }) => {
    const r = recorder();
    drawGraph(r.ctx, w, null, layout, "linear", PALETTE, { ...DARK, fontPx });
    const texts = r.texts.map((t) => t.text);
    expect(texts).toEqual(expect.arrayContaining(["-10", "-8", "-6", "-4", "-2", "0", "+2", "EV"]));
    const sorted = [...r.texts].sort((a, b) => a.left - b.left);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i].left - sorted[i - 1].right).toBeGreaterThanOrEqual(2);
    expect(sorted[0].left).toBeGreaterThanOrEqual(0);
    expect(sorted.at(-1)!.right).toBeLessThanOrEqual(w);
  });

  it("sets the labels in the size and family it is given, inside the canvas's height", () => {
    const r = recorder();
    drawGraph(r.ctx, 280, null, "stacked", "linear", PALETTE, { fontPx: 10, fontFamily: "Inter", lightSurface: false });
    for (const t of r.texts) {
      expect(t.font).toBe("10px Inter");
      expect(t.top + 10).toBeLessThanOrEqual(graphHeight("stacked", 10));
    }
  });

  it("makes room for larger axis text", () => {
    expect(graphHeight("overlay", 10)).toBeGreaterThan(graphHeight("overlay", 8));
    expect(graphHeight("stacked", 8)).toBe(3 * 32 + 2 * 3 + 12);
  });
});

describe("drawGraph's overlay", () => {
  it("adds the channels up on a dark background", () => {
    const r = recorder();
    drawGraph(r.ctx, 280, measure(frame()), "overlay", "linear", PALETTE, DARK);
    expect(r.fills).toEqual(["lighter", "lighter", "lighter"]);
  });

  it("multiplies them on a light background, where adding them fades to white", () => {
    const r = recorder();
    drawGraph(r.ctx, 280, measure(frame()), "overlay", "linear", PALETTE, { ...DARK, lightSurface: true });
    expect(r.fills).toEqual(["multiply", "multiply", "multiply"]);
  });
});

describe("isLightColour", () => {
  it.each([
    ["rgb(244, 244, 244)", true],
    ["rgba(235, 235, 235, 0.6)", true],
    ["rgb(30, 30, 30)", false],
    ["rgb(0, 0, 0)", false],
    ["", false],
  ])("%s → %s", (colour, light) => {
    expect(isLightColour(colour)).toBe(light);
  });
});
