"use client";

import { useEffect, useRef, useState } from "react";
import { buildBouquet, getSpecimenById, GeometryCollection } from "@/lib/herbarium/specimens";

interface BufferEntry {
  b: WebGLBuffer;
  n: number;
}

interface SpecimenBuffers {
  pts: BufferEntry;
  hair: BufferEntry;
  conn: BufferEntry;
}

interface HerbariumCanvasProps {
  specimenId: string;
  bouquetIds?: string[];
  petalTint?: string;
  showThreads: boolean;
  paused: boolean;
  resetSignal: number;
  interactive?: boolean;
  onPointCountChange?: (grains: number) => void;
  onFirstInteract?: () => void;
}

const TINT_MAP: Record<string, { col: [number, number, number]; amt: number }> = {
  natural: { col: [1, 1, 1], amt: 0.0 },
  "moonlight-gold": { col: [1.0, 0.86, 0.48], amt: 0.24 },
  "twilight-rose": { col: [1.0, 0.56, 0.72], amt: 0.24 },
  "celadon-mist": { col: [0.58, 0.96, 0.82], amt: 0.22 },
  "starlight-blue": { col: [0.54, 0.82, 1.0], amt: 0.24 },
};

const VS = `
  attribute vec3 aPos;
  attribute vec3 aCol;
  attribute vec3 aVec;
  attribute vec2 aSF;

  uniform mat3 uR;
  uniform float uT;
  uniform float uF;
  uniform float uAsp;
  uniform float uPs;
  uniform float uAlpha;
  uniform float uBias;
  uniform float uHair;
  uniform float uCamY;
  uniform float uLayer;
  uniform float uAppear;

  uniform vec2 uCursor;
  uniform vec2 uCursorVel;
  uniform float uCursorOn;
  uniform vec3 uGlowCol;
  uniform vec3 uTintCol;
  uniform float uTintAmt;

  varying vec4 vC;
  varying float vLayer;
  varying float vSpark;

  vec3 flow(vec3 p, float t) {
    return vec3(
      sin(p.y * 1.9 + t * 0.55) + 0.6 * sin(p.z * 3.1 + p.x * 1.3 + t * 0.37),
      sin(p.x * 2.2 + t * 0.47 + 1.7) + 0.6 * sin(p.z * 2.7 - t * 0.41 + p.y * 0.9),
      sin(p.x * 2.9 + p.y * 1.1 + t * 0.43) + 0.6 * sin(p.y * 2.5 - t * 0.52)
    );
  }

  void main() {
    float isFoliage = step(1.5, aSF.x);
    float s = fract(aSF.x);
    float flag = aSF.y;
    float isHair = step(0.5, uLayer) * step(uLayer, 1.5);
    float tip = isHair * flag;
    float flex = isHair > 0.5 ? (0.45 + 1.15 * tip) : flag;
    float isSparkle = smoothstep(1.32, 1.68, flag) * (1.0 - step(0.5, uLayer));

    vec3 p = aPos;

    p += 0.040 * flow(p, uT);
    p += 0.010 * flow(p * 3.7 + 4.0, uT * 1.85);
    p += 0.0028 * vec3(
      sin(uT * 2.3 + s * 90.0),
      cos(uT * 2.9 + s * 70.0),
      sin(uT * 1.7 + s * 50.0)
    );

    if (isHair > 0.5) {
      vec3 hv = aVec * uHair * (0.72 + 0.48 * sin(uT * 1.45 + s * 40.0));
      hv += length(aVec) * 0.36 * vec3(
        sin(uT * 2.1 + s * 61.0),
        cos(uT * 1.7 + s * 47.0),
        sin(uT * 1.3 + s * 29.0)
      );
      p += tip * hv;
    }

    float disperse = (1.0 - uAppear);
    if (disperse > 0.001) {
      float d2 = disperse * disperse;
      vec3 driftDir = vec3(
        sin(s * 57.3 + p.y * 2.1),
        cos(s * 43.1 + p.x * 2.3) + 0.35,
        sin(s * 29.7 + p.z * 2.5)
      );
      p += driftDir * d2 * 1.35;
    }

    vec3 q = uR * p;
    float wBase = max(1.8, 6.0 - q.z);

    vec2 screenNDC = vec2(q.x * uF / (uAsp * wBase), (q.y + uCamY) * uF / wBase);
    vec2 diff = screenNDC - uCursor;
    diff.x *= uAsp;
    float dist = length(diff);
    vec2 dir = dist > 0.0005 ? (diff / dist) : vec2(0.0, 1.0);

    float radius = 0.28;
    float inf = smoothstep(radius, 0.0, dist) * uCursorOn;
    float inf2 = inf * inf;
    float hairBoost = 1.0 + 0.45 * tip;

    vec2 push = dir * inf2 * 0.085 * flex * hairBoost;
    vec2 wake = vec2(uCursorVel.x * uAsp, uCursorVel.y) * inf * 0.36 * flex * hairBoost;
    float flutter = sin(uT * 5.2 + s * 38.0) * inf * 0.009 * flex;

    q.x += (push.x + wake.x) / max(0.75, uAsp * 0.8) + flutter;
    q.y += push.y + wake.y + cos(uT * 4.8 + s * 31.0) * inf * 0.008 * flex;
    q.z -= inf2 * 0.065 * flex;

    float w = max(1.6, 6.0 - q.z);
    gl_Position = vec4(q.x * uF / uAsp, (q.y + uCamY) * uF, (-q.z * 0.15 - uBias) * w, w);

    float twinkle = 1.0 + 0.24 * isSparkle * sin(uT * 3.1 + s * 77.0);
    float sizeBoost = (1.0 + inf * 0.12) * (1.0 + 0.22 * isSparkle) * twinkle;
    gl_PointSize = clamp(uPs * sizeBoost * 6.0 / w, 1.2, 7.2);

    float tintMask = (1.0 - isFoliage) * uTintAmt;
    vec3 tinted = mix(aCol, aCol * uTintCol * 1.18, tintMask);

    // Dynamic camera-space rim light & subsurface translucency for point clouds
    vec3 shaded = tinted;
    if (uLayer < 0.5 && dot(aVec, aVec) > 0.0001) {
      vec3 wn = normalize(uR * aVec);
      vec3 keyDir = normalize(vec3(-0.34, 0.58, 0.74));
      float wrap = 0.5 + 0.5 * dot(wn, keyDir);
      float fresnel = pow(1.0 - clamp(abs(wn.z), 0.0, 1.0), 2.3);
      float backlit = pow(clamp(-wn.z * 0.5 + 0.5, 0.0, 1.0), 2.0) * 0.14 * (1.0 - isFoliage);
      shaded = tinted * (0.86 + 0.22 * wrap) + tinted * fresnel * (0.24 * (1.0 - isFoliage) + 0.08 * isFoliage) + uGlowCol * backlit;
    }

    vec3 finalCol = min(vec3(1.0), shaded + uGlowCol * (inf * 0.095 + 0.08 * isSparkle * twinkle));
    float alpha = uAlpha * (1.0 - 0.45 * tip) * smoothstep(0.0, 0.75, uAppear);
    vC = vec4(finalCol, alpha);
    vLayer = uLayer;
    vSpark = isSparkle;
  }
`;

const FS = `
  precision mediump float;
  varying vec4 vC;
  varying float vLayer;
  varying float vSpark;
  void main() {
    if (vLayer < 0.5) {
      vec2 uv = gl_PointCoord - vec2(0.5);
      float d = dot(uv, uv) * 4.0;
      if (d > 0.92) discard;
      float core = exp(-d * 2.5);
      float edgeFade = smoothstep(0.92, 0.12, d);
      vec3 col = vC.rgb * (0.64 + 0.52 * core + 0.22 * vSpark * core) * mix(0.76, 1.0, edgeFade);
      gl_FragColor = vec4(min(vec3(1.0), col), vC.a);
    } else {
      gl_FragColor = vC;
    }
  }
`;

const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export default function HerbariumCanvas({
  specimenId,
  bouquetIds,
  petalTint = "natural",
  showThreads,
  paused,
  resetSignal,
  interactive = true,
  onPointCountChange,
  onFirstInteract,
}: HerbariumCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const activeIds =
    bouquetIds && bouquetIds.length > 1 ? bouquetIds : [specimenId];
  const specimenKey = activeIds.join("+");

  const propsRef = useRef({
    specimenId,
    activeIds,
    specimenKey,
    petalTint,
    showThreads,
    paused,
    interactive,
    onPointCountChange,
    onFirstInteract,
  });
  propsRef.current = {
    specimenId,
    activeIds,
    specimenKey,
    petalTint,
    showThreads,
    paused,
    interactive,
    onPointCountChange,
    onFirstInteract,
  };

  const simRef = useRef({
    currentId: "",
    currentKey: "",
    buffers: null as SpecimenBuffers | null,
    appear: 0,
    t: 0,
    lastTime: 0,
    orbitY: 0,
    orbitX: 0,
    targetOrbitY: 0,
    targetOrbitX: 0,
    zoom: 1.0,
    targetZoom: 1.0,
    cursorX: 0,
    cursorY: 0,
    targetCursorX: 0,
    targetCursorY: 0,
    cursorVelX: 0,
    cursorVelY: 0,
    cursorOn: 0,
    targetCursorOn: 0,
    dragging: false,
    lastPtrX: 0,
    lastPtrY: 0,
    interacted: false,
  });

  const bufferCacheRef = useRef<Map<string, SpecimenBuffers>>(new Map());
  const loadSpecimenRef = useRef<((ids: string[], key: string) => void) | null>(null);

  // Sync specimen or bouquet selection
  useEffect(() => {
    if (loadSpecimenRef.current) {
      loadSpecimenRef.current(activeIds, specimenKey);
    }
  }, [specimenKey]);

  // Reset camera orientation when requested
  useEffect(() => {
    if (resetSignal > 0) {
      const spec = getSpecimenById(propsRef.current.specimenId);
      simRef.current.targetOrbitX = 0;
      simRef.current.targetOrbitY = 0;
      simRef.current.targetZoom =
        propsRef.current.activeIds.length > 1 ? Math.min(0.78, spec.zoom) : spec.zoom;
    }
  }, [resetSignal]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = cv.getContext("webgl", {
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: false,
      });
      if (!gl) throw new Error("WebGL context creation returned null.");
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : "Unable to start WebGL.");
      return;
    }

    const compileShader = (type: number, src: string) => {
      const s = gl!.createShader(type);
      if (!s) throw new Error("Failed to allocate shader.");
      gl!.shaderSource(s, src);
      gl!.compileShader(s);
      if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) {
        throw new Error(gl!.getShaderInfoLog(s) || "Shader compile error");
      }
      return s;
    };

    let prog: WebGLProgram;
    try {
      prog = gl.createProgram()!;
      gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(prog) || "Shader link error");
      }
      gl.useProgram(prog);
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : "Shader compilation failed.");
      return;
    }

    const loc = {
      aPos: gl.getAttribLocation(prog, "aPos"),
      aCol: gl.getAttribLocation(prog, "aCol"),
      aVec: gl.getAttribLocation(prog, "aVec"),
      aSF: gl.getAttribLocation(prog, "aSF"),
    };

    const U = {
      uR: gl.getUniformLocation(prog, "uR"),
      uT: gl.getUniformLocation(prog, "uT"),
      uF: gl.getUniformLocation(prog, "uF"),
      uAsp: gl.getUniformLocation(prog, "uAsp"),
      uPs: gl.getUniformLocation(prog, "uPs"),
      uAlpha: gl.getUniformLocation(prog, "uAlpha"),
      uBias: gl.getUniformLocation(prog, "uBias"),
      uHair: gl.getUniformLocation(prog, "uHair"),
      uCamY: gl.getUniformLocation(prog, "uCamY"),
      uLayer: gl.getUniformLocation(prog, "uLayer"),
      uAppear: gl.getUniformLocation(prog, "uAppear"),
      uCursor: gl.getUniformLocation(prog, "uCursor"),
      uCursorVel: gl.getUniformLocation(prog, "uCursorVel"),
      uCursorOn: gl.getUniformLocation(prog, "uCursorOn"),
      uGlowCol: gl.getUniformLocation(prog, "uGlowCol"),
      uTintCol: gl.getUniformLocation(prog, "uTintCol"),
      uTintAmt: gl.getUniformLocation(prog, "uTintAmt"),
    };

    const createBuffer = (arr: number[] | Float32Array): BufferEntry => {
      const b = gl!.createBuffer()!;
      gl!.bindBuffer(gl!.ARRAY_BUFFER, b);
      const data = arr instanceof Float32Array ? arr : new Float32Array(arr);
      gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
      return { b, n: data.length / 11 };
    };

    const bindBuffer = (obj: BufferEntry) => {
      gl!.bindBuffer(gl!.ARRAY_BUFFER, obj.b);
      const STRIDE = 44;
      gl!.enableVertexAttribArray(loc.aPos);
      gl!.vertexAttribPointer(loc.aPos, 3, gl!.FLOAT, false, STRIDE, 0);
      gl!.enableVertexAttribArray(loc.aCol);
      gl!.vertexAttribPointer(loc.aCol, 3, gl!.FLOAT, false, STRIDE, 12);
      gl!.enableVertexAttribArray(loc.aVec);
      gl!.vertexAttribPointer(loc.aVec, 3, gl!.FLOAT, false, STRIDE, 24);
      gl!.enableVertexAttribArray(loc.aSF);
      gl!.vertexAttribPointer(loc.aSF, 2, gl!.FLOAT, false, STRIDE, 36);
    };

    const buildSyncFallback = (ids: string[], key: string) => {
      const cache = bufferCacheRef.current;
      if (!cache.has(key)) {
        const data: GeometryCollection = buildBouquet(ids);
        cache.set(key, {
          pts: createBuffer(data.pts),
          hair: createBuffer(data.hair),
          conn: createBuffer(data.conn),
        });
      }
      if (simRef.current.currentKey === key) {
        const bufs = cache.get(key)!;
        simRef.current.buffers = bufs;
        simRef.current.appear = 0.0;
        propsRef.current.onPointCountChange?.(bufs.pts.n + bufs.hair.n / 2);
      }
    };

    let worker: Worker | null = null;
    try {
      worker = new Worker(
        new URL("../../lib/herbarium/specimen.worker.ts", import.meta.url)
      );
      worker.onmessage = (
        e: MessageEvent<{
          id: string;
          pts: Float32Array;
          hair: Float32Array;
          conn: Float32Array;
        }>
      ) => {
        const { id, pts, hair, conn } = e.data;
        const cache = bufferCacheRef.current;
        if (!cache.has(id)) {
          cache.set(id, {
            pts: createBuffer(pts),
            hair: createBuffer(hair),
            conn: createBuffer(conn),
          });
        }
        if (simRef.current.currentKey === id) {
          const bufs = cache.get(id)!;
          simRef.current.buffers = bufs;
          simRef.current.appear = 0.0;
          propsRef.current.onPointCountChange?.(bufs.pts.n + bufs.hair.n / 2);
        }
      };
      worker.onerror = () => {
        worker?.terminate();
        worker = null;
        buildSyncFallback(propsRef.current.activeIds, propsRef.current.specimenKey);
      };
    } catch {
      worker = null;
    }

    const loadSpecimen = (ids: string[], key: string) => {
      const spec = getSpecimenById(ids[0] || "white-lilies");
      simRef.current.currentId = spec.id;
      simRef.current.currentKey = key;
      simRef.current.targetZoom = ids.length > 1 ? Math.min(0.78, spec.zoom) : spec.zoom;
      const cache = bufferCacheRef.current;
      if (cache.has(key)) {
        const bufs = cache.get(key)!;
        simRef.current.buffers = bufs;
        simRef.current.appear = 0.0;
        propsRef.current.onPointCountChange?.(bufs.pts.n + bufs.hair.n / 2);
        return;
      }
      if (worker) {
        worker.postMessage({ key, ids });
      } else {
        buildSyncFallback(ids, key);
      }
    };

    loadSpecimenRef.current = loadSpecimen;
    loadSpecimen(propsRef.current.activeIds, propsRef.current.specimenKey);

    let width = 1;
    let height = 1;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      cv.width = Math.max(1, Math.floor(width * dpr));
      cv.height = Math.max(1, Math.floor(height * dpr));
      gl!.viewport(0, 0, cv.width, cv.height);
    };
    window.addEventListener("resize", resize);
    resize();

    const markInteracted = () => {
      if (!simRef.current.interacted) {
        simRef.current.interacted = true;
        propsRef.current.onFirstInteract?.();
      }
    };

    const updateCursorFromClient = (clientX: number, clientY: number) => {
      simRef.current.targetCursorX = (clientX / width) * 2 - 1;
      simRef.current.targetCursorY = 1 - (clientY / height) * 2;
      simRef.current.targetCursorOn = 1.0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      markInteracted();
      updateCursorFromClient(e.clientX, e.clientY);
      simRef.current.dragging = true;
      simRef.current.lastPtrX = e.clientX;
      simRef.current.lastPtrY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!propsRef.current.interactive) {
        simRef.current.targetCursorOn = 0.0;
        simRef.current.dragging = false;
        return;
      }
      const isTouch = e.pointerType === "touch";
      updateCursorFromClient(e.clientX, e.clientY);
      if (simRef.current.dragging) {
        const dx = e.clientX - simRef.current.lastPtrX;
        const dy = e.clientY - simRef.current.lastPtrY;
        simRef.current.lastPtrX = e.clientX;
        simRef.current.lastPtrY = e.clientY;
        const orbitGain = isTouch ? 0.0028 : 0.0048;
        simRef.current.targetOrbitY += dx * orbitGain;
        simRef.current.targetOrbitX = clamp(
          simRef.current.targetOrbitX + dy * orbitGain,
          -0.78,
          0.78
        );
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      simRef.current.dragging = false;
      if (e.pointerType === "touch") {
        simRef.current.targetCursorOn = 0.0;
      }
    };

    const onPointerLeave = () => {
      simRef.current.targetCursorOn = 0.0;
      simRef.current.dragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (!propsRef.current.interactive) return;
      e.preventDefault();
      markInteracted();
      simRef.current.targetZoom = clamp(
        simRef.current.targetZoom * (e.deltaY > 0 ? 0.94 : 1.06),
        0.68,
        1.62
      );
    };

    cv.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointerleave", onPointerLeave);
    cv.addEventListener("wheel", onWheel, { passive: false });

    simRef.current.lastTime = performance.now();
    let rafId = 0;

    const render = (now: number) => {
      const st = simRef.current;
      const dt = Math.min(0.05, (now - st.lastTime) / 1000);
      st.lastTime = now;

      if (!propsRef.current.paused) {
        st.t += dt;
      }
      if (st.appear < 1.0) {
        st.appear = Math.min(1.0, st.appear + dt * 1.15);
      }

      const prevCX = st.cursorX;
      const prevCY = st.cursorY;
      const lerpC = 1.0 - Math.exp(-dt * 12.0);
      st.cursorX += (st.targetCursorX - st.cursorX) * lerpC;
      st.cursorY += (st.targetCursorY - st.cursorY) * lerpC;
      st.cursorOn += (st.targetCursorOn - st.cursorOn) * (1.0 - Math.exp(-dt * 6.0));

      const instVx = clamp(((st.cursorX - prevCX) / Math.max(0.01, dt)) * 0.09, -0.28, 0.28);
      const instVy = clamp(((st.cursorY - prevCY) / Math.max(0.01, dt)) * 0.09, -0.28, 0.28);
      st.cursorVelX = mix(st.cursorVelX, instVx, 0.18);
      st.cursorVelY = mix(st.cursorVelY, instVy, 0.18);

      const camLerp = 1.0 - Math.exp(-dt * 6.0);
      st.orbitX += (st.targetOrbitX - st.orbitX) * camLerp;
      st.orbitY += (st.targetOrbitY - st.orbitY) * camLerp;
      st.zoom += (st.targetZoom - st.zoom) * camLerp;

      const ay = Math.sin(st.t * 0.22) * 0.08 + st.orbitY + st.cursorX * 0.08 * st.cursorOn;
      const ax =
        Math.sin(st.t * 0.16 + 1.0) * 0.035 +
        st.orbitX -
        st.cursorY * 0.045 * st.cursorOn;
      const cy = Math.cos(ay),
        sy = Math.sin(ay);
      const cx = Math.cos(ax),
        sx = Math.sin(ax);
      const R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];

      const spec = getSpecimenById(st.currentId || propsRef.current.specimenId);
      const asp = cv.width / cv.height;
      const baseF = Math.min(6.0 / 2.15, (6.0 * asp) / 1.85) * st.zoom;
      const pointSize = Math.max(1.75, (Math.min(cv.height, cv.width * 1.15) / 920) * 2.55);

      gl!.depthMask(true);
      gl!.clearColor(0.008, 0.008, 0.018, 1.0);
      gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
      gl!.enable(gl!.DEPTH_TEST);
      gl!.depthFunc(gl!.LEQUAL);

      gl!.uniformMatrix3fv(U.uR, false, R);
      gl!.uniform1f(U.uT, st.t);
      gl!.uniform1f(U.uAsp, asp);
      gl!.uniform1f(U.uF, baseF);
      gl!.uniform1f(U.uPs, pointSize);
      gl!.uniform1f(U.uHair, 1.0 + 0.42 * Math.sin(st.t * 0.55));
      gl!.uniform1f(U.uCamY, propsRef.current.activeIds.length > 1 ? spec.camY + 0.16 : spec.camY);
      gl!.uniform1f(U.uAppear, smooth(0, 1, st.appear));
      gl!.uniform2f(U.uCursor, st.cursorX, st.cursorY);
      gl!.uniform2f(U.uCursorVel, st.cursorVelX, st.cursorVelY);
      gl!.uniform1f(U.uCursorOn, st.cursorOn);
      gl!.uniform3fv(U.uGlowCol, spec.glow);
      const tint = TINT_MAP[propsRef.current.petalTint || "natural"] || TINT_MAP.natural;
      gl!.uniform3fv(U.uTintCol, tint.col);
      gl!.uniform1f(U.uTintAmt, tint.amt);

      const B = st.buffers;
      if (B) {
        gl!.disable(gl!.BLEND);
        gl!.depthMask(true);
        gl!.uniform1f(U.uLayer, 0.0);
        gl!.uniform1f(U.uAlpha, 1.0);
        gl!.uniform1f(U.uBias, 0.0);
        bindBuffer(B.pts);
        gl!.drawArrays(gl!.POINTS, 0, B.pts.n);

        gl!.enable(gl!.BLEND);
        gl!.blendFunc(gl!.SRC_ALPHA, gl!.ONE_MINUS_SRC_ALPHA);
        gl!.depthMask(false);
        if (propsRef.current.showThreads && B.conn.n > 0) {
          gl!.uniform1f(U.uLayer, 2.0);
          gl!.uniform1f(U.uAlpha, 0.18);
          gl!.uniform1f(U.uBias, 0.0);
          bindBuffer(B.conn);
          gl!.drawArrays(gl!.LINES, 0, B.conn.n);
        }

        if (B.hair.n > 0) {
          gl!.uniform1f(U.uLayer, 1.0);
          gl!.uniform1f(U.uAlpha, 0.68);
          gl!.uniform1f(U.uBias, 0.004);
          bindBuffer(B.hair);
          gl!.drawArrays(gl!.LINES, 0, B.hair.n);
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      cv.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointerleave", onPointerLeave);
      cv.removeEventListener("wheel", onWheel);
      worker?.terminate();
      bufferCacheRef.current.forEach((b) => {
        gl?.deleteBuffer(b.pts.b);
        gl?.deleteBuffer(b.hair.b);
        gl?.deleteBuffer(b.conn.b);
      });
      bufferCacheRef.current.clear();
    };
  }, []);

  if (webglError) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6">
        <div className="max-w-md rounded-2xl border border-white/10 bg-black/70 p-6 text-center backdrop-blur-xl">
          <h2 className="font-serif-botanical text-2xl text-white mb-2">
            WebGL Context Unavailable
          </h2>
          <p className="text-sm text-white/70 leading-relaxed">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        id="gl"
        aria-label="Interactive 3D Botanical Point-Line Canvas"
        className="fixed inset-0 h-full w-full block cursor-grab active:cursor-grabbing"
        style={{ touchAction: "none" }}
      />
      <div
        className="fixed inset-0 pointer-events-none z-[5]"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, transparent 52%, rgba(0, 0, 0, 0.68) 100%)",
        }}
      />
    </>
  );
}
