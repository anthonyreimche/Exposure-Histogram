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
function ee(e) {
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
function p(e) {
	let t = 1;
	for (let n = 1; n < e.length - 1; n++) e[n] > t && (t = e[n]);
	return t;
}
function m(e, t, n) {
	let r = new Float32Array(e.length), i = Math.log1p(t);
	for (let a = 0; a < e.length; a++) {
		let o = n === "log" ? Math.log1p(e[a]) / i : e[a] / t;
		r[a] = Math.min(1, o);
	}
	return r;
}
//#endregion
//#region src/draw.ts
var h = 32, g = 84, _ = 3, v = 2;
function te(e) {
	return Math.max(12, Math.ceil(e) + 4);
}
function y(e) {
	return e === "stacked" ? 102 : g;
}
function b(e, t) {
	return y(e) + te(t);
}
function x(e) {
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
	for (let { text: r, x: i, align: a } of D(t, (t) => e.measureText(t).width)) e.textAlign = a, e.fillText(r, i, n + v);
}
function k(e, t, n, r, i, a) {
	r && (e.fillStyle = a.clipShadow, e.fillRect(0, n.y, _, n.h)), i && (e.fillStyle = a.clipHighlight, e.fillRect(t - _, n.y, _, n.h));
}
function re(e, t, n, r, i, a, o) {
	let s = y(r);
	if (e.clearRect(0, 0, t, b(r, o.fontPx)), e.lineWidth = 1, E(e, t, s, a), O(e, t, s, a, o), !n) return;
	if (r === "stacked") {
		c.forEach((r, o) => {
			let s = {
				y: o * 35,
				h
			}, c = n[r];
			T(e, t, s, m(c.bins, p(c.bins), i), `rgba(${S[r]},0.85)`), k(e, t, s, c.under > 0, c.over > 0, a);
		});
		return;
	}
	let l = {
		y: 0,
		h: s
	}, u = Math.max(...c.map((e) => p(n[e].bins)));
	e.globalCompositeOperation = o.lightSurface ? "multiply" : "lighter";
	for (let r of c) T(e, t, l, m(n[r].bins, u, i), `rgba(${S[r]},0.7)`);
	e.globalCompositeOperation = "source-over";
	let d = (e) => c.some((t) => n[t][e] > 0);
	k(e, t, l, d("under"), d("over"), a);
}
//#endregion
//#region src/rt.ts
var A, j;
function ie(e) {
	j = e, A = e.react;
}
//#endregion
//#region src/prefs.ts
var M = {
	source: "edited",
	layout: "stacked",
	scale: "linear"
}, N = {
	source: ["edited", "asShot"],
	layout: ["stacked", "overlay"],
	scale: ["linear", "log"]
};
function P(e, t) {
	let n = t(e, M[e]);
	return N[e].includes(n) ? n : M[e];
}
function F(e) {
	return {
		source: P("source", e),
		layout: P("layout", e),
		scale: P("scale", e)
	};
}
function I() {
	return F(j.settings.get);
}
function L(e, t) {
	j.settings.set(e, t);
}
function R() {
	for (let e of Object.keys(M)) j.settings.set(e, M[e]);
}
function z() {
	let [e, t] = A.useState(I);
	return A.useEffect(() => j.settings.onChange(() => t(I())), []), e;
}
function B(e) {
	let { develop: t, capture: n, paramsFor: r, publish: i, invalidate: a } = e, o = e.throttleMs ?? 150, s = !1, c = !1, l = !1, u = null, d = -Infinity, f = 0, p = !0;
	function m() {
		u = null;
		let e = t.getState();
		if (s || e.photoId === null) return;
		c = !0, d = Date.now();
		let a = f, o = () => !s && a === f, m = p, g = () => {
			o() && m && i(null);
		};
		n(r(e)).then((e) => {
			e ? o() && i(ee(e.data)) : g();
		}, g).finally(() => {
			c = !1, l && !s && (l = !1, h());
		});
	}
	function h() {
		s || (c ? l = !0 : u === null && (u = setTimeout(m, Math.max(0, o - (Date.now() - d)))));
	}
	function g() {
		u !== null && clearTimeout(u), u = null;
	}
	let _ = t.subscribe((e, t) => {
		e.photoId === t.photoId ? e.histogram !== t.histogram && (p = !0) : (f++, p = !1, e.photoId !== null && a()), e.photoId === null ? (l = !1, g(), i(null)) : (e.histogram !== t.histogram || e.photoId !== t.photoId) && h();
	});
	return h(), {
		stop() {
			s = !0, _(), g();
		},
		refresh() {
			f++, h();
		}
	};
}
//#endregion
//#region src/source.ts
function V(e, t, n) {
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
function H(e, t, n) {
	return e === "asShot" ? V(t.params, t.asShotTemperature, n) : t.previewParams ?? t.params;
}
//#endregion
//#region src/live.ts
var U = { kind: "waiting" }, W = { kind: "none" }, G = 512, K = {
	encoding: "linear",
	primaries: "rec709"
}, q = U, J = /* @__PURE__ */ new Set();
function Y(e) {
	q = e;
	for (let e of J) e();
}
function ae() {
	return A.useSyncExternalStore((e) => (J.add(e), () => void J.delete(e)), () => q);
}
function oe() {
	let e = I().source, t = B({
		develop: j.stores.useDevelopStore,
		capture: (e) => j.develop.captureFloatFrame(e, {
			point: "output",
			space: K,
			maxEdge: G
		}),
		paramsFor: (t) => H(e, t, j.develop.normalizeParams),
		publish: (e) => Y(e ? {
			kind: "measured",
			measurement: e
		} : W),
		invalidate: () => Y(U)
	}), n = j.settings.onChange((n) => {
		n === "source" && (e = I().source, t.refresh());
	});
	return () => {
		n(), t.stop(), Y(U);
	};
}
function se(e) {
	let t = 0, n = null;
	return () => {
		t++ === 0 && (n = e());
		let r = !1;
		return () => {
			r || (r = !0, --t === 0 && (n?.(), n = null));
		};
	};
}
var ce = se(oe), le = {
	r: "Red",
	g: "Green",
	b: "Blue"
}, ue = "var(--histogram-clip-highlight, rgba(255,50,50,0.9))", de = "var(--histogram-clip-shadow, rgba(100,140,255,1))";
function X(e) {
	let t = (e * 100).toFixed(2);
	return e > 0 && t === "0.00" ? "<0.01 %" : e < 1 && t === "100.00" ? ">99.99 %" : `${t} %`;
}
var fe = 9, Z = {
	flex: "1 1 0%",
	minWidth: "max-content"
};
function pe() {
	let e = j.ui.useResolvedTokens();
	return A.useMemo(() => {
		let t = Number.parseFloat(e.text2xs);
		return {
			fontPx: (Number.isFinite(t) ? t : fe) - 1,
			fontFamily: e.fontFamily || "system-ui, sans-serif",
			lightSurface: x(e.surface0)
		};
	}, [e]);
}
function me(e) {
	let [t, n] = A.useState(256);
	return A.useEffect(() => {
		let t = e.current;
		if (!t || typeof ResizeObserver > "u") return;
		let r = new ResizeObserver((e) => {
			let t = Math.round(e[0].contentRect.width);
			t > 0 && n(t);
		});
		return r.observe(t), () => r.disconnect();
	}, [e]), t;
}
function Q({ measurement: e, prefs: t }) {
	let n = A.useRef(null), r = A.useRef(null), i = me(n), a = pe(), o = j.i18n.useT(), s = b(t.layout, a.fontPx), c = j.stores.useThemeStore((e) => e.activeId), l = j.stores.useSettings((e) => e.highContrast), u = A.useMemo(() => w(), [c, l]);
	return A.useEffect(() => {
		let n = r.current;
		if (!n) return;
		let o = window.devicePixelRatio || 1;
		n.width = Math.round(i * o), n.height = Math.round(s * o);
		let c = n.getContext("2d");
		c && (c.setTransform(o, 0, 0, o, 0, 0), re(c, i, e, t.layout, t.scale, u, a));
	}, [
		e,
		t.layout,
		t.scale,
		i,
		s,
		u,
		a
	]), /* @__PURE__ */ A.createElement("div", {
		ref: n,
		style: { width: "100%" }
	}, /* @__PURE__ */ A.createElement("canvas", {
		ref: r,
		"aria-label": o("Exposure histogram"),
		style: {
			display: "block",
			width: i,
			height: s,
			borderRadius: 4,
			background: j.ui.tokens.surface0
		}
	}));
}
function he({ measurement: e }) {
	let { tokens: t } = j.ui, n = j.i18n.useT(), r = {
		padding: "1px 0",
		textAlign: "right",
		fontVariantNumeric: "tabular-nums"
	}, i = {
		...r,
		fontWeight: 500,
		color: t.textMuted
	}, a = (e, n) => e > 0 ? n : t.textSecondary;
	return /* @__PURE__ */ A.createElement("table", { style: {
		width: "100%",
		borderCollapse: "collapse",
		fontSize: t.textXs,
		color: t.textSecondary
	} }, /* @__PURE__ */ A.createElement("thead", null, /* @__PURE__ */ A.createElement("tr", null, /* @__PURE__ */ A.createElement("th", { style: i }), /* @__PURE__ */ A.createElement("th", {
		style: i,
		title: n("Share of the channel's pixels at white")
	}, n("Over")), /* @__PURE__ */ A.createElement("th", {
		style: i,
		title: n("Share of the channel's pixels at black")
	}, n("Under")), /* @__PURE__ */ A.createElement("th", {
		style: i,
		title: n("Stops from the channel's brightest pixels up to white")
	}, n("Headroom")))), /* @__PURE__ */ A.createElement("tbody", null, c.map((t) => {
		let o = e[t];
		return /* @__PURE__ */ A.createElement("tr", { key: t }, /* @__PURE__ */ A.createElement("th", {
			scope: "row",
			style: {
				...i,
				textAlign: "left"
			}
		}, n(le[t])), /* @__PURE__ */ A.createElement("td", { style: {
			...r,
			color: a(o.over, ue)
		} }, X(o.over)), /* @__PURE__ */ A.createElement("td", { style: {
			...r,
			color: a(o.under, de)
		} }, X(o.under)), /* @__PURE__ */ A.createElement("td", { style: r }, `${o.headroom.toFixed(1)} EV`));
	})));
}
function ge() {
	let { SegmentedControl: e, Stack: t, Row: n, Text: r } = j.ui, i = j.stores.useDevelopStore((e) => e.photoId), a = z(), o = ae(), s = j.i18n.useT();
	A.useEffect(() => ce(), []);
	let c = i !== null && o.kind === "measured" ? o.measurement : null, l = null;
	return i === null ? l = s("No photo open") : o.kind === "waiting" ? l = s("Measuring…") : o.kind === "none" && (l = s("No measurement: this graphics card can't read this frame back in floats.")), /* @__PURE__ */ A.createElement(t, {
		gap: 6,
		style: { padding: "8px 12px" }
	}, /* @__PURE__ */ A.createElement(Q, {
		measurement: c,
		prefs: a
	}), l === null ? c && /* @__PURE__ */ A.createElement(he, { measurement: c }) : /* @__PURE__ */ A.createElement(r, {
		size: "xs",
		tone: "muted",
		selectable: !0
	}, l), /* @__PURE__ */ A.createElement(e, {
		size: "sm",
		value: a.source,
		onChange: (e) => L("source", e === "asShot" ? "asShot" : "edited"),
		options: [{
			value: "edited",
			label: s("Edited"),
			title: s("The photo as the view shows it")
		}, {
			value: "asShot",
			label: s("As shot"),
			title: s("The camera's exposure and white balance, before any edit")
		}]
	}), /* @__PURE__ */ A.createElement(n, {
		gap: 6,
		align: "stretch",
		wrap: !0
	}, /* @__PURE__ */ A.createElement("div", { style: Z }, /* @__PURE__ */ A.createElement(e, {
		size: "sm",
		value: a.layout,
		onChange: (e) => L("layout", e),
		options: [{
			value: "stacked",
			label: s("Stacked")
		}, {
			value: "overlay",
			label: s("Overlay")
		}]
	})), /* @__PURE__ */ A.createElement("div", { style: Z }, /* @__PURE__ */ A.createElement(e, {
		size: "sm",
		value: a.scale,
		onChange: (e) => L("scale", e === "log" ? "log" : "linear"),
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
var $ = "exposure-histogram.panel", _e = 1.2;
function ve(e) {
	ie(e), e.registerPanel({
		id: $,
		title: "Exposure Histogram",
		component: ge,
		defaultDock: {
			module: "develop",
			direction: "right",
			order: _e,
			width: 280
		},
		modules: ["develop"],
		onReset: R
	});
}
//#endregion
export { $ as PANEL_ID, ve as activate };

//# sourceMappingURL=index.js.map