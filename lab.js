// ═════════════════════════ 원자 모형의 역사 실험실 ═════════════════════════
const H = String.raw;   // 수식(KaTeX)의 역슬래시를 그대로 둔다
const v3 = (x, y, z = 0) => new V(x, y, z);
camera.lowerRadiusLimit = 0.6; camera.upperRadiusLimit = 150;
let WT = 0;   // 멈춰 있어도 흐르는 시계(궤도 운동 등)

// ───────── KaTeX: 설명판·자막·이름표의 $…$ 를 수식으로 ─────────
const KX = { ok: false };
const MATH_OPT = { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }], throwOnError: false };
function math(el) { if (KX.ok && el && el.textContent.indexOf("$") >= 0) { try { renderMathInElement(el, MATH_OPT); } catch (e) { /* 무시 */ } } }
(function loadKatex() {
  const base = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/";
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = base + "katex.min.css"; document.head.appendChild(l);
  const s1 = document.createElement("script"); s1.src = base + "katex.min.js";
  s1.onload = () => { const s2 = document.createElement("script"); s2.src = base + "contrib/auto-render.min.js"; s2.onload = () => { KX.ok = true; ["panel", "cap", "tags"].forEach((id) => math($(id))); }; document.head.appendChild(s2); };
  document.head.appendChild(s1);
})();
const mathObs = new MutationObserver((ms) => { if (!KX.ok) return; const seen = new Set(); for (const m of ms) { const el = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (el && !seen.has(el)) { seen.add(el); math(el); } } });
["panel", "cap", "tags"].forEach((id) => mathObs.observe($(id), { childList: true, subtree: true }));

// ───────── 공용 도구 ─────────
const lg = (a) => `<div class="legend">${a.map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join("")}</div>`;
function hlRows(id, i, map) { const el = $(id); if (!el) return; el.querySelectorAll("tr[data-s]").forEach((r) => { const m = map(+r.dataset.s); r.classList.toggle("hl", m === i || (m instanceof Array && m.includes(i))); }); }
const hsh = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + 0.5) * 43758.5453; return s - Math.floor(s); };
const COL = { p: "#ff5a3c", n: "#9fb2cf", e: "#5fd0ff", a: "#ffd24a", gold: "#e8b84a" };
function wl2rgb(w) {
  if (w < 380) return [0.66, 0.5, 1];      // 자외선: 보랏빛으로 표시
  if (w > 750) return [0.78, 0.2, 0.16];   // 적외선: 어두운 빨강으로 표시
  let r = 0, g = 0, b = 0;
  if (w < 440) { r = -(w - 440) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = -(w - 510) / 20; }
  else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = -(w - 645) / 65; } else r = 1;
  const f = w < 420 ? 0.35 + (0.65 * (w - 380)) / 40 : w > 700 ? 0.35 + (0.65 * (750 - w)) / 50 : 1;
  return [r * f, g * f, b * f].map((v) => Math.pow(v, 0.8));
}
const wlHex = (nm) => "#" + wl2rgb(nm).map((v) => Math.round(clamp(v) * 255).toString(16).padStart(2, "0")).join("");
let TRASH = [];
const keep = (x) => { TRASH.push(x); return x; };
function sweep() { TRASH.forEach((x) => { try { x.dispose(); } catch (e) { /* 무시 */ } }); TRASH = []; PTS.length = 0; }
function emat(hex, a = 1) { const m = keep(new B.StandardMaterial("em", scene)); m.disableLighting = true; m.emissiveColor = C3.FromHexString(hex); m.diffuseColor = C3.Black(); m.specularColor = C3.Black(); if (a < 1) m.alpha = a; m.backFaceCulling = false; return m; }
function ball(d, pos, mat, info, seg = 20) { const m = B.MeshBuilder.CreateSphere("b", { diameter: d, segments: seg }, scene); m.material = mat; m.position.copyFrom(pos); if (info) m.metadata = { info }; else m.isPickable = false; return m; }
function ring(r, c, mat, th = 0.035, info) { const m = B.MeshBuilder.CreateTorus("rg", { diameter: 2 * r, thickness: th * 2, tessellation: Math.max(48, Math.round(r * 40)) }, scene); m.rotation.x = Math.PI / 2; m.position.copyFrom(c); m.material = mat; if (info) m.metadata = { info }; else m.isPickable = false; return m; }
function nucleus(np, nn, R, c, info, s) {
  const N = np + nn, P = [], Nn = [], kinds = [];
  for (let i = 0; i < N; i++) kinds.push(i < np ? 1 : 0);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(hsh(i, N, np) * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  s = s ?? (N === 1 ? 2 * R : (2.3 * R) / Math.cbrt(N));
  for (let i = 0; i < N; i++) {
    const r = N === 1 ? 0 : R * 0.82 * Math.cbrt((i + 0.5) / N), y = 1 - (2 * (i + 0.5)) / N, q = Math.sqrt(Math.max(0, 1 - y * y)), ph = i * 2.39996;
    const m = B.MeshBuilder.CreateSphere("nc", { diameter: s, segments: N > 40 ? 6 : 12 }, scene);
    m.position.set(c.x + r * q * Math.cos(ph), c.y + r * y, c.z + r * q * Math.sin(ph));
    (kinds[i] ? P : Nn).push(m);
  }
  const out = [];
  if (P.length) { const m = P.length > 1 ? B.Mesh.MergeMeshes(P, true, true) : P[0]; m.material = M(COL.p, { e: 0.55, s: 0.4 }); out.push(m); }
  if (Nn.length) { const m = Nn.length > 1 ? B.Mesh.MergeMeshes(Nn, true, true) : Nn[0]; m.material = M(COL.n, { e: 0.35, s: 0.4 }); out.push(m); }
  out.forEach((m) => { if (info) m.metadata = { info }; else m.isPickable = false; });
  return out;
}
// 고칠 수 있는 관(빛의 파동, 궤도의 물질파)
function wtube(n, radius, mat) {
  const path = []; for (let i = 0; i < n; i++) path.push(new V(i * 0.01, Math.sin(i) * 0.001, 0));
  const m = B.MeshBuilder.CreateTube("wt", { path, radius, tessellation: 8, updatable: true, cap: B.Mesh.NO_CAP }, scene);
  m.material = mat; m.isPickable = false; m.alwaysSelectAsActiveMesh = true; m._path = path; m._r = radius; return m;
}
function setTube(m, fn) { const p = m._path; for (let i = 0; i < p.length; i++) fn(i, p[i], p.length); B.MeshBuilder.CreateTube("wt", { path: p, radius: m._r, instance: m }); }
class Photon {   // 빛알(광자) 하나: 파장에 맞는 색과 물결
  constructor(nm, len = 6, amp = 0.38) { this.nm = nm; this.len = len; this.amp = amp; this.lv = 0.22 * Math.pow(nm / 100, 0.55); this.m = wtube(120, 0.065, emat(wlHex(nm))); this.m.setEnabled(false); }
  place(head, dir) {
    const perp = v3(-dir.y, dir.x, 0), L = this.len, A = this.amp, lv = this.lv;
    setTube(this.m, (i, p, n) => { const u = i / (n - 1), s = -L + u * L, env = Math.sin(Math.PI * u) ** 2; p.set(head.x + dir.x * s + perp.x * A * env * Math.sin((2 * Math.PI * s) / lv), head.y + dir.y * s + perp.y * A * env * Math.sin((2 * Math.PI * s) / lv), head.z); });
    this.m.setEnabled(true);
  }
  hide() { this.m.setEnabled(false); }
}
// 점 구름(전자 구름, 간섭 무늬): 더해지며 빛나는 둥근 점
B.Effect.ShadersStore.ptsVertexShader = `precision highp float;
attribute vec3 position; attribute vec4 color;
uniform mat4 worldViewProjection; uniform float ps, size, alpha;
varying vec4 vC;
void main() { gl_Position = worldViewProjection * vec4(position, 1.0); gl_PointSize = clamp(size * ps / gl_Position.w, 1.5, 40.0); vC = vec4(color.rgb, color.a * alpha); }`;
B.Effect.ShadersStore.ptsFragmentShader = `precision highp float;
varying vec4 vC;
void main() { vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; float k = 1.0 - r; gl_FragColor = vec4(vC.rgb, vC.a * k * k); }`;
const PTS = [];
scene.onBeforeRenderObservable.add(() => { const pm = camera.getProjectionMatrix(); if (!pm) return; const ps = pm.m[5] * engine.getRenderHeight() * 0.5; for (const m of PTS) m.setFloat("ps", ps); });
function pts(pos, col, size, alpha = 1) {
  const n = pos.length / 3, m = new B.Mesh("pts", scene), idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i;
  m.setVerticesData(B.VertexBuffer.PositionKind, pos, false); m.setVerticesData(B.VertexBuffer.ColorKind, col, false, 4); m.setIndices(idx);
  const mat = new B.ShaderMaterial("ptsM", scene, "pts", { attributes: ["position", "color"], uniforms: ["worldViewProjection", "ps", "size", "alpha"], needAlphaBlending: true });
  mat.pointsCloud = true; mat.alphaMode = B.Engine.ALPHA_ADD; mat.backFaceCulling = false; mat.disableDepthWrite = true;
  mat.setFloat("size", size); mat.setFloat("alpha", alpha); mat.setFloat("ps", 500);
  m.material = mat; m.isPickable = false; m.alwaysSelectAsActiveMesh = true; PTS.push(mat); keep(mat);
  if (glow) glow.addExcludedMesh(m);
  m._n = n; m._pos = pos; m.setAlpha = (a) => mat.setFloat("alpha", a);
  m.setCount = (k) => {   // 앞에서부터 k개만 그린다(측정이 하나씩 쌓이는 모습)
    k = Math.max(0, Math.min(n, Math.floor(k))); const sm = m.subMeshes[0];
    if (!sm._boundingInfo) sm.setBoundingInfo(m.getBoundingInfo());   // 일부만 그리면 Babylon이 부분 메시의 경계를 찾는다
    sm.verticesCount = Math.max(1, k); sm.indexCount = Math.max(1, k); m.isVisible = k > 0;
  };
  return m;
}
function tabAt(arr, s) { const j = clamp(s / 0.02, 0, arr.length / 2 - 1.001), i = Math.floor(j), f = j - i; return v3(lerp(arr[2 * i], arr[2 * i + 2], f), lerp(arr[2 * i + 1], arr[2 * i + 3], f), 0); }
const wwin = (a, b, f) => () => (NW.man == null && TL.t >= a && TL.t < b ? f() : null), qwin = (a, b, f) => () => (!NQ.man && TL.t >= a && TL.t < b ? f() : null);
const showAll = (list, on) => list.forEach((m) => m.setEnabled(on));

// ───────── 수소 원자의 파동 함수(반지름 단위 a₀) ─────────
const RNL = {
  "1,0": (r) => 2 * Math.exp(-r),
  "2,0": (r) => ((2 - r) * Math.exp(-r / 2)) / (2 * Math.SQRT2),
  "2,1": (r) => (r * Math.exp(-r / 2)) / (2 * Math.sqrt(6)),
  "3,0": (r) => ((27 - 18 * r + 2 * r * r) * Math.exp(-r / 3) * 2) / (81 * Math.sqrt(3)),
  "3,1": (r) => ((6 - r) * r * Math.exp(-r / 3) * 4) / (81 * Math.sqrt(6)),
  "3,2": (r) => (r * r * Math.exp(-r / 3) * 4) / (81 * Math.sqrt(30)),
};
const ANG = { s: () => 1, px: (x) => x, py: (x, y) => y, pz: (x, y, z) => z, dz2: (x, y, z) => (3 * z * z - 1) / 2, dxz: (x, y, z) => 2 * x * z, dyz: (x, y, z) => 2 * y * z, dxy: (x, y) => 2 * x * y, dx2y2: (x, y) => x * x - y * y };
const ORB = { "1s": [1, 0, "s"], "2s": [2, 0, "s"], "2px": [2, 1, "px"], "2py": [2, 1, "py"], "2pz": [2, 1, "pz"], "3s": [3, 0, "s"], "3px": [3, 1, "px"], "3pz": [3, 1, "pz"],
  "3dz2": [3, 2, "dz2"], "3dxz": [3, 2, "dxz"], "3dyz": [3, 2, "dyz"], "3dxy": [3, 2, "dxy"], "3dx2y2": [3, 2, "dx2y2"] };
const ORBTEX = { "1s": "1s", "2s": "2s", "2px": "2p_x", "2py": "2p_y", "2pz": "2p_z", "3s": "3s", "3px": "3p_x", "3pz": "3p_z", "3dz2": "3d_{z^2}", "3dxz": "3d_{xz}", "3dyz": "3d_{yz}", "3dxy": "3d_{xy}", "3dx2y2": "3d_{x^2-y^2}" };
const ORBTXT = { "1s": "1s", "2s": "2s", "2px": "2pₓ", "2py": "2p_y", "2pz": "2p_z", "3s": "3s", "3px": "3pₓ", "3pz": "3p_z", "3dz2": "3d_z²", "3dxz": "3d_xz", "3dyz": "3d_yz", "3dxy": "3d_xy", "3dx2y2": "3d_x²−y²" };
const CDF = {};
function radialCDF(n, l) {
  const k = n + "," + l; if (CDF[k]) return CDF[k];
  const R = RNL[k], rmax = [0, 10, 24, 40][n], N = 3000, rs = new Float32Array(N + 1), cs = new Float32Array(N + 1);
  for (let i = 1; i <= N; i++) { const r = (rmax * i) / N, f = r * r * R(r) ** 2; rs[i] = r; cs[i] = cs[i - 1] + f; }
  return (CDF[k] = { rs, cs });
}
function sampleR(c) { const u = rnd() * c.cs[c.cs.length - 1]; let lo = 0, hi = c.cs.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c.cs[m] < u) lo = m; else hi = m; } return c.rs[lo] + (c.rs[hi] - c.rs[lo]) * ((u - c.cs[lo]) / Math.max(1e-12, c.cs[hi] - c.cs[lo])); }
const PH_P = rgbOf("#ffad5a"), PH_M = rgbOf("#57b4ff");
function cloud(key, N, S, c, o = {}) {   // 확률 밀도 |ψ|² 를 따르는 점 N개 (물리의 z축 = 화면 위쪽)
  const [n, l, a] = ORB[key], R = RNL[n + "," + l], Y = ANG[a], cdf = radialCDF(n, l);
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 4), cP = o.cP || PH_P, cM = o.cM || PH_M;
  let i = 0, guard = 0;
  while (i < N && guard++ < N * 60) {
    const r = sampleR(cdf), d = randDir(), y = Y(d.x, d.y, d.z);
    if (rnd() > y * y) continue;
    const X = d.x * r * S, Yb = d.z * r * S, Z = d.y * r * S;
    if (o.cut && Math.abs(Z) > o.cut) continue;   // 가운데를 얇게 잘라 낸 단면
    const cc = (R(r) * y >= 0) ? cP : cM;
    pos[i * 3] = c.x + X; pos[i * 3 + 1] = c.y + Yb; pos[i * 3 + 2] = c.z + Z;
    col[i * 4] = cc[0]; col[i * 4 + 1] = cc[1]; col[i * 4 + 2] = cc[2]; col[i * 4 + 3] = 1; i++;
  }
  return pts(pos.subarray(0, i * 3), col.subarray(0, i * 4), o.size ?? 0.1, o.alpha ?? 0.5);
}
const Pr = (key, r) => { const [n, l] = ORB[key]; return r * r * RNL[n + "," + l](r) ** 2; };

// ═════════════════════════ ① 한눈에 보기 ═════════════════════════
const NA = {};
const OX = [-21, -7, 7, 21], OY = 1.2;
const YR = (y) => -28 + ((y - 1895) / 40) * 56;
const EVENTS = [[1897, "톰슨, 전자 발견"], [1904, "톰슨 모형"], [1909, "가이거–마스든 실험"], [1911, "러더포드 모형"], [1913, "보어 모형"], [1914, "프랑크–헤르츠 실험"],
  [1924, "드브로이 물질파"], [1926, "슈뢰딩거 방정식"], [1927, "전자 회절 · 불확정성 원리"], [1932, "채드윅, 중성자 발견"]];
const ST_A = [
  { n: "원자 모형, 네 번의 고쳐 쓰기", t0: 0, t1: 5, d: H`새 실험 결과가 기존 모형과 맞지 않을 때마다 원자 모형이 바뀌었다. 1911년 러더포드부터 오늘날의 전자 구름까지, 각 모형이 <b>무엇을 설명했고 어디서 막혔는지</b> 차례로 본다.` },
  { n: "러더포드 모형 (1911)", t0: 5, t1: 11, d: H`α 입자 산란 실험 → 원자 중심에 작고 무거운 <b>(+)전하의 핵</b>이 있다. <b>한계</b>: 도는 전자는 빛을 내며 핵으로 떨어져야 한다. 원자가 안정한 까닭과 수소의 <b>선 스펙트럼</b>을 설명하지 못한다.` },
  { n: "보어 모형 (1913)", t0: 11, t1: 17, d: H`전자는 <b>정해진 궤도</b>에서만 돌고, 궤도를 옮길 때만 빛을 낸다 — 수소의 선 스펙트럼을 정확히 계산했다. <b>한계</b>: 전자가 둘 이상이면 맞지 않고, 왜 그 궤도만 허용되는지 설명하지 못한다.` },
  { n: "드브로이 물질파 (1924)", t0: 17, t1: 23, d: H`전자도 파동이다: $\lambda = \dfrac{h}{mv}$. 궤도 둘레에 파장이 정수 개 들어가야 하므로 보어의 양자 조건이 저절로 나온다. <b>한계</b>: 여전히 정해진 원 궤도라는 그림이다.` },
  { n: "현대 원자 모형 (1926~)", t0: 23, t1: 29, d: H`슈뢰딩거 방정식의 해가 <b>오비탈</b>이다. 전자의 위치는 확률로만 말할 수 있다(전자 구름). 다전자 원자, 주기율표, 화학 결합까지 설명한다.` },
  { n: "한눈에", t0: 29, t1: 34, d: H`모형은 틀려서 버려진 것이 아니라 <b>새 실험 결과</b>를 설명하려고 다듬어졌다. 위쪽 탭에서 모형마다 실험·설명·한계를 자세히 본다.` }];
const CAM_A = [[v3(0, -2.5, 0), 64, -Math.PI / 2, 1.42], ...OX.map((x) => [v3(x, OY - 0.4, 0), 19, -Math.PI / 2 - 0.12, 1.5]), [v3(0, -2.5, 0), 64, -Math.PI / 2, 1.42]];
function buildAll() {
  sweep();
  const names = [["러더포드 모형", 1911], ["보어 모형", 1913], ["드브로이 물질파", 1924], ["현대 원자 모형", 1926]];
  const lineM = emat("#46679c");
  OX.forEach((x, k) => {
    const ped = B.MeshBuilder.CreateCylinder("ped", { diameterTop: 7, diameterBottom: 7.6, height: 0.5, tessellation: 64 }, scene);
    ped.position.set(x, -5.6, 0); ped.material = M("#1b2943", { e: 0.3, s: 0.5 }); ped.isPickable = false;
    tag(`<b>${names[k][0]}</b> · ${names[k][1]}`, v3(x, -6.9, 0), "big");
    tube([v3(x, -6.0, 0), v3(x, -7.9, 0), v3(YR(names[k][1]), -9.7, 0)], () => 0.035, lineM);
  });
  tube([v3(-28.5, -10, 0), v3(28.5, -10, 0)], () => 0.08, emat("#6f8fc4"));
  for (let y = 1895; y <= 1935; y += 5) { ball(0.22, v3(YR(y), -10, 0), emat("#9fb8e0")); tag(String(y), v3(YR(y), -9.2, 0), "dim val"); }
  EVENTS.forEach(([y, s], k) => { ball(0.42, v3(YR(y), -10, 0), emat(y === 1911 || y === 1913 || y === 1924 || y === 1926 ? "#ffd24a" : "#7fe7ff")); tag(`<b>${y}</b> ${s}`, v3(YR(y), -11.2 - (k % 4) * 1.1, 0), "dim"); });
  // 러더포드: 핵 + 타원 궤도의 전자
  const c0 = v3(OX[0], OY);
  nucleus(6, 6, 0.42, c0, INFO.nucR);
  NA.rE = []; NA.rB = [];
  for (let k = 0; k < 3; k++) {
    const mtx = B.Matrix.RotationYawPitchRoll(0.9 * k - 0.6, 0.5 + 0.7 * k, 0.3 * k), path = [];
    for (let j = 0; j <= 96; j++) { const a = (j / 96) * 2 * Math.PI; path.push(V.TransformCoordinates(v3(3.6 * Math.cos(a), 1.7 * Math.sin(a), 0), mtx).addInPlace(c0)); }
    tube(path, () => 0.025, emat("#3e6a99"));
    NA.rB.push(mtx); NA.rE.push(ball(0.34, c0, emat(COL.e), INFO.electron));
  }
  // 보어: 정해진 궤도
  const c1 = v3(OX[1], OY); NA.c1 = c1;
  ball(0.5, c1, emat(COL.p), INFO.proton);
  NA.bR = [1, 2, 3].map((n) => ring(0.45 * n * n, c1, emat("#5d7fb3"), 0.03, INFO.orbit));
  NA.bE = ball(0.34, c1, emat(COL.e), INFO.electron);
  NA.bP1 = new Photon(656, 4, 0.3); NA.bP2 = new Photon(656, 4, 0.3);
  // 드브로이: 궤도 둘레의 정상파
  const c2 = v3(OX[2], OY); NA.c2 = c2;
  ball(0.5, c2, emat(COL.p), INFO.proton); ring(3.2, c2, emat("#2d4b78"), 0.02);
  NA.dW = wtube(161, 0.07, emat("#7fe7ff"));
  // 현대: 전자 구름
  const c3 = v3(OX[3], OY);
  ball(0.22, c3, emat(COL.p));
  NA.q = [cloud("2pz", 6000, 0.62, c3, { alpha: 0.45, size: 0.09 }), cloud("1s", 2500, 0.62, c3, { alpha: 0.4, size: 0.09 })];
  const pick = ball(6, c3, M("#000000", { a: 0.001 }), INFO.cloud); pick.visibility = 0.001;
}
function updAll(t, dt) {
  WT += dt;
  const c0 = v3(OX[0], OY);
  NA.rE.forEach((e, k) => { const a = WT * (1.6 - 0.25 * k) + k * 2.1; e.position.copyFrom(V.TransformCoordinates(v3(3.6 * Math.cos(a), 1.7 * Math.sin(a), 0), NA.rB[k]).addInPlace(c0)); });
  const p = WT % 4, n = p < 1.6 || p >= 3.4 ? 3 : 2, a = WT * (n === 3 ? 0.8 : 1.9), r = 0.45 * n * n;
  NA.bE.position.set(NA.c1.x + r * Math.cos(a), NA.c1.y + r * Math.sin(a), 0);
  NA.bR.forEach((m, k) => (m.material.emissiveColor = C3.FromHexString(k + 1 === n ? "#9cc4ff" : "#4a6699")));
  if (p >= 1.6 && p < 3.2) { const d = v3(Math.cos(a), Math.sin(a), 0), s = (p - 1.6) * 6; NA.bP1.place(NA.c1.add(d.scale(r + s)), d); } else NA.bP1.hide();
  if (p >= 2.4 && p < 3.4) { const a2 = WT * 1.9, d = v3(Math.cos(a2 + 2.2), Math.sin(a2 + 2.2), 0), s = (3.4 - p) * 6; NA.bP2.place(NA.c1.add(d.scale(1.8 + s)), d.scale(-1)); } else NA.bP2.hide();
  setTube(NA.dW, (i, q, m) => { const f = (i / (m - 1)) * 2 * Math.PI, rr2 = 3.2 + 0.5 * Math.sin(4 * f) * Math.cos(3 * WT); q.set(NA.c2.x + rr2 * Math.cos(f), NA.c2.y + rr2 * Math.sin(f), 0); });
  NA.q.forEach((m) => (m.rotation.y = 0));
}

// ═════════════════════════ ② 러더포드 모형 ═════════════════════════
const NR = {};
const RQ = v3(60, 0, 0), RCL = v3(120, 0, 0);
const ST_R = [
  { n: "톰슨 모형이 맞다면", t0: 0, t1: 7, d: H`1904년 <b>톰슨 모형</b>: (+)전하가 원자 전체에 고르게 퍼져 있고 전자가 건포도처럼 박혀 있다. 그렇다면 무거운 α 입자는 원자를 <b>거의 곧게 뚫고 지나가야</b> 한다.` },
  { n: "알파 입자 산란 실험 (1909)", t0: 7, t1: 15, d: H`가이거와 마스든이 얇은 <b>금박</b>에 α 입자를 쏘았다. 대부분은 곧게 지나갔지만 <b>아주 드물게 크게 꺾이거나 되튀었다</b>(약 8000개 중 1개가 90° 넘게). 화면에서는 잘 보이도록 크게 꺾이는 경우를 실제보다 자주 보여 준다.` },
  { n: "원자 속을 들여다보면", t0: 15, t1: 23, d: H`(+)전하와 질량이 아주 작은 곳에 모여 있으면, 그 가까이 지나는 α 입자만 강한 전기력 $F = k\dfrac{q_1q_2}{r^2}$ 을 받아 크게 꺾인다. 나머지는 빈 공간을 그대로 지나간다.` },
  { n: "원자핵의 발견 (1911)", t0: 23, t1: 28, d: H`러더포드: 원자 중심에 <b>(+)전하와 질량의 대부분이 모인 핵</b>이 있고 전자가 그 둘레를 돈다. 핵의 지름은 원자의 약 10만분의 1 — 원자가 축구장이면 핵은 가운데의 개미 한 마리이다.` },
  { n: "한계 ① 원자가 무너진다", t0: 28, t1: 36, d: H`고전 전자기학에 따르면 원운동(가속 운동)하는 전자는 <b>전자기파를 내며 에너지를 잃고</b> 나선을 그리며 핵으로 떨어진다. 계산하면 약 $1.6\times10^{-11}\,\text{s}$ 만에 무너진다. 그러나 실제 원자는 안정하다.` },
  { n: "한계 ② 선 스펙트럼", t0: 36, t1: 42, d: H`떨어지는 동안 회전이 점점 빨라져 빛의 진동수가 연속으로 변하므로 <b>연속 스펙트럼</b>이 나와야 한다. 그러나 수소는 몇 개의 <b>선</b>만 낸다. 러더포드 모형은 이것을 설명하지 못한다 → 보어 모형.` }];
const CAM_R = [[RQ.clone(), 30, -Math.PI / 2 - 0.25, 1.3], [v3(-3, -0.5, 0), 31, -Math.PI / 2 - 0.62, 0.92], [RQ.clone(), 29, -Math.PI / 2 - 0.12, 1.42], [RQ.clone(), 2.1, -Math.PI / 2 - 0.35, 1.25], [RCL.clone(), 27, -Math.PI / 2, 1.45], [RCL.add(v3(0, -7.5, 0)), 38, -Math.PI / 2, 1.52]];
const RS = { v: 12, L1: 13.2, R: 9, tS: 5.6, tE: 14.2, Tp: 2.0, NA: 240, k: 1 / 8000, boost: 0.2 };
RS.eps = RS.k * 13.93;   // 13.93 = cot²(15°): 덤으로 보여 주는 입자는 30° 넘게 꺾인다
const GM = [[15, 132000], [22.5, 27300], [30, 7800], [37.5, 3300], [45, 1435], [60, 477], [75, 211], [105, 69.5], [120, 51.9], [135, 43.0], [150, 33.1]];
const CL = { r0: 6, Tc: 7, w0: 3, c: 5, gap: 0.45, per: 8.5 };
const clR = (s) => CL.r0 * Math.cbrt(Math.max(0, 1 - s / CL.Tc));
const clA = (s) => CL.w0 * 2 * CL.Tc * (1 - Math.sqrt(Math.max(0, 1 - Math.min(s, CL.Tc) / CL.Tc)));
const clP = (s) => { s = Math.max(0, s); const r = clR(s), a = clA(s); return v3(RCL.x + r * Math.cos(a), RCL.y + r * Math.sin(a), 0); };
function trajTable(y0, model) {
  const out = [], dt = 0.004, K = 4.375, A = 2.6, Kt = K * 0.25, NUC = [-6, 0, 6];
  let x = RQ.x - 14, y = y0, vx = 5, vy = 0;
  for (let k = 0; k <= 1500; k++) {
    if (k % 5 === 0) out.push(x, y);
    let ax = 0, ay = 0;
    for (const ny of NUC) {
      const dx = x - RQ.x, dy = y - ny, r2 = dx * dx + dy * dy, r = Math.sqrt(r2);
      if (model === "R") { const f = K / (r2 * r + 1e-6); ax += f * dx; ay += f * dy; } else if (r < A) { const f = Kt / (A * A * A); ax += f * dx; ay += f * dy; }
    }
    vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt;
  }
  return out;
}
function buildRuth() {
  sweep(); NR.haze = [];
  // ── 실험 장치 ──
  const lead = B.MeshBuilder.CreateBox("lead", { width: 2.6, height: 2.6, depth: 2.6 }, scene); lead.position.set(-14.6, 0, 0); lead.material = M("#5b6577", { e: 0.15, s: 0.25 }); lead.metadata = { info: INFO.lead };
  const hole = B.MeshBuilder.CreateDisc("hole", { radius: 0.3, tessellation: 24 }, scene); hole.rotation.y = -Math.PI / 2; hole.position.set(-13.28, 0, 0); hole.material = emat("#ffd24a"); hole.isPickable = false;
  const foil = B.MeshBuilder.CreateBox("foil", { width: 0.06, height: 3.6, depth: 3.6 }, scene); foil.material = M(COL.gold, { e: 0.5, s: 0.9 }); foil.metadata = { info: INFO.foil };
  const top = [], bot = [], g = 0.09 * Math.PI;
  for (let k = 0; k <= 140; k++) { const ph = -Math.PI + g + ((2 * Math.PI - 2 * g) * k) / 140; top.push(v3(RS.R * Math.cos(ph), 2.4, RS.R * Math.sin(ph))); bot.push(v3(RS.R * Math.cos(ph), -2.4, RS.R * Math.sin(ph))); }
  const scr = B.MeshBuilder.CreateRibbon("scr", { pathArray: [bot, top], sideOrientation: B.Mesh.DOUBLESIDE }, scene); scr.material = M("#3d9a6c", { a: 0.2, e: 0.4 }); scr.metadata = { info: INFO.screen };
  tag("방사선원 (납 상자)", v3(-14.6, 2.2, 0), "dim"); tag("금박", v3(0, 2.6, 0), "big"); tag("황화 아연 막 (섬광)", v3(0, 3.1, RS.R), "dim");
  NR.al = new Dyn(sphereM(8), RS.NA, COL.a, INFO.alpha, emat("#ffffff")); for (let i = 0; i < RS.NA; i++) NR.al.setCol(i, rgbOf(COL.a)); NR.al.flush(true);
  NR.hit = new Dyn(sphereM(6), 900, "#7dffa6", null, emat("#ffffff"));
  const ev = [], K = Math.ceil((RS.tE - RS.tS) / RS.Tp) + 1; NR.ph = [];
  for (let i = 0; i < RS.NA; i++) {
    const ph = hsh(i, 1) * RS.Tp; NR.ph.push(ph); const row = [];
    for (let k = 0; k < K; k++) {
      const T0 = RS.tS + ph + k * RS.Tp, a = hsh(i, k, 3), bs = hsh(i, k, 4) < RS.boost, u = bs ? a * RS.eps : a;
      const th = 2 * Math.atan(Math.sqrt(RS.k / Math.max(u, 1e-9))), side = hsh(i, k, 5) < 0.5 ? 1 : -1, tilt = (hsh(i, k, 6) - 0.5) * 0.35;
      const dir = v3(Math.cos(th), Math.sin(th) * Math.sin(tilt), side * Math.sin(th) * Math.cos(tilt)), P0 = v3(0, (hsh(i, k, 7) - 0.5) * 0.5, (hsh(i, k, 8) - 0.5) * 0.5);
      const e = { T0, Tf: T0 + RS.L1 / RS.v, Th: T0 + (RS.L1 + RS.R) / RS.v, th, dir, P0, hp: P0.add(dir.scale(RS.R)), ok: T0 <= RS.tE }; row.push(e); if (e.ok) ev.push(e);
    }
    NR["row" + i] = row;
  }
  ev.sort((a, b) => a.Th - b.Th); NR.ev = ev;
  // ── 원자 확대: 톰슨 원자 / 핵이 있는 원자 ──
  NR.thom = []; NR.ruthA = [];
  for (const y of [-6, 0, 6]) {
    const c = v3(RQ.x, y, 0), s = ball(5.2, c, memMat("#ff8fb0", 0.3, "#ff6a9a"), INFO.thomson, 40); NR.thom.push(s);
    const es = []; for (let j = 0; j < 9; j++) { const d = randDir().scale(0.6 + 1.5 * rnd()); es.push(ball(0.3, c.add(v3(d.x, d.y, d.z * 0.5)), emat(COL.e), null, 10)); }
    NR.thom.push(B.Mesh.MergeMeshes(es, true, true)); NR.thom[NR.thom.length - 1].material = emat(COL.e);
    const nu = nucleus(79, 118, 0.15, c, INFO.nucAu); nu.forEach((m) => { m.material = M(m.material === M(COL.p, { e: 0.55, s: 0.4 }) ? "#ff6a4a" : "#a9b8d0", { e: 0.2, s: 0.5 }); if (glow) glow.addExcludedMesh(m); }); NR.ruthA.push(...nu);
    const hz = new Float32Array(1800 * 3), hc = new Float32Array(1800 * 4);
    for (let j = 0; j < 1800; j++) { const d = randDir(), r = 2.6 * Math.pow(rnd(), 0.45); hz.set([c.x + d.x * r, c.y + d.y * r, c.z + d.z * r], j * 3); hc.set([0.37, 0.8, 1, 1], j * 4); }
    const hp = pts(hz, hc, 0.07, 0.35); NR.haze = (NR.haze || []).concat(hp); NR.ruthA.push(hp);
    const sh = ball(5.2, c, M("#5fd0ff", { a: 0.05, e: 0.3 }), null, 32); NR.ruthA.push(sh);   // 안쪽 핵을 누를 수 있게 껍질은 누르지 않는다
  }
  NR.NC = 36; NR.tabT = []; NR.tabR = []; NR.oc = [];
  for (let i = 0; i < NR.NC; i++) { const y0 = -8.4 + i * 0.48; NR.tabT.push(trajTable(y0, "T")); NR.tabR.push(trajTable(y0, "R")); NR.oc.push(hsh(i, 9) * 5.6); }
  NR.cl = new Dyn(sphereM(8), NR.NC * 6, COL.a, INFO.alpha, emat("#ffffff"));
  for (let i = 0; i < NR.NC * 6; i++) NR.cl.setCol(i, rgbOf(i % 6 ? "#c99a2e" : COL.a)); NR.cl.flush(true);
  tag("톰슨 원자: (+)전하가 고르게 퍼진 공", () => (TL.t < 7.2 ? v3(RQ.x, -9.3, 0) : null), "dim");
  tag("α 입자 다발 →", v3(RQ.x - 12, 9.4, 0), "dim");
  tag(H`금 원자핵: 양성자 79개 + 중성자 118개`, win(23, 28, () => v3(RQ.x, 0.36, 0)), "hot");
  tag("빈 공간 (전자가 있는 영역)", win(15, 23, () => v3(RQ.x, -6 - 3.1, 0)), "dim");
  // ── 고전 원자의 붕괴 ──
  NR.cN = ball(0.42, RCL, emat(COL.p), INFO.proton);
  NR.cE = ball(0.34, RCL, emat(COL.e), INFO.electron);
  NR.trail = wtube(150, 0.05, emat("#7fd8ff"));
  NR.rings = []; for (let j = 0; j < 16; j++) NR.rings.push(wtube(73, 0.06, emat("#ffffff", 0.9)));
  tag(H`전자기파를 내며 에너지를 잃는다`, win(28, 36, () => v3(RCL.x + 6.5, RCL.y - 6.5, 0)), "dim");
  tag("붕괴!", () => (TL.t >= 28 && ((TL.t - 28) % CL.per) > CL.Tc ? v3(RCL.x, RCL.y + 1.2, 0) : null), "hot");
  // 스펙트럼 판
  const W = 1024, Hh = 330, dt = keep(new B.DynamicTexture("spec", { width: W, height: Hh }, scene, true)), cx = dt.getContext();
  cx.fillStyle = "#070b14"; cx.fillRect(0, 0, W, Hh); cx.font = "500 30px 'Noto Sans KR', sans-serif"; cx.fillStyle = "#dfe8f5";
  cx.fillText("고전 이론의 예측 — 연속 스펙트럼", 30, 44); cx.fillText("실제 수소가 내는 빛 — 선 스펙트럼 (발머 계열)", 30, 204);
  const X = (nm) => 30 + ((nm - 380) / (720 - 380)) * (W - 60);
  for (let x = 30; x < W - 30; x++) { const nm = 380 + ((x - 30) / (W - 60)) * 340; cx.fillStyle = wlHex(nm); cx.fillRect(x, 62, 1, 86); }
  cx.fillStyle = "#000"; cx.fillRect(30, 222, W - 60, 86);
  for (const nm of [656.3, 486.1, 434.0, 410.2]) { cx.fillStyle = wlHex(nm); cx.fillRect(X(nm) - 3, 222, 6, 86); cx.fillStyle = "#9fb0c8"; cx.font = "22px sans-serif"; cx.textAlign = "center"; cx.fillText(String(Math.round(nm)), X(nm) + (nm === 410.2 ? -14 : nm === 434.0 ? 14 : 0), 328); }
  cx.textAlign = "right"; cx.fillText("nm", W - 30, 328); cx.textAlign = "left";
  dt.update();
  const sm = keep(new B.StandardMaterial("specM", scene)); sm.diffuseTexture = dt; sm.emissiveTexture = dt; sm.disableLighting = true; sm.backFaceCulling = false;
  NR.spec = B.MeshBuilder.CreatePlane("spec", { width: 22, height: (22 * Hh) / W }, scene); NR.spec.position.set(RCL.x, RCL.y - 12.5, 0); NR.spec.material = sm; NR.spec.isPickable = false;
  if (glow) glow.addExcludedMesh(NR.spec);
}
function updRuth(t, dt) {
  WT += dt;
  const thom = t < 7.2; showAll(NR.thom, thom); showAll(NR.ruthA, !thom);
  const ha = 0.35 * clamp((V.Distance(camera.position, RQ) - 2) / 10, 0.12, 1); NR.haze.forEach((m) => m.setAlpha(ha));   // 핵에 다가가면 전자 구름을 옅게
  const TB = thom ? NR.tabT : NR.tabR;
  for (let i = 0; i < NR.NC; i++) {
    const s0 = (((t + NR.oc[i]) % 5.6) + 5.6) % 5.6;
    for (let j = 0; j < 6; j++) { const s = s0 - j * 0.05, id = i * 6 + j; if (s < 0) { NR.cl.hide(id); continue; } NR.cl.set(id, tabAt(TB[i], s), null, j ? 0.17 * (1 - j / 7) : 0.24); }
  }
  NR.cl.flush();
  // 실험: α 입자
  const on = t > RS.tS - 0.1 && t < RS.tE + 2.5;
  for (let i = 0; i < RS.NA; i++) {
    const row = NR["row" + i], k = Math.floor((t - RS.tS - NR.ph[i]) / RS.Tp), e = row[k];
    if (!on || !e || !e.ok) { NR.al.hide(i); continue; }
    const s = t - e.T0;
    if (s < RS.L1 / RS.v) NR.al.set(i, v3(-13.2 + RS.v * s, e.P0.y, e.P0.z), null, 0.2);
    else if (t < e.Th) NR.al.set(i, e.P0.add(e.dir.scale(RS.v * (t - e.Tf))), null, 0.2);
    else NR.al.hide(i);
  }
  NR.al.flush();
  let h = 0; NR.cnt = 0; NR.big = 0;
  for (const e of NR.ev) {
    if (e.Th > t) break; NR.cnt++; if (e.th > Math.PI / 2) NR.big++;
    const age = t - e.Th, big = e.th > Math.PI / 4;
    if (h >= 900 || (age > 1.6 && !(big && t < RS.tE + 2.5))) continue;
    NR.hit.set(h, e.hp, null, big ? 0.3 : 0.32 * (1 - age / 1.6) + 0.04); NR.hit.setCol(h, rgbOf(big ? "#ff9a4a" : "#7dffa6")); h++;
  }
  for (let j = h; j < 900; j++) NR.hit.hide(j);
  NR.hit.flush(true);
  // 붕괴
  const s = t < 28 ? 0 : (t - 28) % CL.per, sc = Math.min(s, CL.Tc), pe = clP(sc);
  NR.cE.position.copyFrom(pe); NR.cE.setEnabled(s < CL.Tc + 0.05);
  NR.cN.scaling.setAll(s > CL.Tc ? 1 + 2.5 * Math.exp(-(s - CL.Tc) * 4) : 1);
  setTube(NR.trail, (i, p, n) => p.copyFrom(clP(sc - (n - 1 - i) * 0.014)));
  NR.rings.forEach((m, j) => {
    const sj = j * CL.gap, rho = CL.c * (s - sj);
    if (t < 28 || sj > CL.Tc || rho <= 0.05 || rho > 19) { m.setEnabled(false); return; }
    const ratio = 1 / Math.sqrt(Math.max(0.02, 1 - sj / CL.Tc)), nm = 700 / ratio, c = wl2rgb(nm);
    m.material.emissiveColor.set(c[0], c[1], c[2]); m.material.alpha = 0.9 * (1 - rho / 19); m.setEnabled(true);
    setTube(m, (i, p, n) => { const f = (i / (n - 1)) * 2 * Math.PI; p.set(RCL.x + rho * Math.cos(f), RCL.y + rho * Math.sin(f), 0); });
  });
  const sa = smooth(36, 37.2, t); NR.spec.setEnabled(sa > 0.01); NR.spec.material.alpha = sa;
}
function graphRuth(t, i) {
  const cv = $("graph"); if (!cv) return; const g = cv.getContext("2d"), W = cv.width, Hh = cv.height; g.clearRect(0, 0, W, Hh);
  const L = 70, R = W - 16, T = 96, Bm = Hh - 58, F = "'Noto Sans KR', sans-serif";
  if (i < 4) {
    const A = axes(g, W, Hh, L, R, T, Bm, 0, 180, 1, 5.6, [[0, "0°"], [45, "45°"], [90, "90°"], [135, "135°"], [180, "180°"]], [[1, "10"], [2, "10²"], [3, "10³"], [4, "10⁴"], [5, "10⁵"]], "산란각 θ", null);
    g.save(); g.beginPath(); g.rect(L, T, R - L, Bm - T); g.clip();
    curve(g, (x) => Math.log10(31 / Math.pow(Math.sin((x * Math.PI) / 360), 4)), 6, 179, A.X, A.Y, "#7fe7ff", 3);
    g.setLineDash([8, 6]); curve(g, (x) => 5.5 - (x / 3.2) ** 2, 0, 15, A.X, A.Y, "#ff8a7a", 3); g.setLineDash([]);
    g.restore();
    for (const [a, n] of GM) { g.fillStyle = "#ffd24a"; g.beginPath(); g.arc(A.X(a), A.Y(Math.log10(n)), 6, 0, 2 * Math.PI); g.fill(); }
    g.font = `20px ${F}`;
    g.fillStyle = "#ffd24a"; g.fillText("● 가이거–마스든 측정값 (1913, 금박)", 14, 26);
    g.fillStyle = "#7fe7ff"; g.fillText("━ 러더포드 식  N ∝ 1/sin⁴(θ/2)", 14, 52);
    g.fillStyle = "#ff8a7a"; g.fillText("┅ 톰슨 모형: 큰 각은 거의 0", 14, 78);
    g.fillStyle = "#7c8ea4"; g.textAlign = "right"; g.fillText("섬광 수 (로그 눈금)", R, 78); g.textAlign = "left";
  } else {
    const A = axes(g, W, Hh, L + 30, R - 30, T, Bm, 0, 1, 0, 1.05, [[0, "0"], [0.5, "0.8×10⁻¹¹"], [1, "1.6×10⁻¹¹ s"]], [[0, "0"], [0.5, "0.026"], [1, "0.053"]], "시간", null);
    curve(g, (x) => Math.cbrt(Math.max(0, 1 - x)), 0, 1, A.X, A.Y, "#7fe7ff", 3.5, 400);
    const s = t < 28 ? 0 : Math.min((t - 28) % CL.per, CL.Tc) / CL.Tc;
    g.fillStyle = "#fff"; g.beginPath(); g.arc(A.X(s), A.Y(Math.cbrt(1 - s)), 7, 0, 2 * Math.PI); g.fill();
    g.font = `20px ${F}`; g.fillStyle = "#7fe7ff"; g.fillText("고전 전자기학으로 계산한", 14, 30); g.fillText("수소 전자의 궤도 반지름 (nm)", 14, 56);
  }
}

// ═════════════════════════ ③ 보어 모형 ═════════════════════════
const NB = {};
const BR = (n) => 0.5 * n * n, EN = (n) => (n >= 99 ? 0 : -13.6 / (n * n)), omega = (n) => (n >= 99 ? 0 : 6 / (n * n * n));
const lamNm = (hi, lo) => 1239.84 / (EN(hi) - EN(lo));
const SERIES = (nf) => (nf === 1 ? "라이먼 계열 (자외선)" : nf === 2 ? "발머 계열 (가시광선)" : nf === 3 ? "파셴 계열 (적외선)" : nf === 4 ? "브래킷 계열 (적외선)" : "적외선");
const EVB = [{ t: 8, a: 1, b: 3 }, { t: 13, a: 3, b: 2 }, { t: 15.5, a: 2, b: 4 }, { t: 17, a: 4, b: 2 }, { t: 19, a: 2, b: 5 }, { t: 20.5, a: 5, b: 2 }, { t: 22.5, a: 2, b: 6 }, { t: 24, a: 6, b: 2 },
  { t: 27, a: 2, b: 1 }, { t: 29, a: 1, b: 4 }, { t: 30.5, a: 4, b: 3 }, { t: 32, a: 3, b: 1 }, { t: 35.5, a: 1, b: 99 }, { t: 38, a: 99, b: 2 }, { t: 39.5, a: 2, b: 1 }];
EVB.forEach((e) => { e.abs = e.b > e.a; e.nm = e.abs ? (e.b >= 99 ? 80 : lamNm(e.b, e.a)) : lamNm(e.a, e.b); });
const HE_LINES = [[667.8, "#d0362e"], [587.6, "#ffd23a"], [501.6, "#3af08a"], [492.2, "#36e0c0"], [471.3, "#3a9cff"], [447.1, "#5a62ff"], [402.6, "#8a4cff"]];
const ST_B = [
  { n: "정해진 궤도만 허용된다", t0: 0, t1: 6, d: H`보어의 가정 ①: 전자는 각운동량이 $mvr = n\dfrac{h}{2\pi}$ 인 궤도에서만 돌고, 이때는 빛을 내지 않는다. 궤도 반지름은 $r_n = n^2 a_0$ 이다.` },
  { n: "빛을 흡수해 들뜬다", t0: 6, t1: 12, d: H`보어의 가정 ②: 전자는 궤도 사이를 <b>건너뛸 때만</b> 빛을 흡수하거나 낸다. 에너지 차이 $E_3 - E_1 = 12.1\,\text{eV}$ 에 꼭 맞는 빛만 흡수해 $n=1$ 에서 $n=3$ 으로 올라간다.` },
  { n: "발머 계열 — 눈에 보이는 선", t0: 12, t1: 26, d: H`들뜬 전자가 $n=2$ 로 떨어질 때 내는 빛이 <b>가시광선</b>이다: $656, 486, 434, 410\,\text{nm}$. 빛의 에너지 $hf = E_{n_i} - E_{n_f}$ 가 정해져 있으니 <b>선 스펙트럼</b>이 된다.` },
  { n: "라이먼·파셴 계열", t0: 26, t1: 34, d: H`$n=1$ 로 떨어지면 에너지 차이가 커서 <b>자외선</b>(라이먼 계열), $n=3$ 으로 떨어지면 작아서 <b>적외선</b>(파셴 계열)이 나온다. 모두 보어의 식 하나로 계산된다.` },
  { n: "이온화와 재결합", t0: 34, t1: 40, d: H`$13.6\,\text{eV}$ 보다 큰 에너지를 받으면 전자가 원자를 떠난다(<b>이온화</b>). 실제로 잰 수소의 이온화 에너지도 $13.6\,\text{eV}$ 이다. 전자가 다시 붙잡히면 그 차이만큼 빛을 낸다.` },
  { n: "한계: 전자가 둘이면?", t0: 40, t1: 47, d: H`헬륨처럼 전자가 둘 이상인 원자는 보어 모형으로 스펙트럼을 맞게 계산할 수 없다. 정밀하게 보면 한 선이 여러 개로 갈라지는 것(미세 구조, 자기장 속의 제이만 효과)과 선의 밝기 차이도 설명하지 못한다. 왜 그 궤도만 허용되는지도 <b>가정</b>일 뿐이다.` }];
const HEC = v3(70, 0, 0);
const CAM_B = [[v3(0, 0, 0), 46, -Math.PI / 2, 1.28], [v3(0, 0, 0), 22, -Math.PI / 2, 1.35], [v3(0, 0, 0), 46, -Math.PI / 2, 1.3], [v3(0, 0, 0), 34, -Math.PI / 2, 1.33], [v3(0, 0, 0), 56, -Math.PI / 2, 1.3], [HEC.clone(), 15, -Math.PI / 2 - 0.2, 1.3]];
function bohrState(t) {
  let n = 1, ang = 0, last = 0, ev = null;
  for (const e of EVB) { if (e.t > t) break; ang += omega(n) * (e.t - last); last = e.t; n = e.b; ev = e; }
  return { n, ang: ang + omega(n) * (t - last), ev };
}
function buildBohr() {
  sweep();
  NB.nuc = ball(0.6, V.Zero(), emat(COL.p), INFO.proton);
  NB.rings = [1, 2, 3, 4, 5, 6].map((n) => { const m = ring(BR(n), V.Zero(), emat("#4a6699"), 0.04, INFO.orbit); m.metadata.info = INFO.orbit + H` 이 궤도는 $n=${n}$, $r = ${n * n}a_0$, $E = ${EN(n).toFixed(2)}\,\text{eV}$.`; return m; });
  [1, 2, 3, 4, 5, 6].forEach((n) => tag(H`$n=${n}$`, () => (TL.t < 40 || NB.man ? v3((BR(n) + 0.55) * Math.cos(-0.5), (BR(n) + 0.55) * Math.sin(-0.5), 0) : null), "dim val"));
  NB.e = ball(0.5, V.Zero(), emat(COL.e), INFO.electron);
  NB.flash = ball(1.6, V.Zero(), emat("#ffffff", 0.6)); NB.flash.setEnabled(false);
  NB.ph = EVB.map((e) => new Photon(e.nm, 6, 0.42));
  EVB.forEach((e, k) => tag(H`$\lambda = ${Math.round(e.nm)}\,\text{nm}$ ${e.nm < 380 ? "자외선" : e.nm > 750 ? "적외선" : ""}`, () => NB.tagPos[k], e.nm < 380 ? "dim" : e.nm > 750 ? "dim" : "hot"));
  NB.tagPos = EVB.map(() => null);
  NB.mph = null; NB.manTag = tag("", () => NB.manPos, "hot");
  // 헬륨(한계)
  nucleus(2, 2, 0.32, HEC, INFO.nucHe);
  NB.he = [ball(0.42, HEC, emat(COL.e), INFO.electron), ball(0.42, HEC, emat(COL.e), INFO.electron)];
  NB.heT = [wtube(90, 0.03, emat("#3c6aa0")), wtube(90, 0.03, emat("#3c6aa0"))];
  tag(H`헬륨: 전자 2개가 서로 밀어낸다 → 보어 모형으로는 계산이 맞지 않는다`, win(40, 47, () => HEC.add(v3(0, -4.4, 0))), "dim");
  NB.man = null;
}
const hePos = (k, w) => { const a = k ? -w * 1.55 + Math.PI + 0.6 * Math.sin(1.1 * w) : w * 1.7, r = 1.8 + 0.5 * Math.sin(2.3 * w + k * 1.7); return HEC.add(v3(r * Math.cos(a), r * Math.sin(a), 0.4 * Math.sin(w + k))); };
function photonAt(e, ph, t, pTgt) {   // 흡수: 밖에서 날아와 t=e.t 에 도착, 방출: t=e.t 에 떠나 밖으로
  const r = Math.max(0.6, pTgt.length()), d = pTgt.scale(1 / r);
  if (e.abs) { if (t < e.t - 1.6 || t >= e.t) return null; const head = pTgt.add(d.scale(9 * (e.t - t))); ph.place(head, d.scale(-1)); return head; }
  if (t < e.t || t > e.t + 2.4) return null; const head = pTgt.add(d.scale(9 * (t - e.t))); ph.place(head, d); return head;
}
function updBohr(t, dt) {
  WT += dt;
  if (TL.playing && NB.man) { NB.man = null; if (NB.mph) { NB.mph.m.dispose(); NB.mph = null; } NB.manPos = null; }
  let n, ang, epos;
  if (NB.man) {
    const m = NB.man; m.w += dt; m.ang += omega(m.w < 0.9 ? m.ni : m.nf) * dt;
    n = m.w < 0.9 ? m.ni : m.nf; ang = m.ang; epos = v3(BR(n) * Math.cos(ang), BR(n) * Math.sin(ang), 0);
    NB.ph.forEach((p) => p.hide()); NB.tagPos.fill(null);
    if (m.w >= 0.9 && m.w < 3.3) { const p0 = m.p0 || (m.p0 = v3(BR(m.ni) * Math.cos(ang), BR(m.ni) * Math.sin(ang), 0)), d = p0.normalizeToNew(); const head = p0.add(d.scale(9 * (m.w - 0.9))); NB.mph.place(head, d); NB.manPos = head; } else { NB.mph.hide(); NB.manPos = null; }
    NB.flash.setEnabled(Math.abs(m.w - 0.9) < 0.15); NB.flash.position.copyFrom(epos);
    graphBohr(t, stageIdx(t));
  } else {
    const st = bohrState(t); n = st.n; ang = st.ang;
    if (n < 99) epos = v3(BR(n) * Math.cos(ang), BR(n) * Math.sin(ang), 0);
    else {
      const e = st.ev; const out = v3(Math.cos(ang), Math.sin(ang), 0);
      if (t < e.t + 3) epos = out.scale(0.5 + 12 * (t - e.t)); else if (t > 37) epos = v3(-Math.cos(ang), -Math.sin(ang), 0).scale(BR(2) + 28 * (38 - t)); else epos = null;
    }
    // 빛알
    EVB.forEach((e, k) => {
      const before = bohrState(e.t - 1e-4), from = before.n < 99 ? v3(BR(before.n) * Math.cos(before.ang), BR(before.n) * Math.sin(before.ang), 0) : v3(-Math.cos(before.ang), -Math.sin(before.ang), 0).scale(BR(2));
      const tgt = e.a >= 99 ? v3(-Math.cos(before.ang), -Math.sin(before.ang), 0).scale(BR(2)) : from;
      const head = Math.abs(t - e.t) < 2.5 ? photonAt(e, NB.ph[k], t, tgt) : null;
      if (!head) NB.ph[k].hide(); NB.tagPos[k] = head ? head.add(v3(0, 0.9, 0)) : null;
    });
    let fl = false; for (const e of EVB) if (Math.abs(t - e.t) < 0.12) fl = true;
    NB.flash.setEnabled(fl && !!epos); if (epos) NB.flash.position.copyFrom(epos);
  }
  NB.e.setEnabled(!!epos && !(t >= 40 && !NB.man)); if (epos) NB.e.position.copyFrom(epos);
  const hide = t >= 40 && !NB.man;
  NB.rings.forEach((m, k) => { m.material.emissiveColor = C3.FromHexString(k + 1 === n && !hide ? "#a8d0ff" : "#3d5a8c"); m.setEnabled(!hide); });
  NB.nuc.setEnabled(!hide);
  // 헬륨
  NB.he.forEach((m, k) => m.position.copyFrom(hePos(k, WT)));
  NB.heT.forEach((m, k) => setTube(m, (i, p, nn) => p.copyFrom(hePos(k, WT - (nn - 1 - i) * 0.025))));
}
function graphBohr(t, i) {
  const cv = $("graph"); if (!cv) return; const g = cv.getContext("2d"), W = cv.width, Hh = cv.height; g.clearRect(0, 0, W, Hh);
  const F = "'Noto Sans KR', sans-serif"; g.font = `19px ${F}`;
  if (i === 5 && !NB.man) {   // 수소 vs 헬륨, 미세 구조
    const X = (nm) => 14 + ((nm - 380) / (720 - 380)) * (W - 28);
    const strip = (y, lines, label) => { g.fillStyle = "#dfe8f5"; g.fillText(label, 14, y - 10); g.fillStyle = "#000"; g.fillRect(14, y, W - 28, 60); for (const [nm, c] of lines) { g.fillStyle = c; g.fillRect(X(nm) - 2.5, y, 5, 60); } };
    strip(46, [656.3, 486.1, 434.0, 410.2].map((nm) => [nm, wlHex(nm)]), "수소: 보어 모형의 계산 = 측정");
    for (const nm of [656.3, 486.1, 434.0, 410.2]) { g.fillStyle = "#7fe7ff"; g.fillText("▲", X(nm) - 8, 128); }
    strip(190, HE_LINES, "헬륨: 측정한 선 — 보어 모형으로는 못 맞춘다");
    g.fillStyle = "#ff8a7a"; g.font = `700 24px ${F}`; g.fillText("?   ?   ?", W / 2 - 40, 284);
    g.font = `19px ${F}`; g.fillStyle = "#dfe8f5"; g.fillText("수소 Hα 선(656 nm)을 아주 정밀하게 보면", 14, 350);
    const cx = W / 2, Y0 = 364; g.fillStyle = "#000"; g.fillRect(14, Y0, W - 28, 60);
    [[-0.9, 1], [-0.5, 0.55], [0.35, 0.8], [0.75, 0.4]].forEach(([dx, a]) => { g.fillStyle = `rgba(255,60,50,${a})`; g.fillRect(cx + dx * 110 - 2.5, Y0, 5, 60); });
    g.fillStyle = "#9fb0c8"; g.fillText("가까이 붙은 여러 선(미세 구조)", 14, 452); g.fillText("— 보어 모형으로는 선 하나", 14, 478);
    return;
  }
  const L = 120, R = 320, T = 24, Bm = 330, Emin = -14.6, Y = (E) => T + ((0.8 - E) / (0.8 - Emin)) * (Bm - T);
  for (const n of [1, 2, 3, 4, 5, 6, 99]) {
    const y = Y(EN(n)); g.strokeStyle = n === 99 ? "rgba(255,255,255,.5)" : "#5d7fb3"; g.lineWidth = 2; g.setLineDash(n === 99 ? [6, 5] : []); g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#a9b9cc"; g.textAlign = "right";
    if (n === 99) g.fillText("∞  0 eV", L - 6, y - 2); else if (n <= 2) g.fillText(`n=${n} ${EN(n).toFixed(1)}`, L - 6, y + 6); else if (n === 3) g.fillText("n=3 −1.5", L - 6, y + 14);
    g.textAlign = "left";
  }
  const done = NB.man ? [] : EVB.filter((e) => e.t <= t + 1e-6 && !e.abs && e.a < 99);
  if (NB.man && NB.man.w >= 0.9) done.push({ a: NB.man.ni, b: NB.man.nf, nm: lamNm(NB.man.ni, NB.man.nf), man: true });
  const col = { 1: 0, 2: 0, 3: 0, 4: 0 }, x0 = { 1: L + 12, 2: L + 74, 3: L + 150, 4: L + 186 };
  for (const e of done) {
    const k = Math.min(e.b, 4), x = x0[k] + col[k]++ * 13, y1 = Y(EN(e.a)), y2 = Y(EN(e.b));
    g.strokeStyle = wlHex(e.nm); g.fillStyle = wlHex(e.nm); g.lineWidth = e.man ? 5 : 3; g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y2 - 8); g.stroke();
    g.beginPath(); g.moveTo(x - 6, y2 - 11); g.lineTo(x + 6, y2 - 11); g.lineTo(x, y2); g.fill();
  }
  g.fillStyle = "#a9b9cc"; g.font = `16px ${F}`; g.fillText("라이먼", x0[1] - 10, Bm + 22); g.fillText("발머", x0[2], Bm + 22); g.fillText("파셴", x0[3], Bm + 22);
  const st = NB.man ? { n: NB.man.w < 0.9 ? NB.man.ni : NB.man.nf } : bohrState(t);
  g.font = `18px ${F}`; g.fillStyle = "#fff"; g.fillText("지금 전자", R + 18, 46);
  g.font = `700 26px ${F}`; g.fillStyle = "#7fe7ff"; g.fillText(st.n >= 99 ? "n = ∞" : `n = ${st.n}`, R + 18, 82);
  g.font = `17px ${F}`; g.fillStyle = "#a9b9cc";
  if (st.n < 99) { g.fillText(`E = ${EN(st.n).toFixed(2)} eV`, R + 18, 112); g.fillText(`r = ${st.n * st.n} a₀`, R + 18, 138); g.fillText(`  = ${(0.0529 * st.n * st.n).toFixed(3)} nm`, R + 18, 162); } else g.fillText("이온화", R + 18, 112);
  const strips = [["자외선 · 라이먼", 90, 380], ["가시광선 · 발머", 380, 720], ["적외선 · 파셴", 800, 1900]], SY = 392;
  const all = NB.man ? done : EVB.filter((e) => e.t <= t + 1e-6 && !e.abs);
  strips.forEach(([name, a, b], k) => {
    const y = SY + k * 72, x1 = 14, x2 = W - 14, X = (nm) => x1 + ((nm - a) / (b - a)) * (x2 - x1);
    g.fillStyle = "#dfe8f5"; g.font = `16px ${F}`; g.fillText(`${name}  ${a}–${b} nm`, x1, y - 7);
    if (k === 1) { for (let x = x1; x < x2; x++) { const nm = a + ((x - x1) / (x2 - x1)) * (b - a), c = wl2rgb(nm); g.fillStyle = `rgba(${c.map((v) => Math.round(v * 255)).join(",")},0.18)`; g.fillRect(x, y, 1, 34); } }
    else { g.fillStyle = "#0b1120"; g.fillRect(x1, y, x2 - x1, 34); }
    g.strokeStyle = "rgba(255,255,255,.15)"; g.strokeRect(x1, y, x2 - x1, 34);
    for (const e of all) { if (e.nm < a || e.nm > b) continue; const x = X(e.nm); g.fillStyle = wlHex(e.nm); g.fillRect(x - 2, y, 4, 34); g.fillStyle = "#a9b9cc"; g.font = "14px sans-serif"; g.textAlign = "center"; g.fillText(Math.round(e.nm), x, y + 50); g.textAlign = "left"; }
  });
}
function bindBohr() {
  const out = $("manOut"); let ni = 3, nf = 2;
  const sync = () => {
    $("panel").querySelectorAll("[data-ni]").forEach((b) => b.classList.toggle("on", +b.dataset.ni === ni));
    $("panel").querySelectorAll("[data-nf]").forEach((b) => { b.classList.toggle("on", +b.dataset.nf === nf); b.disabled = +b.dataset.nf >= ni; });
    const nm = lamNm(ni, nf);
    out.innerHTML = H`$\lambda = \dfrac{hc}{E_{${ni}} - E_{${nf}}} = \dfrac{1240\,\text{eV}\cdot\text{nm}}{${(EN(ni) - EN(nf)).toFixed(2)}\,\text{eV}} \approx ${nm.toFixed(1)}\,\text{nm}$<br>` + `<b style="color:${wlHex(nm)}">${SERIES(nf)}</b>`;
  };
  $("panel").querySelectorAll("[data-ni]").forEach((b) => (b.onclick = () => { ni = +b.dataset.ni; if (nf >= ni) nf = ni - 1; sync(); }));
  $("panel").querySelectorAll("[data-nf]").forEach((b) => (b.onclick = () => { nf = +b.dataset.nf; sync(); }));
  $("manGo").onclick = () => {
    setPlay(false); if (TL.t >= 40) { TL.t = 26; lastT = -1; }
    if (NB.mph) NB.mph.m.dispose(); NB.mph = new Photon(lamNm(ni, nf), 6, 0.42);
    NB.manTag.el.innerHTML = H`$\lambda \approx ${Math.round(lamNm(ni, nf))}\,\text{nm}$`; math(NB.manTag.el);
    NB.man = { ni, nf, w: 0, ang: 0.6 }; camTo(V.Zero(), Math.max(22, BR(ni) * 2.6 + 8), -Math.PI / 2, 1.3);
  };
  sync();
}

// ═════════════════════════ ④ 드브로이 물질파 ═════════════════════════
const NW = {};
const DS = v3(70, 0, 0), WR = 6;
const DSP = { d: 3, a: 0.5, lam: 0.6, L: 14, v: 3, N: 3200 };
const ST_W = [
  { n: "전자도 파동이다 (1924)", t0: 0, t1: 6, d: H`드브로이: 빛이 입자처럼 행동하듯, 전자 같은 입자도 <b>파동</b>처럼 행동한다. 파장은 $\lambda = \dfrac{h}{mv}$ — 빠를수록(운동량이 클수록) 파장이 짧다.` },
  { n: "궤도에 꼭 맞는 파동", t0: 6, t1: 13, d: H`원 궤도를 따라 도는 전자의 파동이 한 바퀴 돌아 <b>제자리에서 맞물리려면</b> 둘레가 파장의 정수 배여야 한다: $2\pi r = n\lambda$. 그러면 파동이 사라지지 않는 <b>정상파</b>가 된다.` },
  { n: "맞지 않으면 사라진다", t0: 13, t1: 20, d: H`둘레가 파장의 정수 배가 아니면($n = 4.3$) 한 바퀴 돌 때마다 어긋난 파동이 겹치면서 서로 <b>상쇄</b>되어 사라진다. 그래서 아무 궤도나 있을 수 없다.` },
  { n: "보어의 궤도 = 정상파", t0: 20, t1: 27, d: H`$2\pi r = n\lambda$ 에 $\lambda = \dfrac{h}{mv}$ 를 넣으면 $mvr = n\dfrac{h}{2\pi}$ — 보어가 <b>가정</b>했던 양자 조건이 저절로 나온다. $n$번째 궤도에는 파장이 $n$개 들어간다.` },
  { n: "증거: 전자의 간섭 (1927)", t0: 27, t1: 36, d: H`전자를 두 틈(이중 슬릿)이나 결정에 쏘면 빛처럼 <b>간섭 무늬</b>가 생긴다. 전자는 화면에 한 점씩 도착하지만, 많이 모이면 밝고 어두운 줄무늬가 드러난다(데이비슨–거머, G. P. 톰슨, 1927).` },
  { n: "한계: 원 궤도라는 그림", t0: 36, t1: 42, d: H`물질파는 양자 조건의 이유를 주었지만 여전히 전자가 <b>평평한 원 궤도</b>를 돈다고 보았다. 실제 원자는 3차원이고, 전자의 위치와 운동량을 동시에 정할 수 없다 → 파동 방정식(슈뢰딩거)과 <b>전자 구름</b>.` }];
const CAM_W = [[v3(0, 0, 0), 36, -Math.PI / 2, 1.4], [v3(0, 0, 0), 21, -Math.PI / 2, 1.2], [v3(0, 0, 0), 21, -Math.PI / 2, 1.2], [v3(0, 0, 0), 42, -Math.PI / 2, 1.25], [DS.add(v3(-1.5, 0, 0)), 37, -Math.PI / 2 - 0.4, 1.25], [v3(0, 0, 0), 9.5, -Math.PI / 2, 1.3]];
const ringSum = (n, f, K) => { let s = 0; for (let k = 0; k < K; k++) s += Math.sin(n * (f + 2 * Math.PI * k)); return s / K; };
function dsI(y) { const k = (Math.PI * y) / (DSP.lam * DSP.L), b = k * DSP.a, s = Math.abs(b) < 1e-6 ? 1 : Math.sin(b) / b; return Math.cos(k * DSP.d) ** 2 * s * s; }
function buildWave() {
  sweep();
  NW.nuc = ball(0.5, V.Zero(), emat(COL.p), INFO.proton);
  NW.base = ring(WR, V.Zero(), emat("#2b4570"), 0.03);
  NW.main = wtube(241, 0.09, emat("#7fe7ff"));
  NW.pk = [wtube(220, 0.08, emat("#ffd24a")), wtube(220, 0.08, emat("#7fe7ff"))];
  tag("느린 전자: 파장이 길다", wwin(0, 6, () => v3(-12, 6.2, 0)), "dim"); tag("빠른 전자: 파장이 짧다", wwin(0, 6, () => v3(-12, -3.6, 0)), "dim");
  tag(H`$2\pi r = 4\lambda$ ✔`, wwin(6, 13, () => v3(0, -WR - 2.0, 0)), "hot");
  NW.kTag = tag("", wwin(13, 20, () => v3(0, -WR - 2.0, 0)), "hot");
  NW.rn = [1, 2, 3, 4].map((n) => ({ n, r: 0.9 * n * n, m: wtube(Math.max(121, 60 * n + 1), 0.07, emat(["#ffd24a", "#7fe7ff", "#9dff8a", "#ff9ad2"][n - 1])), b: ring(0.9 * n * n, V.Zero(), emat("#26406a"), 0.02) }));
  NW.rn.forEach((o) => tag(H`$n=${o.n}$`, wwin(20, 27, () => v3(o.r * 0.72 + 0.3, o.r * 0.72 + 0.3, 0)), "val"));
  // 이중 슬릿
  const gun = B.MeshBuilder.CreateBox("gun", { width: 2.4, height: 1.6, depth: 1.6 }, scene); gun.position.copyFrom(DS.add(v3(-15, 0, 0))); gun.material = M("#5b6577", { e: 0.2 }); gun.metadata = { info: INFO.gun };
  for (const [y0, y1] of [[-7.5, -1.75], [-1.25, 1.25], [1.75, 7.5]]) { const b = B.MeshBuilder.CreateBox("bar", { width: 0.3, height: y1 - y0, depth: 3 }, scene); b.position.copyFrom(DS.add(v3(0, (y0 + y1) / 2, 0))); b.material = M("#6c7891", { e: 0.2 }); b.metadata = { info: INFO.slit }; }
  const sc = B.MeshBuilder.CreatePlane("dscr", { width: 3, height: 15 }, scene); sc.rotation.y = Math.PI / 2; sc.position.copyFrom(DS.add(v3(DSP.L + 0.05, 0, 0))); sc.material = M("#0d1626", { e: 0.2 }); sc.metadata = { info: INFO.dscreen };
  const P = new Float32Array(DSP.N * 3), Cc = new Float32Array(DSP.N * 4); let i = 0;
  while (i < DSP.N) { const y = (rnd() - 0.5) * 14.4; if (rnd() > dsI(y)) continue; P.set([DS.x + DSP.L - 0.04, y, (rnd() - 0.5) * 2.6], i * 3); Cc.set([0.5, 0.9, 1, 1], i * 3 + i); i++; }
  for (let j = 0; j < DSP.N; j++) Cc.set([0.5, 0.92, 1, 1], j * 4);
  NW.dots = pts(P, Cc, 0.12, 0.9); NW.dotsY = []; for (let j = 0; j < DSP.N; j++) NW.dotsY.push(P[j * 3 + 1]);
  NW.newest = ball(0.36, DS, emat("#ffffff"));
  const wm = new B.ShaderMaterial("dsw", scene, "dsw", { attributes: ["position"], uniforms: ["worldViewProjection", "t"], needAlphaBlending: true });
  wm.alphaMode = B.Engine.ALPHA_ADD; wm.backFaceCulling = false; wm.disableDepthWrite = true; keep(wm);
  NW.wv = B.MeshBuilder.CreatePlane("dswP", { width: 28, height: 15 }, scene); NW.wv.position.copyFrom(DS); NW.wv.material = wm; NW.wv.isPickable = false; if (glow) glow.addExcludedMesh(NW.wv);
  tag("전자총", DS.add(v3(-15, 1.6, 0)), "dim"); tag("이중 슬릿", DS.add(v3(0, 8.2, 0)), "dim"); tag("화면: 전자가 도착한 점", DS.add(v3(DSP.L, 8.2, 0)), "dim");
  // 한계: 1s 전자 구름
  NW.cloud = cloud("1s", 9000, 0.9, V.Zero(), { alpha: 0.55, size: 0.06 });
  NW.n1 = wtube(121, 0.06, emat("#ffd24a"));
  NW.man = null;
}
B.Effect.ShadersStore.dswVertexShader = `precision highp float;
attribute vec3 position; uniform mat4 worldViewProjection; varying vec2 vP;
void main() { vP = position.xy; gl_Position = worldViewProjection * vec4(position, 1.0); }`;
B.Effect.ShadersStore.dswFragmentShader = `precision highp float;
varying vec2 vP; uniform float t;
void main() {
  float k = 10.472, w = k * 3.0, v;   // 파장 0.6, 속력 3
  if (vP.x < 0.0) { if (vP.x < -13.5) discard; v = cos(k * vP.x - w * t) * smoothstep(2.4, 1.8, abs(vP.y)); }
  else { if (vP.x > 13.95) discard; float r1 = length(vP - vec2(0.0, 1.5)), r2 = length(vP - vec2(0.0, -1.5)); v = 0.5 * (cos(k * r1 - w * t) + cos(k * r2 - w * t)) * min(1.0, 2.0 / sqrt(r1 + 0.4)); }
  float b = max(v, 0.0); b *= b;
  gl_FragColor = vec4(vec3(0.35, 0.85, 1.0), b * 0.5);
}`;
function wavePacket(m, y, head, lam, L) { setTube(m, (i, p, n) => { const u = i / (n - 1), x = head - L + u * L, env = Math.exp(-(((u - 0.5) / 0.22) ** 2)); p.set(x, y + 1.1 * env * Math.sin((2 * Math.PI * (x - head)) / lam), 0); }); }
function ringWave(m, c, R, n, A, ph, K = 1, laps = 1) { setTube(m, (i, p, nn) => { const f = ((i / (nn - 1)) * 2 * Math.PI) * laps, rr2 = R + A * ringSum(n, f, K) * Math.cos(ph); p.set(c.x + rr2 * Math.cos(f), c.y + rr2 * Math.sin(f), 0); }); }
function updWave(t, dt) {
  WT += dt;
  if (TL.playing && NW.man != null) NW.man = null;
  const st = stageIdx(t), man = NW.man != null;
  const showMain = man || st === 1 || st === 2;
  NW.main.setEnabled(showMain); NW.base.setEnabled(showMain || st === 0); NW.nuc.setEnabled(st !== 4 || man);
  if (man) ringWave(NW.main, V.Zero(), WR, NW.man, 0.8, WT * 3, 10);
  else if (st === 1) ringWave(NW.main, V.Zero(), WR, 4, 0.8, WT * 3);
  else if (st === 2) { const K = 1 + Math.floor(smooth(13.6, 19, t) * 11); ringWave(NW.main, V.Zero(), WR, 4.3, 0.8, WT * 3, K); if (K !== NW.lastK) { NW.lastK = K; NW.kTag.el.textContent = `${K}바퀴 겹침 → 진폭 ${(Math.abs(ringSum(4.3, Math.PI / 8.6, K)) * 100).toFixed(0)}%`; } }
  const p0 = !man && st === 0; NW.pk.forEach((m) => m.setEnabled(p0)); NW.base.setEnabled(showMain);
  if (p0) { wavePacket(NW.pk[0], 3.6, -20 + ((t * 4) % 40), 2.4, 9); wavePacket(NW.pk[1], -1.2, -20 + ((t * 10.7) % 40), 0.9, 6); }
  const s3 = !man && st === 3; NW.rn.forEach((o) => { o.m.setEnabled(s3); o.b.setEnabled(s3); if (s3) ringWave(o.m, V.Zero(), o.r, o.n, 0.22 + 0.12 * o.n, WT * (4 / o.n)); });
  // 이중 슬릿
  const k = DSP.N * Math.pow(smooth(27.6, 35.6, t), 1.4); NW.dots.setCount(k); NW.newest.setEnabled(k > 1 && k < DSP.N - 1);
  if (k > 1) { const j = Math.floor(k) - 1; NW.newest.position.set(NW.dots._pos[j * 3], NW.dots._pos[j * 3 + 1], NW.dots._pos[j * 3 + 2]); }
  NW.wv.setEnabled(st === 4 && !man); if (st === 4) NW.wv.material.setFloat("t", WT);   // 전자의 파동: 두 슬릿에서 퍼져 겹친다
  // 한계
  const s5 = !man && st === 5; NW.cloud.setEnabled(s5); NW.n1.setEnabled(s5);
  if (s5) { const a = smooth(36.5, 40.5, t); NW.cloud.setCount(9000 * a); NW.n1.material.alpha = 1 - a * 0.85; ringWave(NW.n1, V.Zero(), 0.9, 1, 0.18, WT * 4); }
  if (man) graphWave(t, st);
}
function graphWave(t, i) {
  const cv = $("graph"); if (!cv) return; const g = cv.getContext("2d"), W = cv.width, Hh = cv.height; g.clearRect(0, 0, W, Hh);
  const L = 64, R = W - 16, T = 78, Bm = Hh - 58, F = "'Noto Sans KR', sans-serif"; g.font = `19px ${F}`;
  if (NW.man == null && i === 0) {
    const A = axes(g, W, Hh, L, R, T, Bm, 0.5, 10, 0, 1.6, [[1, "1"], [2.2, "2.2"], [5, "5"], [10, "10"]], [[0, "0"], [0.4, "0.4"], [0.8, "0.8"], [1.2, "1.2"]], "속력 (×10⁶ m/s)", null);
    curve(g, (v) => 0.727 / v, 0.5, 10, A.X, A.Y, "#7fe7ff", 3.5);
    g.fillStyle = "#ffd24a"; g.beginPath(); g.arc(A.X(2.19), A.Y(0.332), 7, 0, 2 * Math.PI); g.fill();
    g.fillText("수소 n=1 전자: λ = 0.33 nm", A.X(2.19) + 12, A.Y(0.332) - 22); g.fillText("= 궤도 둘레 2π×0.053 nm", A.X(2.19) + 12, A.Y(0.332) + 2);
    g.fillStyle = "#7fe7ff"; g.fillText("전자의 파장 λ = h/mv (nm)", 14, 30);
    return;
  }
  if (NW.man == null && i === 4) {
    const k = Math.floor(DSP.N * Math.pow(smooth(27.6, 35.6, t), 1.4)), nb = 60, cnt = new Array(nb).fill(0);
    for (let j = 0; j < k; j++) { const b = Math.floor(((NW.dotsY[j] + 7.2) / 14.4) * nb); if (b >= 0 && b < nb) cnt[b]++; }
    const mx = Math.max(10, ...cnt), A = axes(g, W, Hh, L, R, T, Bm, -7.2, 7.2, 0, 1.05, [[-7, "−7"], [0, "0"], [7, "+7"]], [[0, "0"]], "화면 위의 위치", null);
    cnt.forEach((c, b) => { const x0 = A.X(-7.2 + (b / nb) * 14.4), x1 = A.X(-7.2 + ((b + 1) / nb) * 14.4); g.fillStyle = "rgba(127,231,255,.75)"; g.fillRect(x0, A.Y(c / mx), x1 - x0 - 1, A.Y(0) - A.Y(c / mx)); });
    if (!NW.Z) { NW.Z = 0; for (let j = 0; j < 2000; j++) NW.Z += dsI(-7.2 + (14.4 * (j + 0.5)) / 2000) * (14.4 / 2000); }
    curve(g, (y) => (k * dsI(y) * (14.4 / nb)) / NW.Z / mx, -7.2, 7.2, A.X, A.Y, "#ffd24a", 3, 500);   // 도착한 수에 맞춘 기댓값
    g.fillStyle = "#fff"; g.fillText(`도착한 전자 ${k}개 (막대)`, 14, 30); g.fillStyle = "#ffd24a"; g.fillText("━ 파동으로 계산한 세기", 14, 56);
    return;
  }
  const n = NW.man != null ? NW.man : i === 2 ? 4.3 : i === 5 ? 1 : 4;
  const A = axes(g, W, Hh, L, R, T, Bm, 0, 2 * Math.PI, -1.3, 1.3, [[0, "0"], [Math.PI, "π"], [2 * Math.PI, "2π"]], [[-1, "−1"], [0, "0"], [1, "1"]], "궤도를 따라 간 각도", 0);
  curve(g, (f) => Math.sin(n * f), 0, 2 * Math.PI, A.X, A.Y, "#7fe7ff", 3.5, 400);
  g.setLineDash([9, 6]); curve(g, (f) => Math.sin(n * (f + 2 * Math.PI)), 0, 2 * Math.PI, A.X, A.Y, "#ffd24a", 3, 400); g.setLineDash([]);
  const okk = Math.abs(n - Math.round(n)) < 0.02;
  g.fillStyle = "#7fe7ff"; g.fillText("━ 첫째 바퀴", 14, 30); g.fillStyle = "#ffd24a"; g.fillText("┅ 둘째 바퀴", 140, 30);
  g.fillStyle = okk ? "#66e09a" : "#ff8a7a"; g.fillText(okk ? `n = ${Math.round(n)}: 두 바퀴가 겹친다 → 정상파` : `n = ${n.toFixed(2)}: 어긋난다 → 상쇄`, 14, 58);
}
function bindWave() {
  const sl = $("nSl"), out = $("nOut");
  const show = () => { const n = +sl.value, ok = Math.abs(n - Math.round(n)) < 0.02; out.innerHTML = H`$2\pi r = ${n.toFixed(2)}\,\lambda$ → ` + (ok ? "<b style='color:#66e09a'>맞물린다 (정상파)</b>" : "<b style='color:#ff8a7a'>어긋나 상쇄된다</b>"); };
  sl.oninput = () => { setPlay(false); NW.man = +sl.value; camTo(V.Zero(), 21, -Math.PI / 2, 1.2); show(); };
  show();
}

// ═════════════════════════ ⑤ 현대 원자 모형 ═════════════════════════
const NQ = {};
const IE = [13.6, 24.59, 5.39, 9.32, 8.3, 11.26, 14.53, 13.62, 17.42, 21.56, 5.14, 7.65, 5.99, 8.15, 10.49, 10.36, 12.97, 15.76];
const SYM = ["H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar"];
const ST_Q = [
  { n: "전자 구름 (1926)", t0: 0, t1: 7, d: H`슈뢰딩거는 전자를 파동 함수 $\psi$ 로 나타냈다. $|\psi|^2$ 은 그 자리에서 전자를 발견할 <b>확률 밀도</b>이고, 점이 빽빽할수록 전자가 발견될 가능성이 크다. 1s 전자를 발견할 확률이 가장 큰 거리는 보어 반지름 $a_0$ 와 같다.` },
  { n: "2s와 2p 오비탈", t0: 7, t1: 14, d: H`$n=2$ 에는 공 모양의 2s 하나와 아령 모양의 2p 셋($2p_x, 2p_y, 2p_z$)이 있다. 2s 안쪽에는 전자가 발견되지 않는 <b>마디</b>가 있다. 주황과 파랑은 파동 함수의 부호(위상)이다.` },
  { n: "3d 오비탈", t0: 14, t1: 21, d: H`$n=3$ 부터 d 오비탈 다섯 개가 생긴다. 모양과 방향은 다르지만 수소 원자에서는 에너지가 모두 같다 — 에너지는 주 양자수 $n$ 으로만 정해진다.` },
  { n: "양자수와 마디", t0: 21, t1: 28, d: H`오비탈은 양자수 $n, l, m_l$ 로 정해진다. 3s의 가운데 단면을 보면 둥근 마디가 $n-l-1 = 2$ 개, 3p에는 둥근 마디 1개와 평면 마디 1개가 있다. 전자에는 스핀 $m_s = \pm\tfrac{1}{2}$ 도 있다.` },
  { n: "다전자 원자와 주기율표", t0: 28, t1: 35, d: H`전자가 여러 개여도 오비탈 그림을 쓸 수 있다. 네온($1s^2 2s^2 2p^6$)처럼 전자는 에너지가 낮은 오비탈부터 채워지고(쌓음 원리), 한 오비탈에는 스핀이 반대인 전자가 2개까지만 들어간다(파울리 배타 원리). 이것이 <b>주기율표의 주기성</b>을 설명한다.` },
  { n: "측정하면 한 점, 모으면 구름", t0: 35, t1: 42, d: H`전자의 위치를 재면 매번 <b>한 점</b>에서 발견된다. 측정을 많이 모으면 전자 구름이 드러난다. 위치와 운동량은 동시에 정확히 정할 수 없다: $\Delta x\,\Delta p \ge \dfrac{\hbar}{2}$. 그래서 '궤도' 대신 '오비탈'이라 부른다.` }];
const QX2 = [-27, -9, 9, 27], QX3 = [-36, -18, 0, 18, 36];
const CAM_Q = [[v3(0, 0, 0), 17, -Math.PI / 2 - 0.3, 1.25], [v3(0, 0, 0), 62, -Math.PI / 2 - 0.1, 1.3], [v3(0, 0, 0), 78, -Math.PI / 2 - 0.1, 1.3], [v3(0, 0, 0), 46, -Math.PI / 2 - 0.25, 1.25], [v3(0, 0, 0), 21, -Math.PI / 2 - 0.3, 1.2], [v3(0, 0, 0), 15, -Math.PI / 2 - 0.3, 1.25]];
const QG = [["1s"], ["2s", "2px", "2py", "2pz"], ["3dz2", "3dxz", "3dyz", "3dxy", "3dx2y2"], ["3s", "3pz"], [], ["1s"]];
function buildQM() {
  sweep(); NQ.G = [[], [], [], [], [], []]; NQ.cache = {}; NQ.man = null;
  const nucAt = (c, k) => NQ.G[k].push(ball(0.22, c, emat(COL.p)));
  NQ.G[0].push(cloud("1s", 16000, 1.6, V.Zero(), { size: 0.07, alpha: 0.5 }), ring(1.6, V.Zero(), emat("#ffd24a", 0.75), 0.025)); nucAt(V.Zero(), 0);
  tag(H`보어 반지름 $a_0$`, qwin(0, 7, () => v3(1.6 * 0.72, 1.6 * 0.72 + 0.4, 0)), "hot");
  QG[1].forEach((k, j) => { const c = v3(QX2[j], 0, 0); NQ.G[1].push(cloud(k, 11000, 0.9, c, { size: 0.12, alpha: 0.45 })); nucAt(c, 1); tag(H`$${ORBTEX[k]}$`, qwin(7, 14, () => c.add(v3(0, -9.6, 0))), "big"); });
  QG[2].forEach((k, j) => { const c = v3(QX3[j], 0, 0); NQ.G[2].push(cloud(k, 10000, 0.55, c, { size: 0.13, alpha: 0.42 })); nucAt(c, 2); tag(H`$${ORBTEX[k]}$`, qwin(14, 21, () => c.add(v3(0, -10.5, 0))), "big"); });
  [["3s", -11], ["3pz", 11]].forEach(([k, x]) => { const c = v3(x, 0, 0); NQ.G[3].push(cloud(k, 9000, 0.55, c, { size: 0.12, alpha: 0.6, cut: 0.9 })); nucAt(c, 3); tag(H`$${ORBTEX[k]}$ (가운데 단면)`, qwin(21, 28, () => c.add(v3(0, -11.5, 0))), "big"); });
  tag("둥근 마디", qwin(21, 28, () => v3(-11 + 0.55 * 1.9, 0.55 * 1.9 + 0.2, -0.2)), "dim"); tag("평면 마디", qwin(21, 28, () => v3(11 + 5.2, 0, 0)), "dim");
  // 네온: 1s² 2s² 2p⁶
  const neC = [[["1s"], 0.16, "#ffffff"], [["2s"], 0.38, "#ffad5a"], [["2px"], 0.38, "#ff6fb0"], [["2py"], 0.38, "#66e09a"], [["2pz"], 0.38, "#57b4ff"]];
  neC.forEach(([[k], S, c]) => { const cc = rgbOf(c); NQ.G[4].push(cloud(k, 7000, S, V.Zero(), { size: 0.06, alpha: 0.45, cP: cc, cM: cc })); });
  nucleus(10, 10, 0.12, V.Zero(), INFO.nucNe).forEach((m) => NQ.G[4].push(m));
  NQ.meas = cloud("1s", 9000, 1.6, V.Zero(), { size: 0.08, alpha: 0.75, cP: rgbOf("#7fe7ff") }); NQ.G[5].push(NQ.meas); nucAt(V.Zero(), 5);
  NQ.dot = ball(0.3, V.Zero(), emat("#ffffff")); NQ.G[5].push(NQ.dot);
  NQ.pick = ball(14, V.Zero(), M("#000000", { a: 0.001 }), INFO.cloud); NQ.pick.visibility = 0.001;
}
function updQM(t, dt) {
  WT += dt;
  if (TL.playing && NQ.man) NQ.man = null;
  const st = stageIdx(t);
  NQ.G.forEach((g, k) => showAll(g, !NQ.man && k === st));
  Object.entries(NQ.cache).forEach(([k, list]) => showAll(list, NQ.man === k));
  NQ.pick.setEnabled(st === 0 || st === 5 || !!NQ.man);
  if (!NQ.man) {
    NQ.G[st].forEach((m) => { if (m._n) m.rotation.y = st === 3 ? 0 : 0.15 * Math.sin(WT * 0.3); });
    if (st === 5) { const a = smooth(35.4, 41.6, t), k = 9000 * a * a; NQ.meas.setCount(k); NQ.dot.setEnabled(k > 1 && k < 8999); if (k > 1) { const j = Math.floor(k) - 1, P = NQ.meas._pos; NQ.dot.position.set(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]); } }
  } else { graphQM(t, st); NQ.cache[NQ.man].forEach((m) => { if (m._n) m.rotation.y = 0.15 * Math.sin(WT * 0.3); }); }
}
function graphQM(t, i) {
  const cv = $("graph"); if (!cv) return; const g = cv.getContext("2d"), W = cv.width, Hh = cv.height; g.clearRect(0, 0, W, Hh);
  const L = 50, R = W - 16, T = 78, Bm = Hh - 58, F = "'Noto Sans KR', sans-serif"; g.font = `19px ${F}`;
  if (!NQ.man && i === 4) {
    const A = axes(g, W, Hh, L, R, T, Bm, 0.4, 18.6, 0, 26, [], [[0, "0"], [10, "10"], [20, "20"]], "", null);
    IE.forEach((e, k) => { const z = k + 1, x = A.X(z), noble = z === 2 || z === 10 || z === 18, alk = z === 3 || z === 11; g.fillStyle = noble ? "#ffd24a" : alk ? "#ff8a7a" : "rgba(127,231,255,.75)"; g.fillRect(x - 9, A.Y(e), 18, A.Y(0) - A.Y(e)); g.fillStyle = "#a9b9cc"; g.textAlign = "center"; g.font = "15px sans-serif"; g.fillText(SYM[k], x, Bm + 20); });
    g.textAlign = "left"; g.font = `19px ${F}`; g.fillStyle = "#dfe8f5"; g.fillText("첫째 이온화 에너지 (eV)", 14, 26);
    g.fillStyle = "#ffd24a"; g.fillText("■ 비활성 기체: 껍질이 꽉 참", 14, 50); g.fillStyle = "#ff8a7a"; g.fillText("■ 알칼리 금속: 새 껍질의 첫 전자", 14, 72);
    return;
  }
  const keys = NQ.man ? [NQ.man] : i === 1 ? ["2s", "2pz"] : i === 2 ? ["3s", "3pz", "3dz2"] : i === 3 ? ["3s", "3pz"] : ["1s"];
  const rmax = Math.max(...keys.map((k) => [0, 6, 16, 26][ORB[k][0]])), cols = ["#ffd24a", "#7fe7ff", "#ff8ad2"];
  let ymax = 0; for (const k of keys) for (let r = 0; r <= rmax; r += rmax / 300) ymax = Math.max(ymax, Pr(k, r));
  const A = axes(g, W, Hh, L, R, T, Bm, 0, rmax, 0, ymax * 1.1, [0, 1, 5, 10, 15, 20, 25].filter((x) => x <= rmax && !(x === 1 && rmax > 8)).map((x) => [x, x + (x === 1 ? "a₀" : "")]), [[0, "0"]], "핵에서의 거리 (a₀ = 0.053 nm)", null);
  if (keys.includes("1s")) { g.strokeStyle = "rgba(255,210,74,.6)"; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(A.X(1), T); g.lineTo(A.X(1), Bm); g.stroke(); g.setLineDash([]); g.fillStyle = "#ffd24a"; g.fillText("보어 반지름", A.X(1) + 8, T + 20); }
  keys.forEach((k, j) => { curve(g, (r) => Pr(k, r), 0, rmax, A.X, A.Y, cols[j], 3.5, 400); g.fillStyle = cols[j]; g.fillText("━ " + ORBTXT[k], 14 + j * 110, 56); });
  g.fillStyle = "#dfe8f5"; g.fillText("거리 r에서 전자를 발견할 확률 P(r)", 14, 28);
}
function bindQM() {
  $("panel").querySelectorAll("[data-orb]").forEach((b) => (b.onclick = () => {
    const k = b.dataset.orb; setPlay(false); NQ.man = k;
    if (!NQ.cache[k]) { const n = ORB[k][0], S = [0, 1.9, 1.15, 0.75][n]; NQ.cache[k] = [cloud(k, 24000, S, V.Zero(), { size: 0.09, alpha: 0.42 }), ball(0.25, V.Zero(), emat(COL.p))]; }
    $("panel").querySelectorAll("[data-orb]").forEach((x) => x.classList.toggle("on", x === b));
    camTo(V.Zero(), [0, 22, 36, 52][ORB[k][0]], -Math.PI / 2 - 0.35, 1.2);
    $("orbOut").innerHTML = orbInfo(k);
  }));
}
function orbInfo(k) {
  const [n, l] = ORB[k], name = ["s", "p", "d"][l], nodes = n - l - 1;
  return H`$${ORBTEX[k]}$ — 주 양자수 $n=${n}$, 방위 양자수 $l=${l}$ (${name} 오비탈). 둥근 마디 ${nodes}개, 평면(원뿔) 마디 ${l}개. 수소에서 에너지는 $E_${n} = ${EN(n).toFixed(2)}\,\text{eV}$.`;
}

// ═════════════════════════ 설명(누른 것) ═════════════════════════
const INFO = {
  electron: H`<b>전자</b> — (−)전하를 띤 아주 가벼운 입자. 질량은 양성자의 약 1/1836. 1897년 톰슨이 음극선 실험으로 발견했다.`,
  proton: H`<b>양성자(수소 원자핵)</b> — (+)전하를 띤 입자. 1919년 러더포드가 질소에 α 입자를 쏘아 튀어나온 수소 원자핵을 확인하고 양성자라 불렀다.`,
  nucR: H`<b>원자핵</b> — (+)전하를 띤 양성자(빨강)와 전하가 없는 중성자(파랑)로 이루어진다. 원자 질량의 99.9% 이상이 여기에 모여 있다.`,
  nucAu: H`<b>금 원자핵</b> — 양성자 79개, 중성자 118개. 반지름 약 7 fm(7×10⁻¹⁵ m). 그림에서는 보이도록 크게 그렸다 — 실제로는 원자의 약 2만분의 1이다.`,
  nucHe: H`<b>헬륨 원자핵</b> — 양성자 2개 + 중성자 2개. α 입자와 같은 것이다.`,
  nucNe: H`<b>네온 원자핵</b> — 양성자 10개 + 중성자 10개.`,
  orbit: H`<b>보어의 궤도</b> — 허용된 원 궤도. 반지름 $r_n = n^2 a_0$, 에너지 $E_n = -\dfrac{13.6}{n^2}\,\text{eV}$.`,
  cloud: H`<b>전자 구름(오비탈)</b> — 점 하나하나는 전자를 한 번 측정했을 때 발견될 수 있는 위치를 확률 $|\psi|^2$ 에 따라 뽑은 것이다. 주황·파랑은 파동 함수의 부호.`,
  lead: H`<b>방사선원</b> — 라듐 계열의 방사성 물질을 넣은 납 상자. 좁은 구멍으로 α 입자 다발이 나온다. α 입자의 속력은 약 $1.5\times10^{7}\,\text{m/s}$ (빛의 약 5%).`,
  foil: H`<b>금박</b> — 금은 아주 얇게 펼 수 있다. 두께 약 0.4 μm, 원자 약 1000층 남짓. 무거운 금 원자핵(전하 +79e)이 α 입자를 세게 밀어낸다.`,
  screen: H`<b>황화 아연(ZnS) 막</b> — α 입자가 부딪히면 작은 섬광이 난다. 가이거와 마스든은 어두운 방에서 현미경으로 섬광을 하나하나 세었다.`,
  alpha: H`<b>α 입자</b> — 헬륨 원자핵(양성자 2 + 중성자 2), 전하 +2e. 전자보다 약 7300배 무거워 전자와 부딪혀서는 거의 꺾이지 않는다.`,
  thomson: H`<b>톰슨 모형(1904)</b> — (+)전하가 공 전체에 고르게 퍼져 있고 전자가 박혀 있다. 전하가 퍼져 있어 α 입자에 미치는 힘이 약하므로 큰 각 산란이 일어날 수 없다.`,
  atomAu: H`<b>금 원자</b> — 반지름 약 0.14 nm. 대부분이 빈 공간이고 전자가 퍼져 있다. 가운데에 아주 작은 핵이 있다.`,
  gun: H`<b>전자총</b> — 가열한 금속에서 나온 전자를 전압으로 가속해 쏜다.`,
  slit: H`<b>이중 슬릿</b> — 좁은 틈 두 개. 전자의 파동이 두 틈을 함께 지나 뒤에서 겹친다.`,
  dscreen: H`<b>검출 화면</b> — 전자는 언제나 <b>한 점</b>으로 도착한다. 도착 위치의 분포가 파동의 간섭 무늬를 따른다.`,
};

// ═════════════════════════ 탭 ═════════════════════════
const fact = (q, a) => `<details class="fact"><summary>${q}</summary><p>${a}</p></details>`;
const okNo = (ok, no) => `<section class="card"><h3>설명한 현상</h3><ul class="ok">${ok.map((x) => `<li>${x}</li>`).join("")}</ul><h3 style="margin-top:10px">한계</h3><ul class="no">${no.map((x) => `<li>${x}</li>`).join("")}</ul></section>`;
const eqCard = (title, list) => `<section class="card"><h3>${title}</h3>${list.map(([e, d]) => `<div class="eq">$$${e}$$${d ? `<small>${d}</small>` : ""}</div>`).join("")}</section>`;
const TABS = {
  all: { name: "① 한눈에 보기", unit: "s", build: buildAll, update: updAll, dur: 34, stages: ST_A, cam: CAM_A[0], onStage: (i) => camTo(...CAM_A[i]),
    ui: (t, i) => hlRows("atab", i, (s) => s),
    panel: () => `<section class="card"><h2>원자 모형의 역사</h2>
      <p>원자 모형은 <b>실험 → 모형 → 새 실험 → 고친 모형</b>의 순서로 발전했다. 각 모형은 앞 모형이 설명하지 못한 현상을 설명하려고 나왔다. 아래 연표의 노란 점이 네 모형이다.</p>${lg([[COL.p, "양성자"], [COL.n, "중성자"], [COL.e, "전자"]])}</section>
      ${stagesCard()}
      <section class="card"><h3>네 모형 비교</h3><table class="cmp" id="atab"><tr><th>모형</th><th>핵심 생각</th><th>설명한 것</th><th>한계</th></tr>
        <tr data-s="1"><th>러더포드<br>1911</th><td>작고 무거운 (+)핵, 그 둘레를 도는 전자</td><td>α 입자의 큰 각 산란</td><td>원자의 안정성, 선 스펙트럼</td></tr>
        <tr data-s="2"><th>보어<br>1913</th><td>정해진 궤도, 궤도 사이를 건너뛸 때만 빛</td><td>수소의 선 스펙트럼, 이온화 에너지</td><td>전자가 둘 이상인 원자, 궤도의 근거</td></tr>
        <tr data-s="3"><th>드브로이<br>1924</th><td>전자도 파동, $2\\pi r = n\\lambda$</td><td>보어의 양자 조건, 전자의 간섭</td><td>여전히 평평한 원 궤도</td></tr>
        <tr data-s="4"><th>현대<br>1926~</th><td>오비탈, 확률 $|\\psi|^2$</td><td>다전자 원자, 주기율표, 화학 결합</td><td>상대론·양자 전기역학으로 더 다듬는다</td></tr></table></section>
      <section class="card"><h3>연표</h3><table class="cmp">${EVENTS.map(([y, s]) => `<tr><th>${y}</th><td>${s}</td></tr>`).join("")}</table></section>
      <section class="card"><h3>관련된 사실</h3>
        ${fact("‘원자(atom)’라는 말", "그리스어 아토모스(atomos, 더 쪼갤 수 없는 것)에서 왔다. 1803년 돌턴이 원자설을 세웠지만, 1897년 전자가 발견되면서 원자 속에 더 작은 것이 있다는 것이 알려졌다.")}
        ${fact("모형 이름의 별명", "톰슨 모형은 ‘건포도 푸딩 모형’, 러더포드 모형은 ‘행성 모형(태양계 모형)’이라고도 부른다.")}
        ${fact("스승과 제자", "러더포드는 톰슨의 제자였고, 보어는 러더포드의 연구실(맨체스터)에서 일하며 보어 모형을 만들었다. 채드윅도 러더포드의 제자이다.")}
        ${fact("노벨상", "톰슨 1906(물리), 러더포드 1908(화학), 보어 1922, 드브로이 1929, 슈뢰딩거·디랙 1933, 채드윅 1935, 데이비슨·G. P. 톰슨 1937.")}
      </section>
      ${selCard}` },
  ruth: { name: "② 러더포드 모형", unit: "s", build: buildRuth, update: updRuth, dur: 42, stages: ST_R, cam: CAM_R[0], onStage: (i) => camTo(...CAM_R[i]), graph: (t, i) => graphRuth(t, i),
    meter: (t) => { const i = stageIdx(t); if (i === 1) return ["α 입자", `${NR.cnt || 0}개 중 90° 넘게 ${NR.big || 0}개`]; if (i >= 4) { const s = t < 28 ? 0 : Math.min((t - 28) % CL.per, CL.Tc); return ["궤도 반지름", s >= CL.Tc ? "0 (붕괴)" : `${(0.0529 * clR(s) / CL.r0).toFixed(4)} nm`]; } if (i === 3) return ["금 원자핵 지름", "약 1.4×10⁻¹⁴ m"]; return ["α 입자 속력", "약 1.5×10⁷ m/s"]; },
    panel: () => `<section class="card"><h2>러더포드 모형 — 원자핵의 발견</h2>
      <p>1909년 가이거와 마스든의 α 입자 산란 실험, 1911년 러더포드의 해석. 원자 속에 아주 작고 무거운 <b>(+)전하의 핵</b>이 있다는 것을 밝혔다.</p>${lg([[COL.a, "α 입자"], ["#7dffa6", "섬광(작은 각)"], ["#ff9a4a", "섬광(45° 넘게)"], [COL.e, "전자"]])}</section>
      <section class="card"><h3>산란각과 섬광 수</h3><canvas id="graph" class="gr" width="500" height="430"></canvas><p style="font-size:12.5px">노란 점은 1913년 가이거와 마스든이 금박으로 잰 값이다. 러더포드의 식과 잘 맞고, 톰슨 모형으로는 큰 각 산란이 거의 일어날 수 없다.</p></section>
      ${stagesCard()}
      ${eqCard("식", [[H`F = k\frac{q_1 q_2}{r^2}`, "쿨롱 힘: 핵 가까이 지날수록(r이 작을수록) 매우 커진다"], [H`\tan\frac{\theta}{2} = \frac{d}{2b}`, "b: 겨냥 거리(핵을 비껴가는 거리), d: 정면으로 다가갈 때 가장 가까이 가는 거리"], [H`N(\theta) \propto \frac{1}{\sin^4(\theta/2)}`, "러더포드 산란 식"], [H`P = \frac{q^2 a^2}{6\pi\varepsilon_0 c^3}`, "라모 공식: 가속도 a로 움직이는 전하는 이만큼의 일률로 전자기파를 내보낸다"]])}
      ${okNo(["α 입자 대부분이 곧게 지나간다 → 원자는 대부분 <b>빈 공간</b>", "드물게 크게 꺾이거나 되튄다 → 작고 무거운 <b>(+)핵</b>", "산란각에 따른 섬광 수 $N \\propto 1/\\sin^4(\\theta/2)$"],
        ["원자가 안정한 까닭: 고전 이론으로는 약 $10^{-11}\\,\\text{s}$ 만에 붕괴", "수소의 <b>선 스펙트럼</b>", "전자가 어떻게 배치되는지(화학적 성질)"])}
      <section class="card"><h3>관련된 사실</h3>
        ${fact("“휴지에 대포를 쏘았는데…”", "러더포드는 되튀는 α 입자를 두고 “15인치 포탄을 휴지 한 장에 쏘았는데 그 포탄이 되돌아와 당신을 맞힌 것만큼이나 믿기 어려운 일”이라고 말했다.")}
        ${fact("α 입자의 정체", "1908~1909년 러더포드와 로이즈가 α 입자를 모아 두면 헬륨 기체가 된다는 것을 보여, α 입자가 헬륨 원자핵임을 밝혔다.")}
        ${fact("섬광을 눈으로 세다", "가이거와 마스든은 어둠에 눈을 익힌 뒤 현미경으로 1분에 수십 개의 섬광을 세었다. 이 고된 일을 덜려고 가이거는 뒤에 방사선 계수기(가이거 계수기)를 만들었다.")}
        ${fact("핵은 얼마나 작은가", "수소 원자의 지름은 약 10⁻¹⁰ m, 핵(양성자)의 지름은 약 10⁻¹⁵ m — 10만 배 차이다. 원자가 축구장이라면 핵은 가운데에 놓인 개미 한 마리쯤이다.")}
        ${fact("원자가 빈 공간이라면 왜 손이 책상을 뚫지 않을까?", "원자의 바깥을 이루는 전자끼리 밀어내고, 같은 상태에 전자 둘이 들어갈 수 없다는 파울리 배타 원리 때문이다.")}
        ${fact("러더포드의 노벨상", "러더포드는 1908년 방사성 붕괴 연구로 노벨 <b>화학</b>상을 받았다. 원자핵 발견(1911)은 그 뒤의 일이다.")}
        ${fact("양성자와 중성자", "1919년 러더포드가 양성자를 확인했고, 핵 속에 전하가 없는 입자가 있을 것이라 예언했다. 1932년 채드윅이 중성자를 발견했다.")}
      </section>
      ${selCard}` },
  bohr: { name: "③ 보어 모형", unit: "s", build: buildBohr, update: updBohr, dur: 47, stages: ST_B, cam: CAM_B[0], onStage: (i) => { if (!NB.man) camTo(...CAM_B[i]); }, graph: (t, i) => graphBohr(t, i), bind: bindBohr,
    meter: (t) => { const s = NB.man ? { n: NB.man.w < 0.9 ? NB.man.ni : NB.man.nf } : bohrState(t); return ["전자의 에너지", s.n >= 99 ? "0 eV (이온화)" : `n=${s.n} · ${EN(s.n).toFixed(2)} eV`]; },
    panel: () => `<section class="card"><h2>보어 모형 — 선 스펙트럼의 비밀</h2>
      <p>1913년 보어는 수소 원자의 전자가 <b>정해진 궤도</b>에서만 돌고, 궤도를 옮길 때 그 에너지 차이만큼의 빛을 흡수하거나 낸다고 가정했다. 궤도 반지름은 실제 비율($r \\propto n^2$)대로 그렸다.</p>${lg([[COL.p, "양성자"], [COL.e, "전자"], ["#ff2f2f", "빛알(색 = 파장)"]])}</section>
      <section class="card"><h3>에너지 준위와 스펙트럼</h3><canvas id="graph" class="gr" width="500" height="600"></canvas><p style="font-size:12.5px">화살표는 전자가 내려오며 낸 빛이다. 아래 세 띠에 같은 빛이 선으로 찍힌다.</p></section>
      <section class="card"><h3>직접 전이시키기</h3>
        <div class="man">처음 궤도 ${[2, 3, 4, 5, 6].map((n) => `<button type="button" data-ni="${n}">n=${n}</button>`).join("")}</div>
        <div class="man">나중 궤도 ${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-nf="${n}">n=${n}</button>`).join("")}</div>
        <div class="man"><button type="button" id="manGo" style="background:var(--acc);color:#04222a;font-weight:700;border:0">빛 내기 ▶</button></div>
        <div id="manOut"></div></section>
      ${stagesCard()}
      ${eqCard("식", [[H`mvr = n\frac{h}{2\pi}\quad(n = 1, 2, 3, \dots)`, "양자 조건 (각운동량이 정해진 값만)"], [H`r_n = n^2 a_0,\quad a_0 = 0.053\ \text{nm}`, "보어 반지름 a₀"], [H`E_n = -\frac{13.6}{n^2}\ \text{eV}`, ""], [H`hf = \frac{hc}{\lambda} = E_{n_i} - E_{n_f}`, "진동수 조건: 나오는 빛의 에너지"], [H`\frac{1}{\lambda} = R\left(\frac{1}{n_f^{2}} - \frac{1}{n_i^{2}}\right),\quad R = 1.097\times10^{7}\ \text{m}^{-1}`, "뤼드베리 식: 보어 모형으로 R을 계산할 수 있다"]])}
      <section class="card"><h3>수소의 스펙트럼 계열</h3><table class="cmp pt"><tr><th>계열</th><th>내려가는 곳</th><th>빛</th><th>예</th></tr>
        <tr><td>라이먼</td><td>$n=1$</td><td>자외선</td><td>122, 103, 97 nm</td></tr>
        <tr><td>발머</td><td>$n=2$</td><td>가시광선</td><td>656, 486, 434, 410 nm</td></tr>
        <tr><td>파셴</td><td>$n=3$</td><td>적외선</td><td>1875, 1282 nm</td></tr></table></section>
      ${okNo(["수소의 <b>선 스펙트럼</b>(라이먼·발머·파셴 계열)의 파장", "원자가 안정한 까닭(가정으로)", "수소의 이온화 에너지 13.6 eV, 원자의 크기 0.053 nm", "뤼드베리 상수의 값"],
        ["헬륨처럼 <b>전자가 둘 이상</b>인 원자의 스펙트럼", "선의 밝기(세기)가 다른 까닭", "한 선이 여러 선으로 갈라지는 미세 구조, 자기장 속의 제이만 효과", "왜 그 궤도만 허용되는지 — 가정일 뿐", "궤도와 속도를 동시에 정확히 정한다 → 뒤에 불확정성 원리와 어긋남"])}
      <section class="card"><h3>관련된 사실</h3>
        ${fact("발머의 수수께끼 (1885)", "스위스의 고등학교 교사 발머는 수소의 가시광선 네 줄의 파장이 $\\lambda = 364.6\\,\\text{nm}\\times\\dfrac{n^2}{n^2-4}$ 를 따른다는 것을 찾아냈다. 왜 그런지는 28년 뒤 보어 모형이 설명했다.")}
        ${fact("프랑크–헤르츠 실험 (1914)", "수은 증기 속으로 전자를 가속해 보내면 전자가 4.9 eV씩 끊어서 에너지를 잃었다. 원자의 에너지가 띄엄띄엄하다는 것을 직접 보여 준 실험이다(1925년 노벨상).")}
        ${fact("햇빛 속의 검은 선", "햇빛의 스펙트럼에는 검은 흡수선(프라운호퍼선)이 있다. 656 nm의 C선이 바로 수소의 Hα 선이다. 헬륨은 1868년 햇빛 스펙트럼의 587.6 nm 노란 선에서 먼저 발견되고, 지구에서는 1895년에야 찾았다.")}
        ${fact("불꽃 반응과 네온사인", "원소마다 에너지 준위가 달라 내는 빛의 선이 다르다. 그래서 스펙트럼은 원소의 ‘지문’이고, 별빛을 분석해 별의 성분을 안다.")}
        ${fact("보어–좀머펠트 모형 (1916)", "좀머펠트는 타원 궤도를 더해 수소의 미세 구조를 일부 설명했지만, 헬륨은 여전히 설명하지 못했다.")}
        ${fact("보어의 노벨상", "보어는 1922년 원자 구조와 원자가 내는 빛의 연구로 노벨 물리학상을 받았다.")}
      </section>
      ${selCard}` },
  wave: { name: "④ 드브로이 물질파", unit: "s", build: buildWave, update: updWave, dur: 42, stages: ST_W, cam: CAM_W[0], onStage: (i) => { if (NW.man == null) camTo(...CAM_W[i]); }, graph: (t, i) => graphWave(t, i), bind: bindWave,
    panel: () => `<section class="card"><h2>드브로이 물질파 — 궤도가 정해지는 까닭</h2>
      <p>1924년 드브로이는 전자도 파동의 성질을 가진다고 주장했다. 원 궤도에 전자의 파동이 꼭 맞게 들어가야 한다는 조건이 보어의 양자 조건과 같다.</p>${lg([["#7fe7ff", "전자의 파동"], [COL.p, "양성자"]])}</section>
      <section class="card"><h3>그래프</h3><canvas id="graph" class="gr" width="500" height="380"></canvas></section>
      <section class="card"><h3>궤도 둘레에 파장 몇 개?</h3>
        <div class="man"><span>n</span><input type="range" id="nSl" min="1" max="6" step="0.05" value="4.3"></div><div id="nOut" class="eq"></div>
        <p style="font-size:12.5px">밀대를 움직이면 시간이 멈추고, 파동이 열 바퀴 겹친 모습을 보여 준다. 정수일 때만 남는다.</p></section>
      ${stagesCard()}
      ${eqCard("식", [[H`\lambda = \frac{h}{p} = \frac{h}{mv},\quad h = 6.63\times10^{-34}\ \text{J·s}`, "드브로이 파장"], [H`2\pi r = n\lambda`, "정상파 조건"], [H`2\pi r = n\frac{h}{mv}\ \Rightarrow\ mvr = n\frac{h}{2\pi}`, "보어의 양자 조건이 나온다"]])}
      ${okNo(["보어의 양자 조건 $mvr = n\\dfrac{h}{2\\pi}$ 의 이유", "전자의 회절과 간섭(1927년 실험으로 확인)", "전자 현미경의 원리"],
        ["전자가 여전히 평평한 <b>원 궤도</b>를 돈다고 본다", "전자가 둘 이상인 원자는 계산하지 못한다", "파동이 무엇을 뜻하는지(확률) 설명하지 못한다"])}
      <section class="card"><h3>관련된 사실</h3>
        ${fact("박사 논문 하나로 노벨상", "드브로이는 1924년 박사 학위 논문에서 물질파를 제안했다. 심사 위원들이 판단을 망설이자 아인슈타인이 지지했고, 5년 뒤인 1929년 노벨 물리학상을 받았다.")}
        ${fact("아버지와 아들", "J. J. 톰슨은 전자가 <b>입자</b>임을 보여 노벨상을 받았고(1906), 그의 아들 G. P. 톰슨은 전자가 <b>파동</b>처럼 회절한다는 것을 보여 노벨상을 받았다(1937, 데이비슨과 함께).")}
        ${fact("전자 하나씩 쏘아도 무늬가 생긴다", "1989년 도노무라 아키라 연구진은 전자를 한 번에 하나씩 이중 슬릿에 보냈다. 점이 하나씩 찍히다가 수천 개가 모이자 간섭 무늬가 나타났다 — 이 탭의 ⑤단계와 같은 모습이다.")}
        ${fact("야구공의 파장은?", "질량 0.145 kg인 공이 40 m/s로 날면 $\\lambda = \\dfrac{h}{mv} \\approx 1\\times10^{-34}\\,\\text{m}$ — 너무 짧아 파동의 성질이 전혀 드러나지 않는다.")}
        ${fact("수소 전자의 파장", "보어 모형의 n=1 전자는 속력 약 2.2×10⁶ m/s, 파장 약 0.33 nm로 궤도 둘레 2π×0.053 nm와 꼭 같다.")}
        ${fact("전자 현미경", "전자의 파장이 빛보다 훨씬 짧아 훨씬 작은 것을 볼 수 있다. 1931년 루스카가 처음 만들었다.")}
      </section>
      ${selCard}` },
  qm: { name: "⑤ 현대 원자 모형", unit: "s", build: buildQM, update: updQM, dur: 42, stages: ST_Q, cam: CAM_Q[0], onStage: (i) => { if (!NQ.man) camTo(...CAM_Q[i]); }, graph: (t, i) => graphQM(t, i), bind: bindQM,
    panel: () => `<section class="card"><h2>현대 원자 모형 — 전자 구름과 오비탈</h2>
      <p>1926년 슈뢰딩거가 전자의 파동 방정식을 세웠다. 그 해(파동 함수 $\\psi$)가 <b>오비탈</b>이다. 점 하나는 전자를 한 번 측정했을 때 발견될 수 있는 위치이다.</p>${lg([["#ffad5a", "ψ > 0"], ["#57b4ff", "ψ < 0"], [COL.p, "원자핵"]])}</section>
      <section class="card"><h3>그래프</h3><canvas id="graph" class="gr" width="500" height="380"></canvas></section>
      <section class="card"><h3>오비탈 골라 보기</h3><div class="man">${Object.keys(ORB).map((k) => `<button type="button" data-orb="${k}">${ORBTXT[k]}</button>`).join("")}</div><div id="orbOut"></div></section>
      ${stagesCard()}
      ${eqCard("식", [[H`-\frac{\hbar^2}{2m}\nabla^2\psi - \frac{ke^2}{r}\psi = E\psi`, "수소 원자의 슈뢰딩거 방정식"], [H`P(r) = 4\pi r^2\,|\psi|^2`, "핵에서 거리 r인 곳에서 전자를 발견할 확률 밀도"], [H`\Delta x\,\Delta p \ge \frac{\hbar}{2}`, "하이젠베르크의 불확정성 원리 (1927)"]])}
      <section class="card"><h3>양자수</h3><table class="cmp pt"><tr><th>양자수</th><th>값</th><th>정하는 것</th></tr>
        <tr><td>주 양자수 $n$</td><td>1, 2, 3, …</td><td>껍질, 에너지, 크기</td></tr>
        <tr><td>방위 양자수 $l$</td><td>0, 1, …, $n-1$</td><td>모양 (s, p, d, f)</td></tr>
        <tr><td>자기 양자수 $m_l$</td><td>$-l, \\dots, +l$</td><td>방향 (오비탈 수 $2l+1$)</td></tr>
        <tr><td>스핀 자기 양자수 $m_s$</td><td>$+\\tfrac12, -\\tfrac12$</td><td>전자의 스핀</td></tr></table></section>
      ${okNo(["수소뿐 아니라 <b>다전자 원자</b>의 에너지 준위(근사 계산)", "<b>주기율표</b>의 주기성, 이온화 에너지의 변화", "화학 결합과 분자의 모양", "스펙트럼 선의 세기, 자기장 속에서 선이 갈라지는 것"],
        ["스핀은 슈뢰딩거 방정식에 없어 따로 더해야 한다 → 디랙 방정식(1928)", "수소 준위의 아주 작은 차이(램 이동, 1947) → 양자 전기역학", "전자가 많은 원자는 정확히 풀 수 없어 컴퓨터로 근사해서 푼다"])}
      <section class="card"><h3>관련된 사실</h3>
        ${fact("s, p, d, f 라는 이름", "분광학에서 선의 모양을 부르던 말 sharp(뚜렷한), principal(주된), diffuse(흐릿한), fundamental(기본)의 첫 글자에서 왔다.")}
        ${fact("ψ의 뜻", "슈뢰딩거 자신은 ψ를 퍼져 있는 전자의 전하로 생각했다. ψ의 제곱이 확률이라는 해석은 1926년 보른이 내놓았다(1954년 노벨상).")}
        ${fact("스핀의 발견", "1922년 슈테른–게를라흐 실험에서 은 원자 빔이 자기장 속에서 두 갈래로 나뉘었다. 1925년 울렌벡과 하우드스밋이 전자의 스핀으로 설명했다.")}
        ${fact("‘신은 주사위를 던지지 않는다’", "아인슈타인은 확률 해석을 끝내 받아들이지 않았다. 그러나 지금까지의 모든 실험은 양자 역학의 예측과 맞는다.")}
        ${fact("전자 구름을 찍다", "2013년 연구진이 광이온화 현미경으로 수소 원자의 전자 분포가 만든 무늬를 직접 관측했다.")}
        ${fact("1s와 보어 반지름", "1s 전자를 발견할 확률이 가장 큰 거리는 정확히 보어 반지름 0.053 nm이다. 보어 모형이 완전히 틀린 것이 아니라 현대 모형의 ‘가장 그럴듯한 값’을 맞힌 셈이다.")}
      </section>
      ${selCard}` },
};
