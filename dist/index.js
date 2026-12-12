//#region src/ev.ts
var e = .18, t = Math.log2(1 / e), n = t - -10, r = n / 256;
function i(e) {
	return e <= .04045 ? e / 12.92 : ((e + .055) / 1.055) ** 2.4;
}
var a = i(254.5 / 255), o = i(.5 / 255), s = .001, c = [
	"r",
	"g",
	"b"
];
function l(t) {
	return Math.log2(t / e);
}
function u(e) {
	if (!(e > 0)) return 0;
	let t = Math.floor((l(e) - -10) / n * 256);
	return Math.min(255, Math.max(0, t));
}
function d() {
	let e = [];
	for (let r = -10; r < t; r++) e.push({
		ev: r,
		at: (r - -10) / n
	});
	return e;
}
function f(e, t) {
	let i = t * s, a = 0;
	for (let t = 255; t >= 0; t--) if (a += e[t], a > i) return (255 - t) * r;
	return n;
}
function p(e) {
	let t = Math.floor(e.length / 4);
	if (t === 0) return null;
	let n = c.map(() => /* @__PURE__ */ new Uint32Array(256)), r = [
		0,
		0,
		0
	], i = [
		0,
		0,
		0
	];
	for (let s = 0; s < t * 4; s += 4) for (let t = 0; t < 3; t++) {
		let c = e[s + t];
		n[t][u(c)]++, c >= a ? r[t]++ : c >= o || i[t]++;
	}
	let s = (e) => ({
		bins: n[e],
		over: r[e] / t,
		under: i[e] / t,
		headroom: f(n[e], t)
	});
	return {
		r: s(0),
		g: s(1),
		b: s(2),
		pixels: t
	};
}
//#endregion
//#region src/heights.ts
function m(e) {
	let t = 1;
	for (let n = 1; n < e.length - 1; n++) e[n] > t && (t = e[n]);
	return t;
}
function h(e, t, n) {
	let r = new Float32Array(e.length), i = Math.log1p(t);
	for (let a = 0; a < e.length; a++) {
		let o = n === "log" ? Math.log1p(e[a]) / i : e[a] / t;
		r[a] = Math.min(1, o);
	}
	return r;
}
//#endregion
//#region src/draw.ts
var g = 32, _ = 84, v = 3, y = 2;
function ee(e) {
	return Math.max(12, Math.ceil(e) + 4);
}
function b(e) {
	return e === "stacked" ? 102 : _;
}
function x(e, t) {
	return b(e) + ee(t);
}
function te(e) {
	let t = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(e);
	if (!t) return !1;
	let n = (e) => {
		let t = Number(e) / 255;
		return t <= .04045 ? t / 12.92 : ((t + .055) / 1.055) ** 2.4;
	};
	return .2126 * n(t[1]) + .7152 * n(t[2]) + .0722 * n(t[3]) > .18;
}
var S = {
	r: "231,76,60",
	g: "46,204,113",
	b: "74,163,255"
}, ne = {
	grid: "rgba(255,255,255,0.06)",
	label: "rgba(224,224,224,0.85)",
	clipShadow: "rgba(50,77,255,0.9)",
	clipHighlight: "rgba(255,50,50,0.9)"
}, C = {
	grid: "--histogram-grid",
	label: "--histogram-label",
	clipShadow: "--histogram-clip-shadow",
	clipHighlight: "--histogram-clip-highlight"
};
function w() {
	let e = getComputedStyle(document.documentElement), t = { ...ne };
	for (let n of Object.keys(C)) {
		let r = e.getPropertyValue(C[n]).trim();
		r && (t[n] = r);
	}
	return t;
}
function T(e, t, n, r, i) {
	e.fillStyle = i, e.beginPath(), e.moveTo(0, n.y + n.h);
	for (let i = 0; i < r.length; i++) e.lineTo(i / (r.length - 1) * t, n.y + n.h - r[i] * (n.h - 1));
	e.lineTo(t, n.y + n.h), e.closePath(), e.fill();
}
function E(e, t, n, r) {
	for (let { ev: i, at: a } of d()) {
		if (i === -10) continue;
		let o = Math.round(a * t) + .5;
		e.strokeStyle = i === 0 ? r.label : r.grid, e.globalAlpha = i === 0 ? .3 : 1, e.beginPath(), e.moveTo(o, 0), e.lineTo(o, n), e.stroke();
	}
	e.globalAlpha = 1;
}
function D(e, t) {
	let n = [];
	for (let { ev: r, at: i } of d()) r % 2 == 0 && (n.push({
		text: r > 0 ? `+${r}` : `${r}`,
		x: i * e,
		align: r === -10 ? "left" : "center"
	}), r === 0 && n.push({
		text: "EV",
		x: i * e + t("0") / 2 + t(" "),
		align: "left"
	}));
	return n;
}
function O(e, t, n, r, i) {
	e.fillStyle = r.label, e.font = `${i.fontPx}px ${i.fontFamily}`, e.textBaseline = "top";
	for (let { text: r, x: i, align: a } of D(t, (t) => e.measureText(t).width)) e.textAlign = a, e.fillText(r, i, n + y);
}
function k(e, t, n, r, i, a) {
	r && (e.fillStyle = a.clipShadow, e.fillRect(0, n.y, v, n.h)), i && (e.fillStyle = a.clipHighlight, e.fillRect(t - v, n.y, v, n.h));
}
function A(e, t, n, r, i, a, o) {
	let s = b(r);
	if (e.clearRect(0, 0, t, x(r, o.fontPx)), e.lineWidth = 1, E(e, t, s, a), O(e, t, s, a, o), !n) return;
	if (r === "stacked") {
		c.forEach((r, o) => {
			let s = {
				y: o * 35,
				h: g
			}, c = n[r];
			T(e, t, s, h(c.bins, m(c.bins), i), `rgba(${S[r]},0.85)`), k(e, t, s, c.under > 0, c.over > 0, a);
		});
		return;
	}
	let l = {
		y: 0,
		h: s
	}, u = Math.max(...c.map((e) => m(n[e].bins)));
	e.globalCompositeOperation = o.lightSurface ? "multiply" : "lighter";
	for (let r of c) T(e, t, l, h(n[r].bins, u, i), `rgba(${S[r]},0.7)`);
	e.globalCompositeOperation = "source-over";
	let d = (e) => c.some((t) => n[t][e] > 0);
	k(e, t, l, d("under"), d("over"), a);
}
//#endregion
//#region src/rt.ts
var j, M;
function re(e) {
	M = e, j = e.react;
}
//#endregion
//#region src/prefs.ts
var N = {
	source: "edited",
	layout: "stacked",
	scale: "linear"
}, P = {
	source: ["edited", "asShot"],
	layout: ["stacked", "overlay"],
	scale: ["linear", "log"]
};
function F(e, t) {
	let n = t(e, N[e]);
	return P[e].includes(n) ? n : N[e];
}
function I(e) {
	return {
		source: F("source", e),
		layout: F("layout", e),
		scale: F("scale", e)
	};
}
function L() {
	return I(M.settings.get);
}
function R(e, t) {
	M.settings.set(e, t);
}
function z() {
	for (let e of Object.keys(N)) M.settings.set(e, N[e]);
}
function B() {
	let [e, t] = j.useState(L);
	return j.useEffect(() => M.settings.onChange(() => t(L())), []), e;
}
function V(e) {
	let { develop: t, capture: n, paramsFor: r, publish: i, invalidate: a } = e, o = e.throttleMs ?? 150, s = !1, c = !1, l = !1, u = null, d = -Infinity, f = 0, m = !0;
	function h() {
		u = null;
		let e = t.getState();
		if (s || e.photoId === null) return;
		c = !0, d = Date.now();
		let a = f, o = () => !s && a === f, h = m, _ = () => {
			o() && h && i(null);
		};
		n(r(e)).then((e) => {
			e ? o() && i(p(e.data)) : _();
		}, _).finally(() => {
			c = !1, l && !s && (l = !1, g());
		});
	}
	function g() {
		s || (c ? l = !0 : u === null && (u = setTimeout(h, Math.max(0, o - (Date.now() - d)))));
	}
	function _() {
		u !== null && clearTimeout(u), u = null;
	}
	let v = t.subscribe((e, t) => {
		e.photoId === t.photoId ? e.histogram !== t.histogram && (m = !0) : (f++, m = !1, e.photoId !== null && a()), e.photoId === null ? (l = !1, _(), i(null)) : (e.histogram !== t.histogram || e.photoId !== t.photoId) && g();
	});
	return g(), {
		stop() {
			s = !0, v(), _();
		},
		refresh() {
			f++, g();
		}
	};
}
//#endregion
//#region src/source.ts
function H(e, t, n) {
	return n({
		temperature: t,
		tint: 0,
		crop: e.crop,
		straighten: e.straighten,
		transform: e.transform,
		uprightMode: e.uprightMode,
		guidedLines: e.guidedLines,
		processVersion: e.processVersion
	});
}
function U(e, t, n) {
	return e === "asShot" ? H(t.params, t.asShotTemperature, n) : t.previewParams ?? t.params;
}
//#endregion
//#region src/live.ts
var W = { kind: "waiting" }, G = { kind: "none" }, K = 512, q = {
	encoding: "linear",
	primaries: "rec709"
}, J = W, Y = /* @__PURE__ */ new Set();
function X(e) {
	J = e;
	for (let e of Y) e();
}
function ie() {
	return j.useSyncExternalStore((e) => (Y.add(e), () => void Y.delete(e)), () => J);
}
function ae() {
	let e = L().source, t = V({
		develop: M.stores.useDevelopStore,
		capture: (e) => M.develop.captureFloatFrame(e, {
			point: "output",
			space: q,
			maxEdge: K
		}),
		paramsFor: (t) => U(e, t, M.develop.normalizeParams),
		publish: (e) => X(e ? {
			kind: "measured",
			measurement: e
		} : G),
		invalidate: () => X(W)
	}), n = M.settings.onChange((n) => {
		n === "source" && (e = L().source, t.refresh());
	});
	return () => {
		n(), t.stop(), X(W);
	};
}
function oe(e) {
	let t = 0, n = null;
	return () => {
		t++ === 0 && (n = e());
		let r = !1;
		return () => {
			r || (r = !0, --t === 0 && (n?.(), n = null));
		};
	};
}
var se = oe(ae), ce = {
	r: "Red",
	g: "Green",
	b: "Blue"
}, le = "var(--histogram-clip-highlight, rgba(255,50,50,0.9))", ue = "var(--histogram-clip-shadow, rgba(100,140,255,1))";
function Z(e) {
	let t = (e * 100).toFixed(2);
	return e > 0 && t === "0.00" ? "<0.01 %" : e < 1 && t === "100.00" ? ">99.99 %" : `${t} %`;
}
var de = 9;
function fe() {
	let e = M.ui.useResolvedTokens();
	return j.useMemo(() => {
		let t = Number.parseFloat(e.text2xs);
		return {
			fontPx: (Number.isFinite(t) ? t : de) - 1,
			fontFamily: e.fontFamily || "system-ui, sans-serif",
			lightSurface: te(e.surface0)
		};
	}, [e]);
}
function pe(e) {
	let [t, n] = j.useState(256);
	return j.useEffect(() => {
		let t = e.current;
		if (!t || typeof ResizeObserver > "u") return;
		let r = new ResizeObserver((e) => {
			let t = Math.round(e[0].contentRect.width);
			t > 0 && n(t);
		});
		return r.observe(t), () => r.disconnect();
	}, [e]), t;
}
function me({ measurement: e, prefs: t }) {
	let n = j.useRef(null), r = j.useRef(null), i = pe(n), a = fe(), o = M.i18n.useT(), s = x(t.layout, a.fontPx), c = M.stores.useThemeStore((e) => e.activeId), l = M.stores.useSettings((e) => e.highContrast), u = j.useMemo(() => w(), [c, l]);
	return j.useEffect(() => {
		let n = r.current;
		if (!n) return;
		let o = window.devicePixelRatio || 1;
		n.width = Math.round(i * o), n.height = Math.round(s * o);
		let c = n.getContext("2d");
		c && (c.setTransform(o, 0, 0, o, 0, 0), A(c, i, e, t.layout, t.scale, u, a));
	}, [
		e,
		t.layout,
		t.scale,
		i,
		s,
		u,
		a
	]), /* @__PURE__ */ j.createElement("div", {
		ref: n,
		style: { width: "100%" }
	}, /* @__PURE__ */ j.createElement("canvas", {
		ref: r,
		"aria-label": o("Exposure histogram"),
		style: {
			display: "block",
			width: i,
			height: s,
			borderRadius: 4,
			background: M.ui.tokens.surface0
		}
	}));
}
function Q({ measurement: e }) {
	let { tokens: t } = M.ui, n = M.i18n.useT(), r = {
		padding: "1px 0",
		textAlign: "right",
		fontVariantNumeric: "tabular-nums"
	}, i = {
		...r,
		fontWeight: 500,
		color: t.textMuted
	}, a = (e, n) => e > 0 ? n : t.textSecondary;
	return /* @__PURE__ */ j.createElement("table", { style: {
		width: "100%",
		borderCollapse: "collapse",
		fontSize: t.textXs,
		color: t.textSecondary
	} }, /* @__PURE__ */ j.createElement("thead", null, /* @__PURE__ */ j.createElement("tr", null, /* @__PURE__ */ j.createElement("th", { style: i }), /* @__PURE__ */ j.createElement("th", {
		style: i,
		title: n("Share of the channel's pixels at white")
	}, n("Over")), /* @__PURE__ */ j.createElement("th", {
		style: i,
		title: n("Share of the channel's pixels at black")
	}, n("Under")), /* @__PURE__ */ j.createElement("th", {
		style: i,
		title: n("Stops from the channel's brightest pixels up to white")
	}, n("Headroom")))), /* @__PURE__ */ j.createElement("tbody", null, c.map((t) => {
		let o = e[t];
		return /* @__PURE__ */ j.createElement("tr", { key: t }, /* @__PURE__ */ j.createElement("th", {
			scope: "row",
			style: {
				...i,
				textAlign: "left"
			}
		}, n(ce[t])), /* @__PURE__ */ j.createElement("td", { style: {
			...r,
			color: a(o.over, le)
		} }, Z(o.over)), /* @__PURE__ */ j.createElement("td", { style: {
			...r,
			color: a(o.under, ue)
		} }, Z(o.under)), /* @__PURE__ */ j.createElement("td", { style: r }, `${o.headroom.toFixed(1)} EV`));
	})));
}
function he() {
	let { SegmentedControl: e, Stack: t, Row: n, Text: r } = M.ui, i = M.stores.useDevelopStore((e) => e.photoId), a = B(), o = ie(), s = M.i18n.useT();
	j.useEffect(() => se(), []);
	let c = i !== null && o.kind === "measured" ? o.measurement : null, l = null;
	return i === null ? l = s("No photo open") : o.kind === "waiting" ? l = s("Measuring…") : o.kind === "none" && (l = s("No measurement: this graphics card can't read this frame back in floats.")), /* @__PURE__ */ j.createElement(t, {
		gap: 6,
		style: { padding: "8px 12px" }
	}, /* @__PURE__ */ j.createElement(me, {
		measurement: c,
		prefs: a
	}), l === null ? c && /* @__PURE__ */ j.createElement(Q, { measurement: c }) : /* @__PURE__ */ j.createElement(r, {
		size: "xs",
		tone: "muted",
		selectable: !0
	}, l), /* @__PURE__ */ j.createElement(e, {
		size: "sm",
		value: a.source,
		onChange: (e) => R("source", e === "asShot" ? "asShot" : "edited"),
		options: [{
			value: "edited",
			label: s("Edited"),
			title: s("The photo as the view shows it")
		}, {
			value: "asShot",
			label: s("As shot"),
			title: s("The camera's exposure and white balance, before any edit")
		}]
	}), /* @__PURE__ */ j.createElement(n, {
		gap: 6,
		align: "stretch"
	}, /* @__PURE__ */ j.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ j.createElement(e, {
		size: "sm",
		value: a.layout,
		onChange: (e) => R("layout", e),
		options: [{
			value: "stacked",
			label: s("Stacked")
		}, {
			value: "overlay",
			label: s("Overlay")
		}]
	})), /* @__PURE__ */ j.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ j.createElement(e, {
		size: "sm",
		value: a.scale,
		onChange: (e) => R("scale", e === "log" ? "log" : "linear"),
		options: [{
			value: "linear",
			label: s("Linear"),
			title: s("Bar heights by pixel count")
		}, {
			value: "log",
			label: s("Log"),
			title: s("Bar heights by the log of the pixel count, so sparse tones show")
		}]
	}))));
}
//#endregion
//#region src/index.tsx
var $ = "exposure-histogram.panel", ge = 1.2;
function _e(e) {
	re(e), e.registerPanel({
		id: $,
		title: "Exposure Histogram",
		component: he,
		defaultDock: {
			module: "develop",
			direction: "right",
			order: ge,
			width: 280
		},
		modules: ["develop"],
		onReset: z
	});
}
//#endregion
export { $ as PANEL_ID, _e as activate };

//# sourceMappingURL=index.js.map