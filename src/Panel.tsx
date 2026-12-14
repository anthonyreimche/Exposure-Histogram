// Exposure Histogram — a Safelight extension.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 or later;
// see LICENSE.

// The panel: the EV histogram, a table of each channel's share at white and
// at black with its headroom, and the source, layout and scale choices. It
// docks in Develop and opens as a floating window like any panel; every open
// copy shares one sampler.

import { CHANNELS, type Channel, type Measurement } from "./ev";
import { drawGraph, graphHeight, isLightColour, readPalette, type GraphLook } from "./draw";
import { retainSampler, useReading } from "./live";
import { setPref, usePrefs, type Layout, type Prefs } from "./prefs";
import { React, api } from "./rt";

const CHANNEL_NAME: Record<Channel, string> = { r: "Red", g: "Green", b: "Blue" };

const CLIP_HIGHLIGHT = "var(--histogram-clip-highlight, rgba(255,50,50,0.9))";
const CLIP_SHADOW = "var(--histogram-clip-shadow, rgba(100,140,255,1))";

/** A share at two decimals. One that rounds to 0 or to all of the pixels
 *  without being either says so, as its tint and clip bar already do. */
function percent(share: number): string {
  const text = (share * 100).toFixed(2);
  if (share > 0 && text === "0.00") return "<0.01 %";
  if (share < 1 && text === "100.00") return ">99.99 %";
  return `${text} %`;
}

/** The kit's smallest text size, in pixels, at normal text size. */
const TEXT_2XS_PX = 9;

// The layout and scale toggles share the row evenly while both fit on one line
// each; a longer one takes what it needs, and past that the row wraps, so an
// option never drops under its neighbour.
const TOGGLE = { flex: "1 1 0%", minWidth: "max-content" } as const;

/** The axis labels sit a pixel under the kit's smallest text, the 8 px the
 *  core Histogram's labels use, and grow with it under Larger text. */
function useGraphLook(): GraphLook {
  const resolved = api.ui.useResolvedTokens();
  return React.useMemo(() => {
    const textPx = Number.parseFloat(resolved.text2xs);
    return {
      fontPx: (Number.isFinite(textPx) ? textPx : TEXT_2XS_PX) - 1,
      fontFamily: resolved.fontFamily || "system-ui, sans-serif",
      lightSurface: isLightColour(resolved.surface0),
    };
  }, [resolved]);
}

function useWidth(ref: React.RefObject<HTMLElement | null>): number {
  const [width, setWidth] = React.useState(256);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      if (w > 0) setWidth(w);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

function Graph({ measurement, prefs }: { measurement: Measurement | null; prefs: Prefs }) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const width = useWidth(wrapRef);
  const look = useGraphLook();
  const t = api.i18n.useT();
  const height = graphHeight(prefs.layout, look.fontPx);
  const themeId = api.stores.useThemeStore((s) => s.activeId);
  const highContrast = api.stores.useSettings((s) => s.highContrast);
  // The palette lives in CSS properties that a theme switch or High contrast
  // rewrites without a new measurement, so those changes must redraw too.
  const palette = React.useMemo(() => readPalette(), [themeId, highContrast]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawGraph(ctx, width, measurement, prefs.layout, prefs.scale, palette, look);
  }, [measurement, prefs.layout, prefs.scale, width, height, palette, look]);

  return (
    <div ref={wrapRef} style={{ width: "100%" }}>
      <canvas
        ref={canvasRef}
        aria-label={t("Exposure histogram")}
        style={{ display: "block", width, height, borderRadius: 4, background: api.ui.tokens.surface0 }}
      />
    </div>
  );
}

function StatsTable({ measurement }: { measurement: Measurement }) {
  const { tokens } = api.ui;
  const t = api.i18n.useT();
  const cell: React.CSSProperties = { padding: "1px 0", textAlign: "right", fontVariantNumeric: "tabular-nums" };
  const head: React.CSSProperties = { ...cell, fontWeight: 500, color: tokens.textMuted };
  const tint = (share: number, colour: string) => (share > 0 ? colour : tokens.textSecondary);
  return (
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: tokens.textXs, color: tokens.textSecondary }}>
      <thead>
        <tr>
          <th style={head} />
          <th style={head} title={t("Share of the channel's pixels at white")}>
            {t("Over")}
          </th>
          <th style={head} title={t("Share of the channel's pixels at black")}>
            {t("Under")}
          </th>
          <th style={head} title={t("Stops from the channel's brightest pixels up to white")}>
            {t("Headroom")}
          </th>
        </tr>
      </thead>
      <tbody>
        {CHANNELS.map((ch) => {
          const s = measurement[ch];
          return (
            <tr key={ch}>
              <th scope="row" style={{ ...head, textAlign: "left" }}>
                {t(CHANNEL_NAME[ch])}
              </th>
              <td style={{ ...cell, color: tint(s.over, CLIP_HIGHLIGHT) }}>{percent(s.over)}</td>
              <td style={{ ...cell, color: tint(s.under, CLIP_SHADOW) }}>{percent(s.under)}</td>
              <td style={cell}>{`${s.headroom.toFixed(1)} EV`}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function ExposureHistogramPanel() {
  const { SegmentedControl, Stack, Row, Text } = api.ui;
  const photoId = api.stores.useDevelopStore((s) => s.photoId);
  const prefs = usePrefs();
  const reading = useReading();
  const t = api.i18n.useT();
  React.useEffect(() => retainSampler(), []);

  const measurement = photoId !== null && reading.kind === "measured" ? reading.measurement : null;
  let status: string | null = null;
  if (photoId === null) status = t("No photo open");
  else if (reading.kind === "waiting") status = t("Measuring…");
  else if (reading.kind === "none") status = t("No measurement: this graphics card can't read this frame back in floats.");

  return (
    <Stack gap={6} style={{ padding: "8px 12px" }}>
      <Graph measurement={measurement} prefs={prefs} />
      {status !== null ? (
        <Text size="xs" tone="muted" selectable>
          {status}
        </Text>
      ) : (
        measurement && <StatsTable measurement={measurement} />
      )}
      <SegmentedControl
        size="sm"
        value={prefs.source}
        onChange={(v) => setPref("source", v === "asShot" ? "asShot" : "edited")}
        options={[
          { value: "edited", label: t("Edited"), title: t("The photo as the view shows it") },
          { value: "asShot", label: t("As shot"), title: t("The camera's exposure and white balance, before any edit") },
        ]}
      />
      <Row gap={6} align="stretch" wrap>
        <div style={TOGGLE}>
          <SegmentedControl
            size="sm"
            value={prefs.layout}
            onChange={(v) => setPref("layout", v as Layout)}
            options={[
              { value: "stacked", label: t("Stacked") },
              { value: "overlay", label: t("Overlay") },
            ]}
          />
        </div>
        <div style={TOGGLE}>
          <SegmentedControl
            size="sm"
            value={prefs.scale}
            onChange={(v) => setPref("scale", v === "log" ? "log" : "linear")}
            options={[
              { value: "linear", label: t("Linear"), title: t("Bar heights by pixel count") },
              { value: "log", label: t("Log"), title: t("Bar heights by the log of the pixel count, so sparse tones show") },
            ]}
          />
        </div>
      </Row>
    </Stack>
  );
}
