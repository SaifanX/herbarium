/* =========================================================================
   HERBARIUM BOTANICAL ENGINE — MATH, PARAMETRIC PETAL SURFACE & 7 SPECIMENS
   ========================================================================= */

export type Vec3 = [number, number, number];

export interface GeometryCollection {
  pts: number[];
  hair: number[];
  conn: number[];
  samples: Vec3[];
  put: (arr: number[], p: Vec3, c: Vec3, v: Vec3, seed: number, flag: number) => void;
}

export interface SpecimenMeta {
  id: string;
  name: string;
  latin: string;
  desc: string;
  symbolism: string;
  dot: string;
  glow: Vec3;
  camY: number;
  zoom: number;
  build: () => GeometryCollection;
}

const TAU = Math.PI * 2;
const PI = Math.PI;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const LIGHT = norm([-0.34, 0.58, 0.74]);

// Seedable Linear Congruential Generator for reproducible organic flora
let _seed = 20261202;
function seedRng(s: number) {
  _seed = s >>> 0;
}
function rand() {
  _seed = (Math.imul(_seed, 1664525) + 1013904223) >>> 0;
  return _seed / 4294967296;
}
const rnd = (a: number, b: number) => a + rand() * (b - a);

function createCollector(): GeometryCollection {
  return {
    pts: [],
    hair: [],
    conn: [],
    samples: [],
    put(arr, p, c, v, seed, flag) {
      arr.push(p[0], p[1], p[2], c[0], c[1], c[2], v[0], v[1], v[2], seed, flag);
    },
  };
}

interface Frame {
  pt: (p: Vec3) => Vec3;
  dir: (p: Vec3) => Vec3;
}

function makeFrame(center: Vec3, axis: Vec3): Frame {
  const Z = norm(axis);
  let X = cross([0, 1, 0], Z);
  if (Math.hypot(X[0], X[1], X[2]) < 1e-3) X = [1, 0, 0];
  X = norm(X);
  const Y = cross(Z, X);
  return {
    pt: (p) => [
      center[0] + X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2],
      center[1] + X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2],
      center[2] + X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2],
    ],
    dir: (p) => [
      X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2],
      X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2],
      X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2],
    ],
  };
}

interface PetalSurfaceOpts {
  L: number;
  W: number;
  az?: number;
  r0?: number;
  phi0?: number;
  a1?: number;
  a2?: number;
  wExp1?: number;
  wExp2?: number;
  tw?: number;
  bend?: number;
  k?: number;
  lip?: number;
  ruf?: number;
  fr?: number;
  ph?: number;
  rib?: number;
  notch?: number;
}

function createPetalSurface(o: PetalSurfaceOpts) {
  const N = 140;
  const L = o.L;
  const W = o.W;
  const az = o.az || 0;
  const r0 = o.r0 !== undefined ? o.r0 : 0.03;
  const phi0 = o.phi0 !== undefined ? o.phi0 : 0.7;
  const a1 = o.a1 !== undefined ? o.a1 : 0.8;
  const a2 = o.a2 !== undefined ? o.a2 : 0.5;
  const wExp1 = o.wExp1 !== undefined ? o.wExp1 : 0.78;
  const wExp2 = o.wExp2 !== undefined ? o.wExp2 : 0.72;
  const tw = o.tw || 0;
  const bend = o.bend || 0;
  const k = o.k !== undefined ? o.k : 0.3;
  const lip = o.lip || 0;
  const ruf = o.ruf || 0;
  const fr = o.fr || 18;
  const ph0 = o.ph || 0;
  const rib = o.rib !== undefined ? o.rib : 0.08;
  const notch = o.notch || 0;

  const R = new Float32Array(N + 1);
  const Zt = new Float32Array(N + 1);
  const PH = new Float32Array(N + 1);

  let r = r0 * L;
  let z = 0;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const lipCurl = lip * 1.45 * Math.pow(smooth(0.62, 1.0, u), 2);
    const ph = phi0 + a1 * u + a2 * u * u * u + lipCurl;
    R[i] = r;
    Zt[i] = z;
    PH[i] = ph;
    r += (Math.sin(ph) * L) / N;
    z += (Math.cos(ph) * L) / N;
  }

  const ca = Math.cos(az);
  const sa = Math.sin(az);
  const width = (u: number) =>
    W * Math.pow(Math.sin(PI * Math.pow(clamp(u, 0, 1), wExp1)), wExp2);

  function pos(u: number, v: number): Vec3 {
    let uc = clamp(u, 0, 1);
    if (notch > 0) {
      uc = clamp(
        uc * (1.0 - notch * Math.exp(-(v * v) / 0.065) * smooth(0.55, 1.0, uc)),
        0,
        1
      );
    }
    const f = uc * N;
    const i = Math.min(N - 1, f | 0);
    const t = f - i;
    const rr = R[i] + (R[i + 1] - R[i]) * t;
    const zz = Zt[i] + (Zt[i + 1] - Zt[i]) * t;
    const ph = PH[i] + (PH[i + 1] - PH[i]) * t;

    const w = width(uc);
    const nr = -Math.cos(ph);
    const nz = Math.sin(ph);
    const twAng = tw * uc;
    const ct = Math.cos(twAng);
    const st = Math.sin(twAng);

    const off =
      w *
      (-k * v * v +
        ruf * Math.sin(uc * fr + ph0 + v * 1.3) * v * v * smooth(0.15, 0.6, uc) +
        ruf *
          0.5 *
          Math.sin(uc * fr * 2.3 + ph0 * 2.0 - v * 2.0) *
          Math.abs(v) *
          v *
          v *
          uc -
        rib * Math.exp(-(v * v) / 0.022));

    const sv = v * w;
    const sideAmt = sv * ct - off * st;
    const nAmt = sv * st + off * ct;
    const rad = rr + nr * nAmt;
    const zloc = zz + nz * nAmt;
    const tang = sideAmt + bend * uc * uc * L;
    return [ca * rad - sa * tang, sa * rad + ca * tang, zloc];
  }

  function inner(u: number): Vec3 {
    const i = Math.round(clamp(u, 0, 1) * N);
    const ph = PH[i];
    return [-Math.cos(ph) * ca, -Math.cos(ph) * sa, Math.sin(ph)];
  }

  return { pos, width, inner };
}

interface SamplePetalOpts {
  flexBase?: number;
  flexTip?: number;
  sampleStride?: number;
  hairBase?: Vec3;
  hairTip?: Vec3;
  hairLen?: number;
  veinFreq?: number;
  veinStrength?: number;
  uPow?: number;
  rimBoost?: number;
  edgeSheen?: number;
  ambient?: number;
  diffuse?: number;
}

function samplePetal(
  col: GeometryCollection,
  fr: Frame,
  surfOpts: PetalSurfaceOpts,
  colorFn: (u: number, v: number, front: boolean, w: number, n: Vec3) => Vec3,
  nPts: number,
  nHair: number,
  opts: SamplePetalOpts = {}
) {
  const S = createPetalSurface(surfOpts);
  const flexBase = opts.flexBase !== undefined ? opts.flexBase : 0.35;
  const flexTip = opts.flexTip !== undefined ? opts.flexTip : 1.05;
  const sampleStride = opts.sampleStride || 22;
  const hairBaseCol: Vec3 = opts.hairBase || [0.95, 0.94, 0.96];
  const hairTipCol: Vec3 = opts.hairTip || [1.0, 0.99, 1.0];
  const hairLenScale = opts.hairLen || 0.048;
  const veinFreq = opts.veinFreq || 0;
  const veinStrength = opts.veinStrength || 0;

  for (let i = 0; i < nPts; i++) {
    const u = Math.pow(rand(), opts.uPow || 0.84);
    const v = rnd(-1, 1);
    const P = S.pos(u, v);
    const e = 0.0045;
    const Pu = S.pos(Math.min(1, u + e), v);
    const Pv = S.pos(u, v + e);
    let nl = norm(
      cross(
        [Pu[0] - P[0], Pu[1] - P[1], Pu[2] - P[2]],
        [Pv[0] - P[0], Pv[1] - P[1], Pv[2] - P[2]]
      )
    );
    const ni = S.inner(u);
    if (dot(nl, ni) < 0) nl = [-nl[0], -nl[1], -nl[2]];
    let n = fr.dir(nl);
    const W = fr.pt(P);
    const front = n[2] >= 0;
    if (!front) n = [-n[0], -n[1], -n[2]];

    let c = colorFn(u, v, front, S.width(u), n);

    if (veinFreq > 0) {
      const vein =
        Math.pow(Math.abs(Math.sin(v * veinFreq + u * 1.4)), 8) *
        (1.0 - smooth(0.82, 1.0, u));
      const vMod = 1.0 + vein * veinStrength;
      c = [c[0] * vMod, c[1] * vMod, c[2] * vMod];
    }

    const diff = Math.max(0, dot(n, LIGHT));
    const rim =
      Math.pow(1.0 - clamp(Math.abs(n[2]), 0, 1), 2.1) * (opts.rimBoost || 0.2);
    const edgeGlow = smooth(0.84, 1.0, Math.abs(v)) * (opts.edgeSheen || 0.08);
    let sh =
      ((opts.ambient || 0.36) + (opts.diffuse || 0.8) * diff + rim + edgeGlow) *
      (0.6 + 0.4 * smooth(0, 0.26, u)) *
      (0.86 + 0.26 * rand());
    if (rand() < 0.032) sh *= 1.44;

    c = [Math.min(1, c[0] * sh), Math.min(1, c[1] * sh), Math.min(1, c[2] * sh)];
    const flex = mix(flexBase, flexTip, Math.pow(u, 0.82));
    col.put(col.pts, W, c, n, rand(), flex);
    if (i % sampleStride === 0) col.samples.push(W);
  }

  for (let i = 0; i < nHair; i++) {
    const u = 0.06 + 0.94 * Math.pow(rand(), 0.78);
    const v = rand() < 0.5 ? -1 : 1;
    const P = S.pos(u, v);
    const Q = S.pos(Math.min(1.0, u + 0.03 * rnd(-1, 2)), v * 1.25);
    let d = norm([Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]]);
    d = norm([
      d[0] + rnd(-0.45, 0.45),
      d[1] + rnd(-0.45, 0.45),
      d[2] + rnd(-0.45, 0.45),
    ]);
    const len =
      surfOpts.L *
      rnd(hairLenScale * 0.55, hairLenScale * 1.55) *
      (rand() < 0.08 ? 2.0 : 1.0);
    const W = fr.pt(P);
    const V = fr.dir(d).map((x) => x * len) as Vec3;
    const seed = rand();
    col.put(col.hair, W, hairBaseCol, V, seed, 0);
    col.put(col.hair, W, hairTipCol, V, seed, 1);
  }
}

function addStem(
  col: GeometryCollection,
  a: Vec3,
  ctrl: Vec3,
  b: Vec3,
  radA: number,
  radB: number,
  nPts: number,
  colDark: Vec3,
  colLight: Vec3,
  flexScale = 0.22
) {
  for (let i = 0; i < nPts; i++) {
    const t = rand(),
      m = 1 - t,
      th = rnd(0, TAU);
    const rad = mix(radA, radB, t);
    const c: Vec3 = [
      m * m * a[0] + 2 * m * t * ctrl[0] + t * t * b[0],
      m * m * a[1] + 2 * m * t * ctrl[1] + t * t * b[1],
      m * m * a[2] + 2 * m * t * ctrl[2] + t * t * b[2],
    ];
    const tan = norm([
      2 * m * (ctrl[0] - a[0]) + 2 * t * (b[0] - ctrl[0]),
      2 * m * (ctrl[1] - a[1]) + 2 * t * (b[1] - ctrl[1]),
      2 * m * (ctrl[2] - a[2]) + 2 * t * (b[2] - ctrl[2]),
    ]);
    let u = cross([0, 0, 1], tan);
    if (Math.hypot(u[0], u[1], u[2]) < 1e-3) u = [1, 0, 0];
    u = norm(u);
    const v = cross(tan, u);
    const ct = Math.cos(th),
      st = Math.sin(th);
    const n: Vec3 = [
      u[0] * ct + v[0] * st,
      u[1] * ct + v[1] * st,
      u[2] * ct + v[2] * st,
    ];
    const p: Vec3 = [c[0] + n[0] * rad, c[1] + n[1] * rad, c[2] + n[2] * rad];
    const diff = Math.max(0, dot(n, LIGHT));
    const sh = (0.3 + 0.78 * diff) * rnd(0.8, 1.18);
    const baseC = mix3(
      colDark,
      colLight,
      smooth(0.2, 0.85, diff) * 0.7 + rand() * 0.25
    );
    col.put(
      col.pts,
      p,
      [Math.min(1, baseC[0] * sh), Math.min(1, baseC[1] * sh), Math.min(1, baseC[2] * sh)],
      n,
      rand(),
      flexScale * (1 - t * 0.6)
    );
    if (i % 45 === 0) col.samples.push(p);
  }
}

function addGossamerConnections(
  col: GeometryCollection,
  count: number,
  tint: Vec3,
  mode: "horizontal" | "vertical" = "horizontal"
) {
  const samples = col.samples;
  if (samples.length < 20) return;
  const bins = new Map<number, number[]>();
  const bh = mode === "vertical" ? 0.032 : 0.024;
  for (let i = 0; i < samples.length; i++) {
    const key = Math.floor((mode === "vertical" ? samples[i][0] : samples[i][1]) / bh);
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key)!.push(i);
  }
  let made = 0,
    guard = 0;
  while (made < count && guard++ < count * 35) {
    const a = samples[(rand() * samples.length) | 0];
    const k0 = Math.floor((mode === "vertical" ? a[0] : a[1]) / bh);
    const row = bins.get(k0 + ((rand() * 3) | 0) - 1);
    if (!row || row.length < 2) continue;
    const b = samples[row[(rand() * row.length) | 0]];
    const span = mode === "vertical" ? Math.abs(a[1] - b[1]) : Math.abs(a[0] - b[0]);
    if (span < 0.22 || span > 1.45) continue;
    const z = Math.min(a[2], b[2]) - rnd(0.15, 0.45);
    const g = rnd(0.35, 0.92);
    const c: Vec3 = [tint[0] * g, tint[1] * g, tint[2] * g];
    const seed = rand();
    col.put(col.conn, [a[0], a[1], z], c, [0, 0, 0], seed, 0.55);
    col.put(col.conn, [b[0], b[1], z], c, [0, 0, 0], seed, 0.55);
    made++;
  }
}

/* =========================================================================
   SPECIMEN 01: WHITE LILIES
   ========================================================================= */
function buildWhiteLilies(): GeometryCollection {
  seedRng(20260101);
  const col = createCollector();

  const P = {
    ivory: [0.98, 0.99, 0.96] as Vec3,
    warmWhite: [0.99, 0.96, 0.89] as Vec3,
    throat: [0.64, 0.84, 0.24] as Vec3,
    midrib: [0.8, 0.91, 0.66] as Vec3,
    backWhite: [0.85, 0.89, 0.86] as Vec3,
    backJade: [0.46, 0.66, 0.34] as Vec3,
    speck: [0.78, 0.6, 0.18] as Vec3,
    leafD: [0.07, 0.23, 0.09] as Vec3,
    leafL: [0.28, 0.5, 0.2] as Vec3,
  };

  function addLilyBloom(center: Vec3, axis: Vec3, L: number, opts: { soft?: boolean; n?: number } = {}) {
    const fr = makeFrame(center, axis);
    const baseAz = rnd(0, TAU);
    const sideSoft = !!opts.soft;
    const perPetal = opts.n || 12600;

    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 3; i++) {
        const az = baseAz + (i * TAU) / 3 + (k ? TAU / 6 : 0) + rnd(-0.1, 0.1);
        const surf: PetalSurfaceOpts = {
          L: L * rnd(0.93, 1.06),
          W: L * (k === 1 ? rnd(0.215, 0.248) : rnd(0.165, 0.195)),
          az,
          phi0: sideSoft ? rnd(0.36, 0.54) : rnd(0.62, 0.84),
          a1: sideSoft ? rnd(0.65, 0.92) : rnd(0.92, 1.24),
          a2: sideSoft ? rnd(0.6, 1.25) : rnd(1.18, 2.18),
          tw: rnd(-0.75, 0.75),
          bend: rnd(-0.14, 0.14),
          k: rnd(0.24, 0.38),
          ruf: rnd(0.18, 0.3),
          fr: rnd(16, 25),
          ph: rnd(0, TAU),
        };
        const specks: [number, number, number][] = [];
        for (let s = 0; s < 55; s++) {
          specks.push([0.07 + 0.38 * Math.pow(rand(), 1.35), rnd(-0.52, 0.52), rnd(0.0035, 0.008) * L]);
        }
        samplePetal(
          col,
          fr,
          surf,
          (u, v, front, w) => {
            const av = Math.abs(v);
            let c: Vec3;
            if (front) {
              c = mix3(P.warmWhite, P.ivory, smooth(0.16, 0.78, u));
              const keel = (1 - smooth(0.0, 0.16, av)) * (1 - smooth(0.14, 0.75, u));
              c = mix3(c, P.midrib, keel * 0.72);
              const nect =
                (1 - smooth(0.05, 0.44, u)) * (1 - smooth(0.05, 0.3 + 0.18 * (1 - u), av));
              c = mix3(c, P.throat, nect * 0.96);
              for (let s = 0; s < specks.length; s++) {
                const sp = specks[s];
                const du = (u - sp[0]) * surf.L,
                  dv = (v - sp[1]) * w;
                if (du * du * 0.6 + dv * dv < sp[2] * sp[2]) {
                  c = mix3(c, P.speck, 0.62);
                  break;
                }
              }
            } else {
              c = mix3(P.backWhite, P.backJade, (1 - smooth(0.0, 0.36, av)) * 0.8);
              c = mix3(c, P.ivory, smooth(0.74, 1.0, av) * 0.75);
            }
            return c;
          },
          k ? perPetal : (perPetal * 0.84) | 0,
          sideSoft ? 420 : 660,
          {
            ambient: 0.42,
            diffuse: 0.78,
            rimBoost: 0.26,
            edgeSheen: 0.1,
            veinFreq: 16,
            veinStrength: 0.08,
            sampleStride: 28,
            hairBase: [0.92, 0.96, 0.93],
            hairTip: [1.0, 1.0, 1.0],
          }
        );
      }
    }

    const stBase = rnd(0, TAU);
    for (let i = 0; i < 7; i++) {
      const pist = i === 6;
      const a = pist ? rnd(0, TAU) : stBase + (i * TAU) / 6 + rnd(-0.2, 0.2);
      const len = L * (pist ? 0.82 : rnd(0.58, 0.72));
      const spread = pist ? 0.1 : rnd(0.26, 0.4);
      const ca = Math.cos(a),
        sa = Math.sin(a);
      const at = (t: number): Vec3 => [
        ca * spread * len * t * t,
        sa * spread * len * t * t,
        len * t * (1 - 0.14 * t),
      ];
      for (let k = 0; k < 520; k++) {
        const t = rand(),
          p = at(t),
          j = 0.006 * L;
        const c = pist
          ? mix3([0.6, 0.78, 0.34], [0.86, 0.94, 0.62], t)
          : mix3([0.76, 0.88, 0.46], [0.98, 0.96, 0.78], t);
        const sh = rnd(0.75, 1.15);
        const W = fr.pt([p[0] + rnd(-j, j), p[1] + rnd(-j, j), p[2] + rnd(-j, j)]);
        col.put(
          col.pts,
          W,
          c.map((x) => Math.min(1, x * sh)) as Vec3,
          fr.dir([ca, sa, 0.4]),
          rand(),
          0.4 + t * 0.95
        );
      }
      const tip = at(1),
        t0 = at(0.96);
      const ax = norm([tip[0] - t0[0], tip[1] - t0[1], tip[2] - t0[2]]);
      const side = norm(cross(ax, [ca, sa, 0.3]));
      for (let k = 0; k < (pist ? 180 : 480); k++) {
        const s = rnd(-1, 1),
          th = rnd(0, TAU);
        const rr = (pist ? 0.025 : 0.022) * L * Math.sqrt(1 - s * s);
        const along = pist ? ax : side;
        const o2 = cross(along, pist ? side : ax);
        const hl = (pist ? 0.024 : 0.084) * L;
        const p = [0, 1, 2].map(
          (q) =>
            tip[q] +
            along[q] * s * hl +
            (o2[q] * Math.cos(th) + (pist ? side[q] : ax[q]) * Math.sin(th)) * rr
        ) as Vec3;
        const c: Vec3 = pist
          ? [0.56, 0.72, 0.3]
          : mix3([0.84, 0.34, 0.04], [1.0, 0.78, 0.14], rand());
        col.put(col.pts, fr.pt(p), c, fr.dir(ax), rand(), 1.25);
      }
    }
  }

  function addLilyBud(center: Vec3, axis: Vec3, L: number) {
    const fr = makeFrame(center, axis);
    for (let i = 0; i < 7200; i++) {
      const s = rand(),
        th = rnd(0, TAU),
        rib = Math.cos(3 * th);
      const rad =
        0.16 * L * Math.pow(Math.sin(PI * Math.pow(s, 0.72)), 0.8) * (1 + 0.11 * rib);
      const p = fr.pt([rad * Math.cos(th), rad * Math.sin(th), s * L]);
      let n = fr.dir(norm([Math.cos(th), Math.sin(th), 0.25 - s * 0.5]));
      if (n[2] < 0) n = n.map((x) => -x) as Vec3;
      let c = mix3([0.34, 0.56, 0.22], [0.97, 0.98, 0.91], smooth(0.08, 0.62, s));
      if (rib < -0.72) c = mix3(c, [0.38, 0.56, 0.24], 0.55);
      const sh = (0.35 + 0.78 * Math.max(0, dot(n, LIGHT))) * rnd(0.85, 1.15);
      col.put(col.pts, p, c.map((x) => Math.min(1, x * sh)) as Vec3, n, rand(), 0.35 + s * 0.5);
      if (i % 24 === 0) col.samples.push(p);
      if (i % 34 === 0) {
        const d = fr
          .dir(norm([Math.cos(th) + rnd(-0.4, 0.4), Math.sin(th) + rnd(-0.4, 0.4), rnd(-0.3, 0.5)]))
          .map((x) => x * L * rnd(0.02, 0.045)) as Vec3;
        const seed = rand();
        col.put(col.hair, p, [0.88, 0.94, 0.82], d, seed, 0);
        col.put(col.hair, p, [1, 1, 0.98], d, seed, 1);
      }
    }
  }

  function addLeaf(origin: Vec3, axis: Vec3, az: number, L: number) {
    const fr = makeFrame(origin, axis);
    samplePetal(
      col,
      fr,
      {
        L,
        W: L * 0.135,
        az,
        phi0: rnd(0.9, 1.3),
        a1: rnd(0.2, 0.58),
        a2: rnd(0, 0.45),
        tw: rnd(-0.5, 0.5),
        bend: rnd(-0.1, 0.1),
        k: 0.48,
        ruf: 0.05,
        fr: 9,
        ph: rnd(0, TAU),
      },
      (u, v) => {
        let c = mix3(P.leafD, P.leafL, 0.25 + 0.52 * rand() * u);
        if (Math.abs(v) < 0.06) c = mix3(c, [0.46, 0.68, 0.3], 0.6);
        return c;
      },
      5400,
      120,
      {
        flexBase: 0.15,
        flexTip: 0.65,
        veinFreq: 10,
        veinStrength: 0.12,
        hairBase: [0.35, 0.55, 0.28],
        hairTip: [0.68, 0.82, 0.56],
      }
    );
  }

  const root: Vec3 = [0.1, -2.55, -0.32];
  const blooms: { c: Vec3; a: Vec3; L: number; soft?: boolean }[] = [
    { c: [-0.46, 0.78, 0.06], a: [-0.58, 0.26, 0.77], L: 1.15 },
    { c: [0.54, 0.14, 0.26], a: [0.32, 0.05, 0.94], L: 1.22 },
    { c: [-0.52, -0.84, 0.14], a: [-0.36, -0.42, 0.83], L: 1.14 },
    { c: [0.76, -0.78, -0.1], a: [0.44, -0.72, 0.52], L: 0.94, soft: true },
  ];
  const buds: { c: Vec3; a: Vec3; L: number }[] = [
    { c: [0.24, 1.28, -0.22], a: [0.18, 0.96, 0.2], L: 0.76 },
    { c: [-0.14, 1.14, -0.36], a: [-0.28, 0.92, 0.24], L: 0.58 },
  ];

  for (const f of [...blooms, ...buds]) {
    const ax = norm(f.a);
    const ctrl: Vec3 = [f.c[0] - ax[0] * 0.65, f.c[1] - ax[1] * 0.65 - 0.35, f.c[2] - ax[2] * 0.65];
    addStem(col, f.c, ctrl, root, 0.028, 0.036, 3000, [0.14, 0.3, 0.1], [0.32, 0.54, 0.2], 0.18);
  }

  addLeaf([0.04, 0.72, -0.28], [0.2, 0.9, 0.3], 0.3, 0.94);
  addLeaf([0.08, -0.18, -0.28], [-0.15, 0.9, 0.3], 2.55, 0.9);
  addLeaf([0.18, -0.52, -0.34], [0.5, 0.7, 0.3], 0.05, 0.98);
  addLeaf([0.06, -1.35, -0.28], [-0.5, 0.6, 0.4], 3.3, 0.86);
  addLeaf([0.5, 0.88, -0.36], [0.6, 0.6, 0.2], 0.45, 0.74);
  addLeaf([-0.15, -1.65, -0.25], [0.4, 0.5, 0.5], 0.9, 0.78);

  for (const b of buds) addLilyBud(b.c, b.a, b.L);
  for (const b of blooms) addLilyBloom(b.c, b.a, b.L, { soft: b.soft, n: b.soft ? 8600 : 12200 });

  for (let i = 0; i < 620; i++) {
    const p: Vec3 = [rnd(-1.6, 1.6), rnd(-1.7, 1.6), rnd(-0.6, 0.9)];
    const c: Vec3 = rand() < 0.4 ? [1.0, 0.88, 0.45] : [0.95, 0.98, 1.0];
    col.put(col.pts, p, c.map((x) => x * rnd(0.45, 0.95)) as Vec3, norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]), rand(), 1.55);
  }

  addGossamerConnections(col, 4800, [0.92, 0.96, 0.98], "horizontal");
  return col;
}

/* =========================================================================
   SPECIMENS 02 & 03: RED & BLUE SPIDER LILIES
   ========================================================================= */
function buildSpiderLily(isBlue: boolean): GeometryCollection {
  seedRng(isBlue ? 20260707 : 20260808);
  const col = createCollector();

  const PAL = isBlue
    ? {
        core: [0.05, 0.12, 0.54] as Vec3,
        mid: [0.14, 0.46, 0.98] as Vec3,
        bright: [0.5, 0.88, 1.0] as Vec3,
        tip: [0.92, 0.99, 1.0] as Vec3,
        filBase: [0.2, 0.54, 1.0] as Vec3,
        filTip: [0.85, 0.98, 1.0] as Vec3,
        antherA: [0.65, 0.92, 1.0] as Vec3,
        antherB: [1.0, 0.99, 0.9] as Vec3,
        stemD: [0.05, 0.14, 0.16] as Vec3,
        stemL: [0.15, 0.34, 0.36] as Vec3,
        bract: [0.28, 0.38, 0.48] as Vec3,
        hairBase: [0.42, 0.8, 1.0] as Vec3,
        hairTip: [0.94, 0.99, 1.0] as Vec3,
        dustA: [0.52, 0.88, 1.0] as Vec3,
        dustB: [0.92, 0.98, 1.0] as Vec3,
        thread: [0.7, 0.9, 1.0] as Vec3,
      }
    : {
        core: [0.34, 0.01, 0.04] as Vec3,
        mid: [0.88, 0.04, 0.09] as Vec3,
        bright: [1.0, 0.19, 0.16] as Vec3,
        tip: [1.0, 0.56, 0.36] as Vec3,
        filBase: [0.88, 0.05, 0.12] as Vec3,
        filTip: [1.0, 0.46, 0.28] as Vec3,
        antherA: [0.98, 0.64, 0.12] as Vec3,
        antherB: [1.0, 0.92, 0.46] as Vec3,
        stemD: [0.09, 0.19, 0.08] as Vec3,
        stemL: [0.22, 0.38, 0.16] as Vec3,
        bract: [0.42, 0.28, 0.2] as Vec3,
        hairBase: [0.98, 0.24, 0.26] as Vec3,
        hairTip: [1.0, 0.82, 0.7] as Vec3,
        dustA: [1.0, 0.32, 0.22] as Vec3,
        dustB: [1.0, 0.84, 0.48] as Vec3,
        thread: [1.0, 0.6, 0.58] as Vec3,
      };

  function addSpiderUmbel(headCenter: Vec3, stemAxis: Vec3, scale: number, nFlorets = 6) {
    const hfr = makeFrame(headCenter, stemAxis);
    const baseTheta = rnd(0, TAU);

    // 2 papery lanceolate spathe bracts clasping the umbel base
    for (let b = 0; b < 2; b++) {
      const baz = baseTheta + b * PI + rnd(-0.18, 0.18);
      samplePetal(
        col,
        hfr,
        {
          L: 0.28 * scale,
          W: 0.046 * scale,
          az: baz,
          phi0: 1.48,
          a1: 0.85,
          a2: 0.5,
          k: 0.35,
          ruf: 0.08,
        },
        (u) => mix3(PAL.stemD, PAL.bract, smooth(0.12, 0.85, u)),
        480,
        18,
        { flexBase: 0.18, flexTip: 0.55, sampleStride: 32, hairBase: PAL.bract, hairTip: PAL.hairTip }
      );
    }

    for (let f = 0; f < nFlorets; f++) {
      const th = baseTheta + (f * TAU) / nFlorets + rnd(-0.08, 0.08);
      const pitch = rnd(0.16, 0.36);
      const dirLocal = norm([Math.cos(th), Math.sin(th), pitch]);
      const pedicelLen = 0.105 * scale;
      const floretOrigin = hfr.pt(dirLocal.map((v) => v * pedicelLen) as Vec3);
      const floretAxis = hfr.dir(dirLocal);
      const ffr = makeFrame(floretOrigin, floretAxis);

      // Slender pedicel stalk
      addStem(
        col,
        headCenter,
        mix3(headCenter, floretOrigin, 0.5),
        floretOrigin,
        0.01 * scale,
        0.014 * scale,
        280,
        PAL.stemD,
        PAL.stemL,
        0.22
      );

      // Sculpted inferior ovary swelling at floret base
      for (let o = 0; o < 160; o++) {
        const s = rand(),
          thO = rnd(0, TAU);
        const rad = 0.022 * scale * Math.sin(PI * s);
        const op = ffr.pt([rad * Math.cos(thO), rad * Math.sin(thO), (s - 0.5) * 0.045 * scale]);
        const on = ffr.dir(norm([Math.cos(thO), Math.sin(thO), 0.15]));
        const oc = mix3(PAL.stemD, PAL.core, smooth(0.45, 1.0, s));
        col.put(col.pts, op, oc, on, rand(), 0.25);
      }

      // 6 slender, deeply crisped, strongly scroll-recurved tepals
      const pAz0 = rnd(0, TAU);
      for (let p = 0; p < 6; p++) {
        const az = pAz0 + (p * TAU) / 6 + rnd(-0.06, 0.06);
        const tepalL = scale * rnd(0.58, 0.7);
        samplePetal(
          col,
          ffr,
          {
            L: tepalL,
            W: tepalL * rnd(0.074, 0.096),
            az,
            r0: 0.022,
            phi0: rnd(0.48, 0.72),
            a1: rnd(1.75, 2.22),
            a2: rnd(1.85, 2.75),
            wExp1: 0.72,
            wExp2: 0.66,
            tw: rnd(-1.05, 1.05),
            bend: rnd(-0.12, 0.12),
            k: rnd(0.14, 0.24),
            ruf: rnd(0.42, 0.58),
            fr: rnd(30, 42),
            ph: rnd(0, TAU),
            rib: 0.08,
          },
          (u, v) => {
            const av = Math.abs(v);
            let c = mix3(PAL.core, PAL.mid, smooth(0.04, 0.32, u));
            c = mix3(c, PAL.bright, smooth(0.24, 0.72, u));
            const edgeGlow = Math.max(smooth(0.74, 1.0, u) * 0.75, smooth(0.68, 1.0, av) * 0.65);
            c = mix3(c, PAL.tip, edgeGlow);
            if (av < 0.14 && u > 0.12) c = mix3(c, PAL.core, (1 - av / 0.14) * 0.34);
            return c;
          },
          3100,
          165,
          {
            ambient: isBlue ? 0.45 : 0.4,
            diffuse: 0.85,
            rimBoost: isBlue ? 0.42 : 0.34,
            edgeSheen: 0.18,
            veinFreq: 18,
            veinStrength: 0.16,
            flexBase: 0.35,
            flexTip: 1.32,
            hairBase: PAL.hairBase,
            hairTip: PAL.hairTip,
            hairLen: 0.056,
            sampleStride: 24,
          }
        );
      }

      // 6 long sweeping spider filaments + 1 longer central style
      const worldUp: Vec3 = [0, 1, 0];
      const flBase = rnd(0, TAU);
      for (let s = 0; s < 7; s++) {
        const isStyle = s === 6;
        const sa = isStyle ? rnd(0, TAU) : flBase + (s * TAU) / 6 + rnd(-0.18, 0.18);
        const filLen = scale * (isStyle ? rnd(1.34, 1.52) : rnd(1.08, 1.32));
        const splay = isStyle ? 0.1 : rnd(0.18, 0.34);
        const csa = Math.cos(sa),
          ssa = Math.sin(sa);

        const outVec = norm([
          floretAxis[0] + ffr.dir([csa * splay, ssa * splay, 0])[0],
          floretAxis[1] + ffr.dir([csa * splay, ssa * splay, 0])[1],
          floretAxis[2] + ffr.dir([csa * splay, ssa * splay, 0])[2],
        ]);

        const filAt = (t: number): Vec3 => {
          const forward = filLen * t * (1.0 - 0.18 * t);
          const droop = -0.15 * filLen * Math.sin(PI * t) * (1.0 - t);
          const curlUp = 0.52 * filLen * Math.pow(t, 2.45);
          const sway = Math.sin(t * 4.5 + sa) * 0.025 * filLen * t;
          return [
            floretOrigin[0] + outVec[0] * forward + worldUp[0] * (droop + curlUp) + sway,
            floretOrigin[1] + outVec[1] * forward + worldUp[1] * (droop + curlUp),
            floretOrigin[2] + outVec[2] * forward + worldUp[2] * (droop + curlUp) + sway * 0.7,
          ];
        };

        for (let k = 0; k < 340; k++) {
          const t = rand();
          const p = filAt(t);
          const j = 0.0036 * scale;
          const c = mix3(PAL.filBase, PAL.filTip, Math.pow(t, 1.15));
          const sh = (0.8 + 0.45 * t) * rnd(0.86, 1.18);
          col.put(
            col.pts,
            [p[0] + rnd(-j, j), p[1] + rnd(-j, j), p[2] + rnd(-j, j)],
            c.map((x) => Math.min(1, x * sh)) as Vec3,
            outVec,
            rand(),
            0.45 + t * 1.2
          );
          if (k % 34 === 0) col.samples.push(p);
        }

        const tip = filAt(1.0);
        const pre = filAt(0.95);
        const tipDir = norm([tip[0] - pre[0], tip[1] - pre[1], tip[2] - pre[2]]);
        const hSeed = rand();
        const hVec = tipDir.map((x) => x * 0.08 * scale) as Vec3;
        col.put(col.hair, tip, PAL.filTip, hVec, hSeed, 0);
        col.put(col.hair, tip, PAL.antherB, hVec, hSeed, 1);

        // Versatile T-shaped crescent anther (or 3-lobed capitate stigma for style)
        const sideA = norm(cross(tipDir, [0.2, 1.0, 0.3]));
        const o2 = cross(tipDir, sideA);
        if (isStyle) {
          for (let lobe = 0; lobe < 3; lobe++) {
            const la = (lobe * TAU) / 3;
            const lc = Math.cos(la),
              ls = Math.sin(la);
            for (let k = 0; k < 28; k++) {
              const r = 0.011 * scale * Math.sqrt(rand());
              const thL = rnd(0, TAU);
              const ap = [0, 1, 2].map(
                (q) =>
                  tip[q] +
                  (sideA[q] * lc + o2[q] * ls) * 0.012 * scale +
                  (sideA[q] * Math.cos(thL) + o2[q] * Math.sin(thL)) * r
              ) as Vec3;
              col.put(col.pts, ap, PAL.tip, tipDir, rand(), 1.55);
            }
          }
        } else {
          for (let k = 0; k < 175; k++) {
            const u = rnd(-1, 1),
              thA = rnd(0, TAU);
            const arch = -0.012 * scale * (u * u);
            const rr = 0.012 * scale * Math.sqrt(1 - u * u);
            const hl = 0.05 * scale;
            const ap = [0, 1, 2].map(
              (q) =>
                tip[q] +
                sideA[q] * u * hl +
                tipDir[q] * arch +
                (o2[q] * Math.cos(thA) + tipDir[q] * Math.sin(thA)) * rr
            ) as Vec3;
            const c = mix3(PAL.antherA, PAL.antherB, rand());
            col.put(col.pts, ap, c, tipDir, rand(), 1.55);
          }
        }
      }
    }
  }

  const root: Vec3 = [0.02, -2.65, -0.25];
  const heads: { c: Vec3; a: Vec3; s: number; fl: number }[] = [
    { c: [0.06, 0.42, 0.16], a: [0.08, 0.96, 0.24], s: 0.94, fl: 7 },
    { c: [-0.82, -0.18, -0.08], a: [-0.32, 0.9, 0.28], s: 0.78, fl: 6 },
    { c: [0.84, -0.32, -0.02], a: [0.34, 0.88, 0.3], s: 0.76, fl: 6 },
  ];

  for (const h of heads) {
    const ctrl: Vec3 = [h.c[0] * 0.55 + rnd(-0.18, 0.18), -1.15, h.c[2] - 0.12];
    addStem(col, h.c, ctrl, root, 0.026, 0.038, 3600, PAL.stemD, PAL.stemL, 0.16);
    addSpiderUmbel(h.c, h.a, h.s, h.fl);
  }

  const budPos: Vec3 = [-0.26, 0.88, -0.36];
  addStem(col, budPos, [-0.18, -0.95, -0.34], root, 0.018, 0.028, 2200, PAL.stemD, PAL.stemL, 0.18);
  const bfr = makeFrame(budPos, [-0.14, 0.96, 0.22]);
  for (let i = 0; i < 4200; i++) {
    const s = rand(),
      th = rnd(0, TAU),
      rib = Math.cos(3 * th);
    const rad =
      0.11 * Math.pow(Math.sin(PI * Math.pow(s, 0.74)), 0.78) * (1 + 0.12 * rib);
    const p = bfr.pt([rad * Math.cos(th), rad * Math.sin(th), s * 0.42]);
    let n = bfr.dir(norm([Math.cos(th), Math.sin(th), 0.2 - s * 0.4]));
    if (n[2] < 0) n = n.map((x) => -x) as Vec3;
    const c = mix3(PAL.core, PAL.bright, smooth(0.18, 0.88, s));
    const sh = (0.38 + 0.76 * Math.max(0, dot(n, LIGHT))) * rnd(0.85, 1.15);
    col.put(col.pts, p, c.map((x) => Math.min(1, x * sh)) as Vec3, n, rand(), 0.35 + s * 0.55);
  }

  // Subtle dormant basal scape sheath at the root (Higanbana blooms on bare stalks)
  for (let g = 0; g < 3; g++) {
    const gfr = makeFrame(
      [rnd(-0.18, 0.18), -2.42, -0.22],
      norm([rnd(-0.35, 0.35), 0.94, rnd(-0.15, 0.25)])
    );
    samplePetal(
      col,
      gfr,
      {
        L: rnd(0.45, 0.65),
        W: 0.036,
        az: (g * TAU) / 3,
        phi0: rnd(0.35, 0.65),
        a1: rnd(0.25, 0.5),
        a2: 0.3,
        k: 0.3,
        ruf: 0.02,
      },
      (u) => mix3(PAL.stemD, PAL.bract, 0.25 + 0.55 * u),
      750,
      16,
      { flexBase: 0.1, flexTip: 0.45, sampleStride: 36, hairBase: PAL.stemL, hairTip: PAL.hairTip }
    );
  }

  for (let i = 0; i < 1100; i++) {
    const p: Vec3 = [rnd(-1.95, 1.95), rnd(-1.6, 1.7), rnd(-0.6, 0.9)];
    const c = rand() < 0.55 ? PAL.dustA : PAL.dustB;
    col.put(col.pts, p, c.map((x) => x * rnd(0.45, 1.0)) as Vec3, norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]), rand(), 1.65);
  }

  addGossamerConnections(col, 4800, PAL.thread, "horizontal");
  return col;
}

/* =========================================================================
   SPECIMEN 04: WEEPING WISTERIA
   ========================================================================= */
function buildWisteria(): GeometryCollection {
  seedRng(20260202);
  const col = createCollector();

  const W = {
    deepViolet: [0.32, 0.12, 0.68] as Vec3,
    amethyst: [0.58, 0.32, 0.94] as Vec3,
    lilac: [0.78, 0.64, 0.99] as Vec3,
    pearl: [0.96, 0.92, 1.0] as Vec3,
    goldEye: [0.98, 0.92, 0.52] as Vec3,
    barkD: [0.15, 0.1, 0.08] as Vec3,
    barkL: [0.35, 0.26, 0.22] as Vec3,
    leafD: [0.09, 0.26, 0.11] as Vec3,
    leafL: [0.34, 0.56, 0.22] as Vec3,
  };

  addStem(col, [-2.25, 1.28, -0.25], [-0.4, 1.62, 0.12], [2.2, 1.18, -0.2], 0.068, 0.042, 6200, W.barkD, W.barkL, 0.08);
  addStem(col, [-1.55, 1.38, -0.15], [0.2, 1.32, 0.22], [1.7, 1.52, -0.35], 0.044, 0.025, 4200, W.barkD, W.barkL, 0.1);

  const leafStems: { o: Vec3; d: Vec3; L: number }[] = [
    { o: [-1.45, 1.34, -0.12], d: [-0.85, 0.45, 0.28], L: 0.74 },
    { o: [-0.62, 1.48, 0.05], d: [-0.35, 0.85, 0.35], L: 0.7 },
    { o: [0.22, 1.44, 0.08], d: [0.35, 0.88, 0.32], L: 0.72 },
    { o: [1.15, 1.35, -0.08], d: [0.85, 0.52, 0.26], L: 0.74 },
    { o: [-0.12, 1.38, -0.22], d: [0.1, 0.82, -0.4], L: 0.66 },
    { o: [0.76, 1.4, 0.1], d: [0.55, 0.72, 0.38], L: 0.66 },
  ];
  for (const ls of leafStems) {
    const fr = makeFrame(ls.o, ls.d);
    for (let lf = 0; lf < 7; lf++) {
      const side = lf === 6 ? 0 : lf % 2 === 0 ? -1 : 1;
      const along = lf === 6 ? 0.92 : 0.18 + Math.floor(lf / 2) * 0.26;
      const lfOrig = fr.pt([side * 0.03, 0, along * ls.L]);
      const lfAxis = fr.dir(norm([side * 0.75, rnd(-0.25, 0.25), lf === 6 ? 1.0 : 0.55]));
      const lfr = makeFrame(lfOrig, lfAxis);
      samplePetal(
        col,
        lfr,
        {
          L: 0.27 * rnd(0.85, 1.15),
          W: 0.072,
          az: rnd(-0.3, 0.3),
          phi0: 1.0,
          a1: 0.35,
          a2: 0.2,
          tw: rnd(-0.3, 0.3),
          k: 0.35,
          ruf: 0.04,
        },
        (u, v) => mix3(W.leafD, W.leafL, 0.28 + 0.56 * u + (Math.abs(v) < 0.08 ? 0.22 : 0)),
        680,
        18,
        { flexBase: 0.22, flexTip: 0.65, sampleStride: 34, hairBase: [0.35, 0.55, 0.28], hairTip: [0.65, 0.82, 0.52] }
      );
    }
  }

  function addRaceme(top: Vec3, length: number, radius: number, bendX: number, bendZ: number, density: number) {
    const nFlorets = Math.floor(density);
    const mid: Vec3 = [top[0] + bendX * 0.45, top[1] - length * 0.5, top[2] + bendZ * 0.45];
    const tip: Vec3 = [top[0] + bendX, top[1] - length, top[2] + bendZ];
    addStem(col, top, mid, tip, 0.014, 0.005, 820, [0.24, 0.36, 0.16], [0.48, 0.58, 0.32], 0.45);

    for (let i = 0; i < nFlorets; i++) {
      const s = i / (nFlorets - 1);
      const m = 1 - s;
      const cx = m * m * top[0] + 2 * m * s * mid[0] + s * s * tip[0];
      const cy = m * m * top[1] + 2 * m * s * mid[1] + s * s * tip[1];
      const cz = m * m * top[2] + 2 * m * s * mid[2] + s * s * tip[2];

      const ang = i * 2.39996 + rnd(-0.2, 0.2);
      const profile = Math.pow(1.0 - s * 0.88, 0.72) * (0.68 + 0.32 * smooth(0.0, 0.16, s));
      const rOff = radius * profile * rnd(0.55, 1.05);
      const fx = cx + Math.cos(ang) * rOff;
      const fy = cy + rnd(-0.025, 0.025);
      const fz = cz + Math.sin(ang) * rOff;

      const bSize = (0.148 * profile + 0.032) * rnd(0.86, 1.16);
      const ptsPerFloret = Math.floor((540 + 680 * (1 - s)) * (density / 38));
      const flex = 0.42 + s * 1.05;

      const cTop = mix3(W.deepViolet, W.amethyst, smooth(0.0, 0.45, s));
      const cMid = mix3(cTop, W.lilac, smooth(0.32, 0.76, s));
      const cBase = mix3(cMid, W.pearl, smooth(0.68, 1.0, s));

      const outDir = norm([Math.cos(ang), -0.35 - 0.35 * s, Math.sin(ang)]);
      const ffr = makeFrame([fx, fy, fz], outDir);

      for (let k = 0; k < ptsPerFloret; k++) {
        const part = rand();
        let lp: Vec3, nLocal: Vec3, c: Vec3;
        if (part < 0.56) {
          const u = Math.pow(rand(), 0.78);
          const v = rnd(-1, 1);
          const w = Math.sin(PI * Math.pow(u, 0.75)) * bSize * 0.8;
          const cup = -0.28 * bSize * (v * v) + 0.16 * bSize * Math.sin(u * PI);
          lp = [v * w, u * bSize * 0.94 + cup * 0.3, u * bSize * 0.45 + cup];
          nLocal = norm([v * 0.35, 0.45, 0.82]);
          c = mix3(cBase, W.pearl, smooth(0.52, 1.0, u) * 0.58 + Math.abs(v) * 0.18);
          if (u < 0.35 && Math.abs(v) < 0.34 && s < 0.74) {
            c = mix3(c, W.goldEye, (1 - u / 0.35) * 0.78);
          }
        } else if (part < 0.92) {
          const side = part < 0.74 ? -1 : 1;
          const u = rand();
          const v = rnd(-0.6, 0.6);
          const w = Math.sin(PI * u) * bSize * 0.48;
          lp = [
            side * (0.22 * bSize + u * bSize * 0.35) + v * w * 0.4,
            -u * bSize * 0.86,
            u * bSize * 0.55 + v * w,
          ];
          nLocal = norm([side * 0.5, -0.3, 0.8]);
          c = mix3(W.deepViolet, cBase, 0.35 + 0.55 * u);
        } else {
          const thC = rnd(0, TAU),
            hC = rand();
          lp = [
            Math.cos(thC) * bSize * 0.22 * (1 - hC * 0.4),
            Math.sin(thC) * bSize * 0.22 * (1 - hC * 0.4),
            -hC * bSize * 0.24,
          ];
          nLocal = norm([Math.cos(thC), Math.sin(thC), -0.4]);
          c = [0.22, 0.14, 0.36];
        }

        const wp = ffr.pt(lp);
        let wn = ffr.dir(nLocal);
        if (wn[2] < 0) wn = wn.map((x) => -x) as Vec3;
        const diff = Math.max(0, dot(wn, LIGHT));
        let sh = (0.42 + 0.78 * diff) * rnd(0.84, 1.18);
        if (rand() < 0.03) sh *= 1.45;
        col.put(
          col.pts,
          wp,
          [Math.min(1, c[0] * sh), Math.min(1, c[1] * sh), Math.min(1, c[2] * sh)],
          wn,
          rand(),
          flex
        );
        if (k % 34 === 0) col.samples.push(wp);
      }

      const nH = Math.floor(11 + 16 * (1 - s * 0.5));
      for (let h = 0; h < nH; h++) {
        const wp = ffr.pt([rnd(-bSize * 0.5, bSize * 0.5), rnd(-bSize * 0.4, bSize * 0.4), rnd(0, bSize * 0.5)]);
        const d = norm([
          Math.cos(ang) * 0.4 + rnd(-0.4, 0.4),
          -0.85 + rnd(-0.3, 0.3),
          Math.sin(ang) * 0.4 + rnd(-0.4, 0.4),
        ]);
        const len = rnd(0.04, 0.12) * (rand() < 0.12 ? 2.1 : 1.0);
        const seed = rand();
        col.put(col.hair, wp, cBase, d.map((x) => x * len) as Vec3, seed, 0);
        col.put(col.hair, wp, W.pearl, d.map((x) => x * len) as Vec3, seed, 1);
      }
    }
  }

  const racemes: { top: Vec3; len: number; rad: number; bx: number; bz: number; d: number }[] = [
    { top: [-1.42, 1.26, -0.22], len: 1.92, rad: 0.23, bx: -0.22, bz: 0.08, d: 30 },
    { top: [-1.06, 1.36, 0.06], len: 2.34, rad: 0.27, bx: -0.14, bz: 0.14, d: 38 },
    { top: [-0.56, 1.46, 0.24], len: 2.66, rad: 0.3, bx: -0.06, bz: 0.18, d: 44 },
    { top: [-0.08, 1.48, -0.18], len: 2.08, rad: 0.25, bx: 0.05, bz: -0.12, d: 34 },
    { top: [0.34, 1.42, 0.28], len: 2.74, rad: 0.31, bx: 0.14, bz: 0.1, d: 46 },
    { top: [0.88, 1.36, -0.02], len: 2.3, rad: 0.26, bx: 0.16, bz: -0.08, d: 38 },
    { top: [1.34, 1.26, -0.24], len: 1.84, rad: 0.22, bx: 0.22, bz: 0.05, d: 30 },
    { top: [-0.24, 1.4, 0.08], len: 1.65, rad: 0.21, bx: -0.1, bz: 0.15, d: 28 },
  ];
  for (const r of racemes) addRaceme(r.top, r.len, r.rad, r.bx, r.bz, r.d);

  for (let i = 0; i < 820; i++) {
    const p: Vec3 = [rnd(-1.85, 1.85), rnd(-1.7, 1.0), rnd(-0.6, 0.8)];
    const c = mix3(W.lilac, W.pearl, rand());
    col.put(col.pts, p, c.map((x) => x * rnd(0.55, 1.0)) as Vec3, norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]), rand(), 1.6);
  }

  addGossamerConnections(col, 2600, [0.8, 0.72, 1.0], "vertical");
  addGossamerConnections(col, 2400, [0.86, 0.8, 1.0], "horizontal");
  return col;
}

/* =========================================================================
   SPECIMEN 05: VELVET ROSES
   ========================================================================= */
function buildVelvetRoses(): GeometryCollection {
  seedRng(20260303);
  const col = createCollector();

  const R = {
    heart: [0.2, 0.01, 0.05] as Vec3,
    velvet: [0.68, 0.03, 0.15] as Vec3,
    crimson: [0.9, 0.09, 0.23] as Vec3,
    scarletEdge: [1.0, 0.44, 0.52] as Vec3,
    blushCore: [0.74, 0.14, 0.3] as Vec3,
    blushMid: [0.96, 0.48, 0.6] as Vec3,
    blushEdge: [1.0, 0.84, 0.88] as Vec3,
    leafD: [0.06, 0.2, 0.09] as Vec3,
    leafL: [0.22, 0.42, 0.16] as Vec3,
    leafRim: [0.48, 0.14, 0.18] as Vec3,
    stemD: [0.14, 0.22, 0.1] as Vec3,
    stemL: [0.34, 0.3, 0.16] as Vec3,
  };

  function addRoseBloom(
    center: Vec3,
    axis: Vec3,
    scale: number,
    opts: { petals?: number; blush?: boolean; bud?: boolean; ptsBudget?: number } = {}
  ) {
    const fr = makeFrame(center, axis);
    const nPetals = opts.petals || 44;
    const blush = !!opts.blush;
    const budMode = !!opts.bud;
    const baseAz = rnd(0, TAU);
    const ptsBudget = opts.ptsBudget || 56000;

    for (let i = 0; i < nPetals; i++) {
      const t = i / (nPetals - 1);
      const az = baseAz + i * 2.399963 + rnd(-0.07, 0.07);
      const L = scale * mix(0.4, 1.06, Math.pow(t, 0.72)) * rnd(0.94, 1.06);
      const W = L * mix(0.46, 0.64, t);
      const r0 = mix(0.014, 0.145, t * t);

      const phi0 = budMode ? mix(0.06, 0.34, t) : mix(0.07, 0.94, Math.pow(t, 1.15));
      const a1 = budMode ? mix(0.08, 0.28, t) : mix(0.12, 0.8, t);
      const a2 = budMode ? mix(-0.18, 0.12, t) : mix(-0.22, 0.98, Math.pow(t, 1.4));

      const pts = Math.floor((ptsBudget / nPetals) * mix(0.66, 1.38, t));
      const hairs = Math.floor(mix(32, 130, t));

      samplePetal(
        col,
        fr,
        {
          L,
          W,
          az,
          r0,
          phi0,
          a1,
          a2,
          wExp1: 0.64,
          wExp2: 0.56,
          tw: rnd(-0.25, 0.25) * t,
          k: mix(0.44, 0.22, t),
          lip: budMode ? 0.08 * t : mix(0.06, 0.36, t),
          ruf: mix(0.03, 0.15, t),
          fr: rnd(10, 16),
          ph: rnd(0, TAU),
          rib: 0.03,
        },
        (u, v, front) => {
          const av = Math.abs(v);
          const coreDark = (1 - smooth(0.0, 0.56, t)) * (1 - smooth(0.35, 0.95, u));
          let c: Vec3;
          if (blush) {
            c = mix3(R.blushCore, R.blushMid, smooth(0.12, 0.72, u) * 0.7 + t * 0.35);
            c = mix3(c, R.blushEdge, Math.max(smooth(0.72, 1.0, u), smooth(0.78, 1.0, av) * 0.72));
            c = mix3(c, R.heart, coreDark * 0.52);
          } else {
            c = mix3(R.velvet, R.crimson, smooth(0.14, 0.74, u) * 0.75 + t * 0.25);
            c = mix3(c, R.scarletEdge, Math.max(smooth(0.74, 1.0, u) * 0.82, smooth(0.82, 1.0, av) * 0.58));
            c = mix3(c, R.heart, coreDark * 0.76);
            if (!front) c = mix3(c, R.heart, 0.36);
          }
          return c;
        },
        pts,
        hairs,
        {
          ambient: 0.34,
          diffuse: 0.86,
          rimBoost: 0.3,
          edgeSheen: 0.12,
          veinFreq: 18,
          veinStrength: 0.09,
          flexBase: 0.24,
          flexTip: 0.75 + t * 0.45,
          hairBase: blush ? [0.96, 0.62, 0.72] : [0.92, 0.22, 0.36],
          hairTip: blush ? [1.0, 0.92, 0.95] : [1.0, 0.72, 0.78],
          hairLen: 0.036,
          sampleStride: 32,
        }
      );
    }

    for (let s = 0; s < 5; s++) {
      const az = baseAz + (s * TAU) / 5 + rnd(-0.1, 0.1);
      samplePetal(
        col,
        fr,
        {
          L: scale * 0.54,
          W: scale * 0.115,
          az,
          r0: 0.06,
          phi0: budMode ? 0.38 : 1.45,
          a1: budMode ? 0.35 : 0.65,
          a2: 0.4,
          k: 0.3,
          ruf: 0.07,
        },
        (u) => mix3(R.leafD, R.leafL, 0.3 + 0.5 * u),
        780,
        26,
        { flexBase: 0.2, flexTip: 0.6, sampleStride: 30, hairBase: [0.35, 0.55, 0.26], hairTip: [0.6, 0.78, 0.45] }
      );
    }
  }

  function addRoseLeaf(origin: Vec3, axis: Vec3, az: number, L: number) {
    const fr = makeFrame(origin, axis);
    samplePetal(
      col,
      fr,
      {
        L,
        W: L * 0.33,
        az,
        phi0: rnd(0.85, 1.15),
        a1: rnd(0.3, 0.55),
        a2: 0.2,
        wExp1: 0.72,
        wExp2: 0.66,
        k: 0.34,
        ruf: 0.14,
        fr: 28,
        ph: rnd(0, TAU),
      },
      (u, v) => {
        const av = Math.abs(v);
        let c = mix3(R.leafD, R.leafL, 0.2 + 0.56 * u * rand());
        if (av < 0.06) c = mix3(c, [0.42, 0.6, 0.26], 0.58);
        if (av > 0.85) c = mix3(c, R.leafRim, smooth(0.85, 1.0, av) * 0.68);
        return c;
      },
      3400,
      85,
      {
        flexBase: 0.18,
        flexTip: 0.62,
        veinFreq: 14,
        veinStrength: 0.14,
        sampleStride: 30,
        hairBase: [0.35, 0.48, 0.24],
        hairTip: [0.7, 0.42, 0.44],
      }
    );
  }

  const root: Vec3 = [0.05, -2.55, -0.3];
  const hero = { c: [0.06, 0.22, 0.22] as Vec3, a: [0.08, 0.12, 0.99] as Vec3, s: 0.98 };
  const secondary = { c: [-0.72, 0.84, -0.06] as Vec3, a: [-0.52, 0.35, 0.78] as Vec3, s: 0.75, blush: true };
  const lower = { c: [0.76, -0.68, 0.06] as Vec3, a: [0.48, -0.28, 0.83] as Vec3, s: 0.8 };
  const bud1 = { c: [-0.62, -0.58, 0.02] as Vec3, a: [-0.46, 0.65, 0.6] as Vec3, s: 0.55, bud: true };
  const bud2 = { c: [0.58, 0.98, -0.22] as Vec3, a: [0.35, 0.86, 0.36] as Vec3, s: 0.48, bud: true };

  for (const f of [hero, secondary, lower, bud1, bud2]) {
    const ax = norm(f.a);
    const ctrl: Vec3 = [f.c[0] - ax[0] * 0.55, f.c[1] - ax[1] * 0.55 - 0.45, f.c[2] - ax[2] * 0.55];
    addStem(col, f.c, ctrl, root, 0.024, 0.038, 2800, R.stemD, R.stemL, 0.16);
  }

  addRoseLeaf([-0.15, 0.75, -0.25], [-0.4, 0.8, 0.4], 0.4, 0.64);
  addRoseLeaf([0.48, 0.68, -0.22], [0.65, 0.65, 0.35], -0.2, 0.66);
  addRoseLeaf([0.22, -0.55, -0.24], [0.6, 0.5, 0.45], 0.2, 0.7);
  addRoseLeaf([-0.22, -0.95, -0.22], [-0.7, 0.4, 0.45], 2.9, 0.68);
  addRoseLeaf([0.12, -1.42, -0.25], [0.5, 0.3, 0.5], 0.1, 0.64);
  addRoseLeaf([-0.38, 0.15, -0.26], [-0.8, 0.4, 0.3], 2.5, 0.6);

  addRoseBloom(hero.c, hero.a, hero.s, { petals: 46, ptsBudget: 58000 });
  addRoseBloom(secondary.c, secondary.a, secondary.s, { petals: 38, blush: true, ptsBudget: 40000 });
  addRoseBloom(lower.c, lower.a, lower.s, { petals: 38, ptsBudget: 40000 });
  addRoseBloom(bud1.c, bud1.a, bud1.s, { petals: 22, bud: true, blush: true, ptsBudget: 16000 });
  addRoseBloom(bud2.c, bud2.a, bud2.s, { petals: 20, bud: true, ptsBudget: 14000 });

  for (let i = 0; i < 560; i++) {
    const p: Vec3 = [rnd(-1.6, 1.6), rnd(-1.6, 1.6), rnd(-0.5, 0.8)];
    const c: Vec3 = rand() < 0.5 ? [1.0, 0.55, 0.62] : [1.0, 0.84, 0.72];
    col.put(col.pts, p, c.map((x) => x * rnd(0.45, 0.95)) as Vec3, norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]), rand(), 1.5);
  }

  addGossamerConnections(col, 4200, [0.96, 0.72, 0.78], "horizontal");
  return col;
}

/* =========================================================================
   SPECIMEN 06: WEEPING SAKURA
   ========================================================================= */
function buildSakura(): GeometryCollection {
  seedRng(20260404);
  const col = createCollector();

  const S = {
    barkD: [0.13, 0.09, 0.09] as Vec3,
    barkL: [0.38, 0.3, 0.28] as Vec3,
    eye: [0.92, 0.3, 0.52] as Vec3,
    blush: [1.0, 0.76, 0.86] as Vec3,
    snow: [1.0, 0.96, 0.98] as Vec3,
    budPink: [0.96, 0.46, 0.66] as Vec3,
    gold: [1.0, 0.84, 0.3] as Vec3,
  };

  addStem(col, [-2.18, -1.35, -0.35], [-0.35, -0.15, 0.1], [1.68, 1.06, -0.05], 0.086, 0.022, 8500, S.barkD, S.barkL, 0.08);
  addStem(col, [-0.52, -0.28, -0.04], [-0.95, 0.48, 0.2], [-1.36, 1.2, 0.15], 0.042, 0.012, 3600, S.barkD, S.barkL, 0.12);
  addStem(col, [0.24, 0.24, 0.04], [0.85, -0.15, 0.24], [1.52, -0.68, 0.14], 0.036, 0.011, 3400, S.barkD, S.barkL, 0.14);
  addStem(col, [0.68, 0.52, 0.02], [0.45, 1.12, 0.16], [0.12, 1.5, 0.08], 0.028, 0.01, 2800, S.barkD, S.barkL, 0.15);
  addStem(col, [-1.05, -0.65, -0.16], [-0.25, -0.95, 0.15], [0.45, -1.25, 0.12], 0.034, 0.011, 2900, S.barkD, S.barkL, 0.14);

  function addSakuraBloom(center: Vec3, axis: Vec3, L: number, ptsPerPetal = 1650) {
    const fr = makeFrame(center, axis);
    const baseAz = rnd(0, TAU);
    for (let i = 0; i < 5; i++) {
      const az = baseAz + (i * TAU) / 5 + rnd(-0.07, 0.07);
      samplePetal(
        col,
        fr,
        {
          L: L * rnd(0.92, 1.08),
          W: L * rnd(0.36, 0.43),
          az,
          r0: 0.04,
          phi0: rnd(0.95, 1.18),
          a1: rnd(0.28, 0.52),
          a2: rnd(0.15, 0.42),
          wExp1: 0.68,
          wExp2: 0.58,
          notch: 0.17,
          tw: rnd(-0.22, 0.22),
          k: 0.26,
          ruf: 0.055,
          rib: 0.04,
        },
        (u, v) => {
          let c = mix3(S.blush, S.snow, smooth(0.2, 0.88, u));
          const eye = (1 - smooth(0.05, 0.38, u)) * (1 - smooth(0.1, 0.66, Math.abs(v)));
          c = mix3(c, S.eye, eye * 0.94);
          return c;
        },
        ptsPerPetal,
        78,
        {
          ambient: 0.46,
          diffuse: 0.74,
          rimBoost: 0.26,
          veinFreq: 14,
          veinStrength: 0.1,
          flexBase: 0.38,
          flexTip: 1.15,
          hairBase: [1.0, 0.82, 0.9],
          hairTip: [1.0, 0.98, 1.0],
          hairLen: 0.055,
          sampleStride: 24,
        }
      );
    }

    for (let s = 0; s < 20; s++) {
      const a = (s * TAU) / 20 + rnd(-0.14, 0.14);
      const len = L * rnd(0.36, 0.56);
      const spread = rnd(0.35, 0.65);
      const ca = Math.cos(a),
        sa = Math.sin(a);
      for (let k = 0; k < 36; k++) {
        const t = rand();
        const p: Vec3 = [ca * spread * len * t, sa * spread * len * t, len * t * (1 - 0.15 * t)];
        const c = t > 0.8 ? S.gold : mix3(S.eye, S.snow, t);
        col.put(col.pts, fr.pt(p), c, fr.dir([ca, sa, 0.6]), rand(), 0.55 + t * 0.8);
      }
    }
  }

  function addSakuraBud(center: Vec3, axis: Vec3, L: number) {
    const fr = makeFrame(center, axis);
    for (let i = 0; i < 950; i++) {
      const s = rand(),
        th = rnd(0, TAU);
      const rad = 0.34 * L * Math.pow(Math.sin(PI * Math.pow(s, 0.76)), 0.75);
      const p = fr.pt([rad * Math.cos(th), rad * Math.sin(th), s * L]);
      const n = fr.dir(norm([Math.cos(th), Math.sin(th), 0.2 - s * 0.4]));
      const c = mix3([0.52, 0.2, 0.26], S.budPink, smooth(0.15, 0.72, s));
      const sh = (0.4 + 0.72 * Math.max(0, dot(n, LIGHT))) * rnd(0.85, 1.15);
      col.put(col.pts, p, c.map((x) => Math.min(1, x * sh)) as Vec3, n, rand(), 0.45 + s * 0.4);
    }
  }

  const blossoms: { c: Vec3; a: Vec3; L: number }[] = [
    { c: [-0.95, 0.98, 0.24], a: [-0.35, 0.25, 0.9], L: 0.45 },
    { c: [-1.25, 0.72, 0.18], a: [-0.62, -0.15, 0.77], L: 0.39 },
    { c: [-0.72, 0.46, 0.28], a: [-0.18, 0.1, 0.98], L: 0.47 },
    { c: [-0.34, 0.02, 0.22], a: [-0.25, -0.35, 0.9], L: 0.43 },
    { c: [0.18, 0.38, 0.26], a: [0.15, 0.18, 0.97], L: 0.51 },
    { c: [0.58, 0.88, 0.2], a: [0.25, 0.4, 0.88], L: 0.46 },
    { c: [0.22, 1.26, 0.18], a: [-0.12, 0.55, 0.82], L: 0.41 },
    { c: [1.05, 0.76, 0.16], a: [0.42, 0.25, 0.87], L: 0.47 },
    { c: [1.46, 0.95, 0.08], a: [0.55, 0.32, 0.77], L: 0.39 },
    { c: [0.88, -0.14, 0.32], a: [0.35, -0.15, 0.92], L: 0.48 },
    { c: [1.34, -0.54, 0.24], a: [0.52, -0.32, 0.79], L: 0.43 },
    { c: [0.42, -0.78, 0.26], a: [0.12, -0.45, 0.88], L: 0.45 },
    { c: [-0.18, -0.88, 0.22], a: [-0.25, -0.38, 0.89], L: 0.41 },
    { c: [-0.78, -0.58, 0.12], a: [-0.45, -0.25, 0.85], L: 0.43 },
    { c: [0.64, 0.24, 0.16], a: [0.3, -0.1, 0.95], L: 0.39 },
    { c: [-0.52, 0.84, 0.14], a: [-0.12, 0.42, 0.88], L: 0.38 },
    { c: [1.14, 0.36, 0.22], a: [0.45, 0.08, 0.89], L: 0.4 },
    { c: [-1.12, -0.88, 0.06], a: [-0.58, -0.32, 0.74], L: 0.37 },
  ];
  for (const b of blossoms) addSakuraBloom(b.c, b.a, b.L, 1620);

  const buds: { c: Vec3; a: Vec3; L: number }[] = [
    { c: [-1.36, 1.22, 0.16], a: [-0.4, 0.8, 0.4], L: 0.23 },
    { c: [0.06, 1.52, 0.1], a: [-0.2, 0.9, 0.3], L: 0.21 },
    { c: [1.58, -0.72, 0.16], a: [0.7, -0.5, 0.4], L: 0.23 },
    { c: [0.52, -1.26, 0.14], a: [0.6, -0.6, 0.4], L: 0.21 },
    { c: [-1.42, 0.96, 0.12], a: [-0.6, 0.5, 0.4], L: 0.19 },
  ];
  for (const b of buds) addSakuraBud(b.c, b.a, b.L);

  for (let i = 0; i < 18; i++) {
    const p: Vec3 = [rnd(-1.65, 1.65), rnd(-1.45, 1.38), rnd(-0.2, 0.75)];
    const fr = makeFrame(p, norm([rnd(-1, 1), rnd(-1, 1), rnd(0.3, 1.2)]));
    samplePetal(
      col,
      fr,
      { L: rnd(0.16, 0.25), W: rnd(0.07, 0.1), az: rnd(0, TAU), phi0: 1.0, a1: 0.3, a2: 0.2, notch: 0.17, k: 0.25 },
      (u) => mix3(S.blush, S.snow, smooth(0.15, 0.85, u)),
      340,
      18,
      { flexBase: 1.45, flexTip: 1.85, sampleStride: 36, hairBase: [1, 0.88, 0.93], hairTip: [1, 1, 1] }
    );
  }

  addGossamerConnections(col, 4000, [1.0, 0.86, 0.92], "horizontal");
  return col;
}

/* =========================================================================
   SPECIMEN 07: SACRED MOON LOTUS
   ========================================================================= */
function buildMoonLotus(): GeometryCollection {
  seedRng(20260505);
  const col = createCollector();

  const L = {
    cream: [0.99, 0.96, 0.9] as Vec3,
    pearl: [0.98, 0.92, 0.96] as Vec3,
    roseTip: [0.96, 0.42, 0.68] as Vec3,
    deepTip: [0.84, 0.18, 0.48] as Vec3,
    podGold: [0.86, 0.78, 0.24] as Vec3,
    podJade: [0.54, 0.68, 0.24] as Vec3,
    padD: [0.06, 0.26, 0.22] as Vec3,
    padL: [0.22, 0.5, 0.36] as Vec3,
    vein: [0.48, 0.74, 0.54] as Vec3,
  };

  function addLotusPad(center: Vec3, axis: Vec3, rad: number, nPts: number) {
    const fr = makeFrame(center, axis);
    for (let i = 0; i < nPts; i++) {
      const r = Math.sqrt(rand());
      const th = rnd(0, TAU);
      const cleft = 1.0 - 0.14 * Math.exp(-Math.pow(((th + PI) % TAU) - PI, 2) / 0.04);
      const rr = r * rad * cleft;
      const rimWave =
        0.08 * rad * Math.pow(r, 2.4) * (Math.sin(th * 7 + 1.2) * 0.6 + Math.cos(th * 11) * 0.4) +
        0.1 * rad * Math.pow(r, 3.0);
      const p = fr.pt([rr * Math.cos(th), rr * Math.sin(th), rimWave]);
      const n = fr.dir(norm([-Math.cos(th) * r * 0.25, -Math.sin(th) * r * 0.25, 1.0]));
      const veinVal = Math.pow(Math.abs(Math.cos(th * 10)), 26) * smooth(0.06, 0.92, r);
      let c = mix3(L.padD, L.padL, 0.22 + 0.55 * r + rand() * 0.2);
      c = mix3(c, L.vein, veinVal * 0.72);
      if (r < 0.09) c = mix3(c, L.podGold, (1 - r / 0.09) * 0.58);
      const diff = Math.max(0, dot(n, LIGHT));
      const sh = (0.34 + 0.75 * diff) * rnd(0.84, 1.15);
      col.put(col.pts, p, c.map((x) => Math.min(1, x * sh)) as Vec3, n, rand(), 0.25 + r * 0.45);
      if (i % 34 === 0) col.samples.push(p);
    }
  }

  addLotusPad([0.22, -0.78, -0.35], [0.12, 0.88, 0.46], 1.3, 17000);
  addLotusPad([-0.92, -0.52, -0.52], [-0.18, 0.85, 0.5], 0.94, 11000);

  addStem(col, [0.08, -0.45, 0.06], [0.02, -1.35, -0.1], [-0.05, -2.4, -0.25], 0.032, 0.038, 2400, [0.12, 0.3, 0.2], [0.3, 0.5, 0.3], 0.14);
  addStem(col, [-0.88, 0.72, -0.08], [-0.72, -0.45, -0.22], [-0.25, -2.4, -0.32], 0.022, 0.03, 2400, [0.12, 0.3, 0.2], [0.3, 0.5, 0.3], 0.18);

  const lotusCenter: Vec3 = [0.08, -0.32, 0.12];
  const lotusAxis: Vec3 = [-0.06, 0.68, 0.73];
  const lfr = makeFrame(lotusCenter, lotusAxis);

  const tiers = [
    { count: 6, L: 0.64, W: 0.24, phi0: 0.28, a1: 0.2, a2: -0.24, n: 3400, h: 170, off: 0.2 },
    { count: 8, L: 0.78, W: 0.29, phi0: 0.5, a1: 0.32, a2: -0.06, n: 4000, h: 210, off: PI / 8 },
    { count: 10, L: 0.95, W: 0.34, phi0: 0.78, a1: 0.42, a2: 0.14, n: 4400, h: 240, off: PI / 10 },
    { count: 12, L: 1.06, W: 0.37, phi0: 1.12, a1: 0.44, a2: 0.38, n: 4200, h: 260, off: PI / 12 },
  ];
  for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
    const tr = tiers[tIdx];
    for (let i = 0; i < tr.count; i++) {
      const az = tr.off + (i * TAU) / tr.count + rnd(-0.05, 0.05);
      samplePetal(
        col,
        lfr,
        {
          L: tr.L * rnd(0.95, 1.05),
          W: tr.W * rnd(0.94, 1.06),
          az,
          r0: 0.12 + tIdx * 0.035,
          phi0: tr.phi0 + rnd(-0.05, 0.05),
          a1: tr.a1,
          a2: tr.a2,
          wExp1: 0.76,
          wExp2: 0.74,
          k: 0.54 - tIdx * 0.07,
          ruf: 0.045,
          rib: 0.05,
        },
        (u, v) => {
          const av = Math.abs(v);
          const vein = Math.pow(Math.abs(Math.sin(v * 15)), 6) * 0.18;
          let c = mix3(L.cream, L.pearl, smooth(0.12, 0.65, u));
          c = mix3(c, L.roseTip, smooth(0.44, 0.95, u) * (0.78 + 0.22 * (1 - av)));
          c = mix3(c, L.deepTip, smooth(0.84, 1.0, u) * (1 - av * 0.7) * 0.68);
          if (u < 0.25) c = mix3(c, L.podGold, (1 - u / 0.25) * 0.4);
          c = [Math.min(1, c[0] + vein * 0.25), Math.min(1, c[1] + vein * 0.1), Math.min(1, c[2] + vein * 0.2)];
          return c;
        },
        tr.n,
        tr.h,
        {
          ambient: 0.44,
          diffuse: 0.76,
          rimBoost: 0.3,
          edgeSheen: 0.12,
          flexBase: 0.25,
          flexTip: 0.85 + tIdx * 0.12,
          hairBase: [1.0, 0.72, 0.86],
          hairTip: [1.0, 0.96, 1.0],
          hairLen: 0.045,
          sampleStride: 28,
        }
      );
    }
  }

  for (let i = 0; i < 5200; i++) {
    const top = rand() < 0.55;
    let p: Vec3, n: Vec3, c: Vec3;
    if (top) {
      const r = Math.sqrt(rand()) * 0.22;
      const th = rnd(0, TAU);
      p = [r * Math.cos(th), r * Math.sin(th), 0.28 + 0.02 * (1 - r / 0.22)];
      n = [0, 0, 1];
      const pit = Math.sin(p[0] * 44) * Math.sin(p[1] * 44) > 0.6 && r < 0.18;
      c = pit ? [0.34, 0.3, 0.09] : mix3(L.podGold, [0.98, 0.9, 0.36], rand());
    } else {
      const h = rand();
      const r = mix(0.09, 0.22, h);
      const th = rnd(0, TAU);
      p = [r * Math.cos(th), r * Math.sin(th), h * 0.28];
      n = norm([Math.cos(th), Math.sin(th), -0.3]);
      c = mix3(L.podJade, L.podGold, h);
    }
    const wn = lfr.dir(n);
    const sh = (0.45 + 0.68 * Math.max(0, dot(wn, LIGHT))) * rnd(0.85, 1.15);
    col.put(col.pts, lfr.pt(p), c.map((x) => Math.min(1, x * sh)) as Vec3, wn, rand(), 0.35);
  }

  for (let s = 0; s < 64; s++) {
    const a = (s * TAU) / 64 + rnd(-0.04, 0.04);
    const ca = Math.cos(a),
      sa = Math.sin(a);
    for (let k = 0; k < 52; k++) {
      const t = rand();
      const r = 0.2 + t * 0.145;
      const z = 0.06 + t * 0.33 + Math.sin(t * PI) * 0.05;
      const c: Vec3 = t > 0.78 ? [1.0, 0.84, 0.18] : [0.98, 0.94, 0.62];
      col.put(col.pts, lfr.pt([ca * r, sa * r, z]), c, lfr.dir([ca, sa, 0.5]), rand(), 0.55 + t * 0.85);
    }
  }

  const bfr = makeFrame([-0.88, 0.72, -0.08], [-0.15, 0.94, 0.3]);
  for (let i = 0; i < 7; i++) {
    samplePetal(
      col,
      bfr,
      {
        L: 0.64,
        W: 0.23,
        az: (i * TAU) / 7,
        r0: 0.03,
        phi0: 0.24,
        a1: 0.18,
        a2: -0.32,
        wExp1: 0.74,
        wExp2: 0.72,
        k: 0.56,
      },
      (u) => mix3(L.cream, L.roseTip, smooth(0.18, 0.85, u)),
      1650,
      65,
      { flexBase: 0.3, flexTip: 0.85, hairBase: [1, 0.72, 0.84], hairTip: [1, 0.96, 1] }
    );
  }

  for (let i = 0; i < 650; i++) {
    const p: Vec3 = [rnd(-1.7, 1.7), rnd(-1.4, 1.3), rnd(-0.6, 0.7)];
    const c: Vec3 = rand() < 0.45 ? [0.72, 0.96, 0.92] : [1.0, 0.84, 0.92];
    col.put(col.pts, p, c.map((x) => x * rnd(0.45, 0.95)) as Vec3, norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]), rand(), 1.6);
  }

  addGossamerConnections(col, 4400, [0.92, 0.86, 0.96], "horizontal");
  return col;
}

export const SPECIMENS: SpecimenMeta[] = [
  {
    id: "white-lilies",
    name: "White Lilies",
    latin: "Lilium candidum",
    desc: "Luminous ivory trumpets with celadon throats and saffron pollen, suspended in gossamer threads.",
    symbolism: "Devotion, quiet grace & pure remembrance",
    dot: "#f5f7ea",
    glow: [0.96, 1.0, 0.92],
    camY: 0.16,
    zoom: 1.0,
    build: buildWhiteLilies,
  },
  {
    id: "red-spider-lily",
    name: "Red Spider Lily",
    latin: "Lycoris radiata · Higanbana",
    desc: "Crimson recurved ribbons and sweeping scarlet filaments tipped with ember-gold pollen.",
    symbolism: "Fierce longing, fate & unforgettable memory",
    dot: "#ff2e36",
    glow: [1.0, 0.38, 0.32],
    camY: 0.2,
    zoom: 0.95,
    build: () => buildSpiderLily(false),
  },
  {
    id: "blue-spider-lily",
    name: "Blue Spider Lily",
    latin: "Lycoris caerulea · Aoi Higanbana",
    desc: "Mythic moonlit sapphire and ice-cyan spider tepals crowned with silver-blue arcing filaments.",
    symbolism: "Rare wonder, unspoken promise & starlight",
    dot: "#58b8ff",
    glow: [0.56, 0.88, 1.0],
    camY: 0.2,
    zoom: 0.95,
    build: () => buildSpiderLily(true),
  },
  {
    id: "wisteria",
    name: "Wisteria",
    latin: "Wisteria sinensis",
    desc: "Cascading curtains of amethyst, lilac, and moon-pearl florets draped from a gnarled vine.",
    symbolism: "Enduring tenderness & poetic devotion",
    dot: "#b18cff",
    glow: [0.76, 0.62, 1.0],
    camY: 0.1,
    zoom: 0.94,
    build: buildWisteria,
  },
  {
    id: "velvet-roses",
    name: "Velvet Roses",
    latin: "Rosa damascena",
    desc: "Fibonacci-spiraled crimson and blush damask blooms with rolled velvet margins and crimson-edged foliage.",
    symbolism: "Deep affection, admiration & timeless warmth",
    dot: "#f24365",
    glow: [1.0, 0.48, 0.58],
    camY: 0.12,
    zoom: 1.04,
    build: buildVelvetRoses,
  },
  {
    id: "sakura",
    name: "Sakura",
    latin: "Prunus serrulata",
    desc: "Notched five-petal cherry blossoms perched along a gnarled bough with free-drifting spring petals.",
    symbolism: "Fleeting beauty, renewal & gentle joy",
    dot: "#ffb8d2",
    glow: [1.0, 0.82, 0.9],
    camY: 0.05,
    zoom: 0.96,
    build: buildSakura,
  },
  {
    id: "moon-lotus",
    name: "Moon Lotus",
    latin: "Nelumbo nucifera",
    desc: "Four-tiered opalescent rose-tipped petals blooming around a golden seed crown over jade lily pads.",
    symbolism: "Serenity, clarity & resilience",
    dot: "#f79bc4",
    glow: [1.0, 0.82, 0.94],
    camY: 0.15,
    zoom: 1.02,
    build: buildMoonLotus,
  },
];

export function getSpecimenById(id: string): SpecimenMeta {
  return SPECIMENS.find((s) => s.id === id) || SPECIMENS[0];
}
