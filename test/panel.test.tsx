// The panel: an EV histogram over a float capture of the open photo, with
// each channel's share at white and at black and its headroom in a table.

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drawGraph } from "../src/draw";
import { EV_WHITE } from "../src/ev";
import { activate } from "../src/index";
import { ExposureHistogramPanel } from "../src/Panel";
import { React } from "../src/rt";
import { PARAMS, fakeApi, flatFrame } from "./support/fake-api";

vi.mock("../src/draw", async (importOriginal) => {
  const real = await importOriginal<typeof import("../src/draw")>();
  return { ...real, drawGraph: vi.fn() };
});

/** The label colour of the palette the graph was last drawn with. */
function lastLabel(): string | undefined {
  return vi.mocked(drawGraph).mock.calls.at(-1)?.[5].label;
}

/** Lets the canvas hand out a context, so the graph draws. */
function drawableCanvas(): void {
  const ctx = { setTransform: () => {} } as CanvasRenderingContext2D;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx);
}

function setup(...args: Parameters<typeof fakeApi>) {
  const rig = fakeApi(...args);
  activate(rig.api);
  return rig;
}

/** Lets the sampler's first capture run and its result render. */
async function flush(): Promise<void> {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
  });
}

function row(channel: "Red" | "Green" | "Blue"): string[] {
  const header = screen.getByRole("rowheader", { name: channel });
  const cells = within(header.closest("tr")!).getAllByRole("cell");
  return cells.map((c) => c.textContent ?? "");
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.mocked(drawGraph).mockClear();
  document.documentElement.style.removeProperty("--histogram-label");
});

describe("ExposureHistogramPanel", () => {
  it("says so while no photo is open", async () => {
    const rig = setup({ photoId: null });
    render(<ExposureHistogramPanel />);
    await flush();
    expect(screen.getByText("No photo open")).toBeTruthy();
    expect(rig.captures).toEqual([]);
  });

  it("sets the status line in the kit's small muted text, selectable and growing with Larger text", async () => {
    setup({ photoId: null });
    render(<ExposureHistogramPanel />);
    await flush();
    const status = screen.getByText("No photo open");
    expect(status.dataset.size).toBe("xs");
    expect(status.dataset.tone).toBe("muted");
    expect(status.dataset.selectable).toBe("true");
  });

  it("sizes the table from the kit's small text token, so it grows with Larger text", async () => {
    const rig = setup();
    rig.setFrame(flatFrame([0.18, 0.18, 0.18]));
    render(<ExposureHistogramPanel />);
    await flush();
    expect(screen.getByRole("table").style.fontSize).toBe("var(--sl-text-xs)");
  });

  it("captures the edit as linear Rec.709 at the output, with no measurement overlays", async () => {
    const rig = setup();
    rig.setFrame(flatFrame([0.18, 0.18, 0.18]));
    render(<ExposureHistogramPanel />);
    await flush();
    expect(rig.captures).toHaveLength(1);
    expect(rig.captures[0].params).toBe(PARAMS);
    expect(rig.captures[0].options).toMatchObject({
      point: "output",
      space: { encoding: "linear", primaries: "rec709" },
    });
  });

  it("shows each channel's share at white, at black and its headroom", async () => {
    const rig = setup();
    rig.setFrame(flatFrame([1, 0, 0.18]));
    render(<ExposureHistogramPanel />);
    await flush();
    expect(screen.getAllByRole("columnheader").map((c) => c.textContent)).toEqual(["", "Over", "Under", "Headroom"]);
    expect(row("Red")).toEqual(["100.00 %", "0.00 %", "0.0 EV"]);
    expect(row("Green")).toEqual(["0.00 %", "100.00 %", "12.4 EV"]);
    expect(row("Blue")[0]).toBe("0.00 %");
    expect(row("Blue")[1]).toBe("0.00 %");
    expect(row("Blue")[2]).toBe(`${(EV_WHITE - 0.05).toFixed(1)} EV`);
  });

  it("marks a share too small to show at two decimals as under 0.01 %, never as a tinted 0.00 %", async () => {
    const rig = setup();
    const frame = flatFrame([0.18, 0.18, 0.18], 200, 200);
    frame.data.set([1, 0.18, 0.18, 1], 0);
    frame.data.set([0.18, 0.18, 0, 1], 4);
    rig.setFrame(frame);
    render(<ExposureHistogramPanel />);
    await flush();
    expect(row("Red")[0]).toBe("<0.01 %");
    expect(row("Blue")[1]).toBe("<0.01 %");
    expect(row("Green")[0]).toBe("0.00 %");
  });

  it("marks a share just short of all the pixels as over 99.99 %", async () => {
    const rig = setup();
    const frame = flatFrame([1, 1, 1], 200, 200);
    frame.data.set([0.18, 1, 1, 1], 0);
    rig.setFrame(frame);
    render(<ExposureHistogramPanel />);
    await flush();
    expect(row("Red")[0]).toBe(">99.99 %");
    expect(row("Green")[0]).toBe("100.00 %");
  });

  it("goes back to measuring as soon as another photo opens, not showing the last photo's reading", async () => {
    const rig = setup();
    rig.setFrame(flatFrame([0.18, 0.18, 0.18]));
    render(<ExposureHistogramPanel />);
    await flush();
    expect(screen.queryByRole("table")).toBeTruthy();
    act(() => rig.develop.setState({ photoId: "p2" }));
    expect(screen.getByText("Measuring…")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("draws the axis in the kit's text, a pixel under its smallest size, and blends for the background", async () => {
    drawableCanvas();
    const rig = setup();
    rig.resolved = { ...rig.resolved, surface0: "rgb(244, 244, 244)", text2xs: "11px", fontFamily: "Inter, sans-serif" };
    render(<ExposureHistogramPanel />);
    await flush();
    expect(vi.mocked(drawGraph).mock.calls.at(-1)?.[6]).toEqual({
      fontPx: 10,
      fontFamily: "Inter, sans-serif",
      lightSurface: true,
    });
  });

  it("keeps the axis at 8 px on the dark default at normal text size", async () => {
    drawableCanvas();
    setup();
    render(<ExposureHistogramPanel />);
    await flush();
    expect(vi.mocked(drawGraph).mock.calls.at(-1)?.[6]).toEqual({
      fontPx: 8,
      fontFamily: "system-ui, sans-serif",
      lightSurface: false,
    });
  });

  it("measures the photo as shot once that source is picked, and remembers the choice", async () => {
    const rig = setup();
    rig.setFrame(flatFrame([0.18, 0.18, 0.18]));
    render(<ExposureHistogramPanel />);
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "As shot" }));
    await flush();
    await act(async () => new Promise((r) => setTimeout(r, 200)));
    expect(rig.settings.get("source")).toBe("asShot");
    expect(rig.captures.at(-1)?.params).toMatchObject({ exposure: 0, temperature: 5600, tint: 0 });
    expect(screen.getByRole("button", { name: "As shot" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("explains a frame the graphics card can't hand over in floats", async () => {
    const rig = setup();
    rig.setFrame(null);
    render(<ExposureHistogramPanel />);
    await flush();
    expect(screen.getByText(/can't read this frame back in floats/)).toBeTruthy();
  });

  it("captures once for two open copies of the panel, and stops when both close", async () => {
    const rig = setup();
    rig.setFrame(flatFrame([0.18, 0.18, 0.18]));
    const a = render(<ExposureHistogramPanel />);
    const b = render(<ExposureHistogramPanel />);
    await flush();
    expect(rig.captures).toHaveLength(1);
    a.unmount();
    b.unmount();
    act(() => rig.develop.setState({ histogram: { r: new Uint32Array(1), g: new Uint32Array(1), b: new Uint32Array(1), luma: new Uint32Array(1) } }));
    await act(async () => new Promise((r) => setTimeout(r, 200)));
    expect(rig.captures).toHaveLength(1);
  });

  it("switches the layout and the count scale, and remembers both", async () => {
    const rig = setup();
    render(<ExposureHistogramPanel />);
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "Overlay" }));
    fireEvent.click(screen.getByRole("button", { name: "Log" }));
    expect(rig.settings.get("layout")).toBe("overlay");
    expect(rig.settings.get("scale")).toBe("log");
    expect(screen.getByRole("button", { name: "Overlay" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("keeps each toggle's options on one row, wrapping the pair before an option drops under its neighbour", async () => {
    setup();
    render(<ExposureHistogramPanel />);
    await flush();
    const holders = ["Overlay", "Log"].map((name) => screen.getByRole("button", { name }).closest("[role='group']")!.parentElement!);
    for (const holder of holders) {
      expect(holder.style.flex).toBe("1 1 0%");
      expect(holder.style.minWidth).toBe("max-content");
    }
    expect(holders[0].parentElement!.style.flexWrap).toBe("wrap");
  });

  it("redraws in the new theme's colours when the theme changes, without measuring again", async () => {
    drawableCanvas();
    const rig = setup();
    rig.setFrame(flatFrame([0.18, 0.18, 0.18]));
    render(<ExposureHistogramPanel />);
    await flush();
    const captured = rig.captures.length;
    document.documentElement.style.setProperty("--histogram-label", "rgb(1, 2, 3)");
    act(() => rig.theme.setState({ activeId: "light" }));
    expect(lastLabel()).toBe("rgb(1, 2, 3)");
    expect(rig.captures).toHaveLength(captured);
  });

  it("redraws in the High contrast colours when that setting changes", async () => {
    drawableCanvas();
    const rig = setup();
    render(<ExposureHistogramPanel />);
    await flush();
    document.documentElement.style.setProperty("--histogram-label", "rgb(4, 5, 6)");
    act(() => rig.appSettings.setState({ highContrast: true }));
    expect(lastLabel()).toBe("rgb(4, 5, 6)");
  });
});
