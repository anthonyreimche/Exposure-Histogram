// A stand-in Safelight API for unit tests, over real React and zustand. It has
// only what this extension uses: reading any other member throws, naming it,
// so a test shows what to add here when the extension starts using more.
//
// The develop store is a zustand store holding the fields the panel reads.
// captureFloatFrame records each call and answers with the frame the test
// set, and the settings store is a Map that tells its listeners of each write.
// The theme and Preferences stores are zustand stores with only the active
// theme id and the High contrast flag. useResolvedTokens answers with the
// rig's `resolved`, the dark default unless a test sets it. The UI kit's
// SegmentedControl is a row of buttons, one per option, pressed when it is the
// value; Stack and Row are flex divs, and Text is a span naming its size, tone
// and selectability in data attributes.

import * as React from "react";
import { create, type StoreApi, type UseBoundStore } from "zustand";
import type {
  ActiveIdState,
  AppSettings,
  DevelopParams,
  DevelopState,
  FloatFrame,
  LiveFloatCaptureOptions,
  PanelContribution,
  ResolvedTokens,
  RowProps,
  SafelightAPI,
  SegmentedControlProps,
  StackProps,
  TextProps,
  UITokens,
} from "../../src/safelight";

type DevelopSlice = Pick<DevelopState, "photoId" | "params" | "previewParams" | "histogram" | "asShotTemperature">;
type FakeDevelopStore = UseBoundStore<StoreApi<DevelopSlice>>;
type FakeThemeStore = UseBoundStore<StoreApi<ActiveIdState>>;
type FakeSettingsStore = UseBoundStore<StoreApi<Pick<AppSettings, "highContrast">>>;

/** The members of SafelightAPI this fake implements, typed against the real thing. */
type FakeMembers = Pick<SafelightAPI, "version" | "extensionId" | "react" | "registerPanel" | "i18n"> & {
  settings: SafelightAPI["settings"];
  ui: Pick<SafelightAPI["ui"], "SegmentedControl" | "Stack" | "Row" | "Text" | "tokens" | "useResolvedTokens">;
  develop: Pick<SafelightAPI["develop"], "captureFloatFrame" | "normalizeParams">;
  stores: { useDevelopStore: FakeDevelopStore; useThemeStore: FakeThemeStore; useSettings: FakeSettingsStore };
};

export interface CaptureCall {
  params: DevelopParams;
  options: LiveFloatCaptureOptions | undefined;
}

export interface Rig {
  api: SafelightAPI;
  panels: PanelContribution[];
  develop: FakeDevelopStore;
  theme: FakeThemeStore;
  appSettings: FakeSettingsStore;
  captures: CaptureCall[];
  /** What the next captures answer with; null as a core without float targets does. */
  setFrame(frame: FloatFrame | null): void;
  settings: Map<string, unknown>;
  /** What useResolvedTokens answers with; a test may change it before rendering. */
  resolved: ResolvedTokens;
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
}

/** Fills `{name}` placeholders the way core does; plural forms aren't needed here. */
const fill = (text: string, values?: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

export const PARAMS = { exposure: 0.7, temperature: 4800, tint: 5 } as DevelopParams;

const TOKENS = {
  textPrimary: "var(--color-text-primary)",
  textSecondary: "var(--color-text-secondary)",
  textMuted: "var(--color-text-muted)",
  surface0: "var(--color-surface-0)",
  borderSubtle: "var(--color-border-subtle)",
  fontMono: "var(--font-mono)",
  textXs: "var(--sl-text-xs)",
} as Partial<UITokens> as UITokens;

/** The dark default theme as the browser resolves it, at normal text size. */
const RESOLVED = {
  surface0: "rgb(30, 30, 30)",
  text2xs: "9px",
  fontFamily: "system-ui, sans-serif",
} as Partial<ResolvedTokens> as ResolvedTokens;

export function fakeApi(
  initial: Partial<DevelopSlice> = {},
  { language = "en", messages = {} as Record<string, string> } = {},
): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  const panels: PanelContribution[] = [];
  const captures: CaptureCall[] = [];
  const settings = new Map<string, unknown>();
  const settingListeners = new Set<(key: string, value: unknown) => void>();
  let frame: FloatFrame | null = null;
  const rig = { resolved: RESOLVED };

  const develop = create<DevelopSlice>()(() => ({
    photoId: "p1",
    params: PARAMS,
    previewParams: null,
    histogram: null,
    asShotTemperature: 5600,
    ...initial,
  }));
  const theme = create<ActiveIdState>()(() => ({ activeId: "safelight-neutral" }));
  const appSettings = create<Pick<AppSettings, "highContrast">>()(() => ({ highContrast: false }));

  function SegmentedControl({ value, onChange, options }: SegmentedControlProps) {
    return React.createElement(
      "div",
      { role: "group" },
      options.map((o) =>
        React.createElement(
          "button",
          { key: o.value, type: "button", "aria-pressed": o.value === value, onClick: () => onChange(o.value) },
          o.label,
        ),
      ),
    );
  }

  function Stack({ children, gap, style }: StackProps) {
    return React.createElement("div", { style: { display: "flex", flexDirection: "column", gap, ...style } }, children);
  }

  function Row({ children, gap, align = "center", justify, wrap, style }: RowProps) {
    const flexWrap = wrap ? "wrap" : undefined;
    return React.createElement(
      "div",
      { style: { display: "flex", alignItems: align, justifyContent: justify, flexWrap, gap, ...style } },
      children,
    );
  }

  function Text({ children, size = "sm", tone = "primary", selectable = false, role, title }: TextProps) {
    const attrs = { "data-size": size, "data-tone": tone, "data-selectable": String(selectable), role, title };
    return React.createElement("span", attrs, children);
  }

  const members: FakeMembers = {
    version: 1,
    extensionId: "exposure-histogram",
    react: React,
    registerPanel: (c) => void panels.push(c),
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
    settings: {
      get: <T,>(key: string, fallback: T): T => (settings.has(key) ? (settings.get(key) as T) : fallback),
      set: (key, value) => {
        settings.set(key, value);
        for (const l of settingListeners) l(key, value);
      },
      onChange: (cb) => {
        settingListeners.add(cb);
        return () => void settingListeners.delete(cb);
      },
    },
    ui: { SegmentedControl, Stack, Row, Text, tokens: TOKENS, useResolvedTokens: () => rig.resolved },
    develop: {
      captureFloatFrame: (params, options) => {
        captures.push({ params, options });
        return Promise.resolve(frame);
      },
      normalizeParams: (p) => ({ exposure: 0, temperature: 6500, tint: 0, ...p }) as DevelopParams,
    },
    stores: { useDevelopStore: develop, useThemeStore: theme, useSettings: appSettings },
  };

  return {
    // The fake implements a typed subset; the strict proxy turns any other
    // member's read into a test failure that names it.
    api: strict(members, "api") as unknown as SafelightAPI,
    panels,
    develop,
    theme,
    appSettings,
    captures,
    setFrame: (f) => void (frame = f),
    settings,
    asked,
    get resolved() {
      return rig.resolved;
    },
    set resolved(value) {
      rig.resolved = value;
    },
  };
}

/** A w×h linear frame, every pixel the same [r, g, b]. */
export function flatFrame(rgb: [number, number, number], w = 10, h = 10): FloatFrame {
  const data = new Float32Array(w * h * 4);
  for (let i = 0; i < data.length; i += 4) data.set([...rgb, 1], i);
  return { data, width: w, height: h, space: { encoding: "linear", primaries: "rec709" }, point: "output" };
}

/** Wraps a plain object so reading a member it lacks throws, naming the member. */
function strict<T extends object>(target: T, path: string): T {
  return new Proxy(target, {
    get(obj, key, receiver) {
      if (typeof key === "symbol" || key === "then" || key === "toJSON") return Reflect.get(obj, key, receiver);
      if (!(key in obj)) throw new Error(`The fake API has no ${path}.${key}. Add it to test/support/fake-api.ts.`);
      const value: unknown = Reflect.get(obj, key, receiver);
      const isPlainObject = typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
      return isPlainObject && key !== "react" ? strict(value, `${path}.${key}`) : value;
    },
  });
}
