// Exposure Histogram in the interface's language (Safelight 3.2.11, #326). Its
// text is keyed by the English: the panel reads it through api.i18n, and what
// it registers (the panel's title, the manifest's name) Safelight translates
// under the same keys. Every locale file translates every key the extension
// shows. The EV unit and the percentages read the same in every language.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { activate } from "../src/index";
import { ExposureHistogramPanel } from "../src/Panel";
import { React } from "../src/rt";
import manifest from "../safelight.json";
import { fakeApi, flatFrame, type Rig } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> =>
  JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

async function flush(): Promise<void> {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
  });
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Every key the panel shows: with no photo, measuring, unable to measure, and measured. */
async function shownKeys(): Promise<Set<string>> {
  const keys = new Set<string>([manifest.name]);
  const states: ((rig: Rig) => void)[] = [
    (rig) => rig.develop.setState({ photoId: null }),
    () => {},
    (rig) => rig.setFrame(flatFrame([1, 0, 0.18])),
  ];
  for (const prepare of states) {
    const rig = fakeApi();
    activate(rig.api);
    for (const p of rig.panels) keys.add(p.title);
    prepare(rig);
    render(<ExposureHistogramPanel />);
    for (const k of rig.asked) keys.add(k);
    await flush();
    for (const k of rig.asked) keys.add(k);
    cleanup();
  }
  return keys;
}

describe("Exposure Histogram in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", async () => {
    const keys = [...(await shownKeys())].sort();
    expect(keys).toContain("Measuring…");
    expect(keys).toContain("No measurement: this graphics card can't read this frame back in floats.");
    expect(keys).toContain("Headroom");
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels the table and its choices in the language in use", async () => {
    const fr = locale("fr");
    const rig = fakeApi({}, { language: "fr", messages: fr });
    activate(rig.api);
    rig.setFrame(flatFrame([0.18, 0.18, 0.18]));
    render(<ExposureHistogramPanel />);
    await flush();
    expect(screen.getAllByRole("columnheader").map((c) => c.textContent)).toEqual(["", fr.Over, fr.Under, fr.Headroom]);
    expect(screen.getByRole("rowheader", { name: fr.Red })).toBeTruthy();
    expect(screen.getByRole("button", { name: fr["As shot"] })).toBeTruthy();
    expect(screen.getByLabelText(fr["Exposure histogram"]).tagName).toBe("CANVAS");
  });
});
