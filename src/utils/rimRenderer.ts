import {
  BACKYARD_LOGO_SRC,
  BikeVisualTemplate,
  WheelEllipse,
  WheelZone,
} from '../data/bikes';
import { BodyColor, ClearFinishMode, RimColor } from '../data/colors';

const imageCache = new Map<string, Promise<HTMLImageElement>>();
const renderCache = new Map<string, string>();
const maskCache = new Map<
  string,
  { bodyAlpha: Float32Array; decalAlpha: Float32Array; valleyMask: Float32Array }
>();

interface SemanticBodyMask {
  bodyAlpha: Float32Array;
  diffuseShade: Float32Array;
  clearSpec: Float32Array;
  emblemOnLight: Float32Array;
}

const semanticMaskCache = new Map<string, SemanticBodyMask>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached) return cached;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function ellipseNormDist(nx: number, ny: number, e: WheelEllipse): number {
  let dx = nx - e.cx;
  let dy = ny - e.cy;
  if (e.rot) {
    const cos = Math.cos(-e.rot);
    const sin = Math.sin(-e.rot);
    const rx = dx * cos - dy * sin;
    const ry = dx * sin + dy * cos;
    dx = rx;
    dy = ry;
  }
  const ux = dx / e.rx;
  const uy = dy / e.ry;
  return Math.sqrt(ux * ux + uy * uy);
}

function getZoneMaskAlpha(nx: number, ny: number, zone: WheelZone): number {
  const dOuter = ellipseNormDist(nx, ny, zone.outer);
  if (dOuter >= 1.0) return 0;

  let alpha = dOuter > 0.93 ? (1.0 - dOuter) / 0.07 : 1.0;

  if (zone.excludes) {
    for (const ex of zone.excludes) {
      const dEx = ellipseNormDist(nx, ny, ex);
      if (dEx < 0.94) return 0;
      if (dEx < 1.02) {
        const exAlpha = (dEx - 0.94) / 0.08;
        alpha = Math.min(alpha, exAlpha);
      }
    }
  }
  return alpha;
}

/**
 * O(N) fast box filter using a 2D summed-area table (integral image).
 */
function boxFilterFloat(
  src: Float32Array,
  w: number,
  h: number,
  radius: number
): Float32Array {
  const sat = new Float64Array((w + 1) * (h + 1));
  const stride = w + 1;

  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const srcRow = y * w;
    const satRow = (y + 1) * stride;
    const satPrev = y * stride;
    for (let x = 0; x < w; x++) {
      rowSum += src[srcRow + x];
      sat[satRow + x + 1] = sat[satPrev + x + 1] + rowSum;
    }
  }

  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h - 1, y + radius);
    const r0 = y0 * stride;
    const r1 = (y1 + 1) * stride;
    const outRow = y * w;

    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);
      const count = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        sat[r1 + x1 + 1] - sat[r0 + x1 + 1] - sat[r1 + x0] + sat[r0 + x0];
      out[outRow + x] = sum / count;
    }
  }
  return out;
}

/**
 * Edge-preserving Guided Filter (He et al.): snaps polygon masks tightly onto
 * real motorcycle panel boundaries, nat/seams, glass visors, and silhouettes.
 */
function guidedFilterMask(
  guide: Float32Array,
  inputMask: Float32Array,
  w: number,
  h: number,
  radius: number,
  eps: number
): Float32Array {
  const n = w * h;
  const Ip = new Float32Array(n);
  const II = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const g = guide[i];
    Ip[i] = g * inputMask[i];
    II[i] = g * g;
  }

  const meanI = boxFilterFloat(guide, w, h, radius);
  const meanP = boxFilterFloat(inputMask, w, h, radius);
  const meanIp = boxFilterFloat(Ip, w, h, radius);
  const meanII = boxFilterFloat(II, w, h, radius);

  const a = new Float32Array(n);
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const covIp = meanIp[i] - meanI[i] * meanP[i];
    const varI = meanII[i] - meanI[i] * meanI[i];
    const ai = covIp / (varI + eps);
    a[i] = ai;
    b[i] = meanP[i] - ai * meanI[i];
  }

  const meanA = boxFilterFloat(a, w, h, radius);
  const meanB = boxFilterFloat(b, w, h, radius);

  const q = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    q[i] = clamp01(meanA[i] * guide[i] + meanB[i]);
  }
  return q;
}

/**
 * Builds cached, edge-snapped body mask, panel-seam/nat valley map, AND
 * top-layer emblem/logo/sticker preservation mask for a bike image.
 */
function buildPrecisionMasks(
  maskKey: string,
  visual: BikeVisualTemplate,
  origData: Uint8ClampedArray,
  w: number,
  h: number
): { bodyAlpha: Float32Array; decalAlpha: Float32Array; valleyMask: Float32Array } | null {
  const cached = maskCache.get(maskKey);
  if (cached) return cached;

  if (!visual.bodyPolygons || visual.bodyPolygons.length === 0) return null;

  // 1. Crisp vector polygon mask (NO heavy blur — anti-aliased edges only)
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!mctx) return null;

  mctx.save();
  mctx.fillStyle = '#FFFFFF';
  for (const poly of visual.bodyPolygons) {
    if (poly.length < 3) continue;
    mctx.beginPath();
    mctx.moveTo(poly[0][0] * w, poly[0][1] * h);
    for (let i = 1; i < poly.length; i++) {
      mctx.lineTo(poly[i][0] * w, poly[i][1] * h);
    }
    mctx.closePath();
    mctx.fill();
  }
  mctx.restore();

  // Punch out headlights, turn signals, smoked visors & wheels/tires cleanly
  mctx.save();
  mctx.globalCompositeOperation = 'destination-out';
  mctx.filter = `blur(${Math.max(1, Math.round(w * 0.001))}px)`;
  mctx.fillStyle = '#000000';

  if (visual.bodyExcludes) {
    for (const ex of visual.bodyExcludes) {
      mctx.beginPath();
      mctx.ellipse(
        ex.cx * w,
        ex.cy * h,
        ex.rx * w,
        ex.ry * h,
        ex.rot ?? 0,
        0,
        Math.PI * 2
      );
      mctx.fill();
    }
  }

  // Protect wheel rims & brake discs without clipping painted front fenders
  const wheelRxScale = visual.useDiffMask ? 0.76 : 1.04;
  const wheelRyScale = visual.useDiffMask ? 0.76 : 1.04;
  for (const wheel of [visual.frontWheel, visual.rearWheel]) {
    const o = wheel.outer;
    mctx.beginPath();
    mctx.ellipse(
      o.cx * w,
      (o.cy + o.ry * 0.08) * h,
      o.rx * wheelRxScale * w,
      o.ry * wheelRyScale * h,
      0,
      0,
      Math.PI * 2
    );
    mctx.fill();
  }
  mctx.restore();

  const rawPoly = mctx.getImageData(0, 0, w, h).data;
  const n = w * h;

  const guide = new Float32Array(n);
  const polyFloat = new Float32Array(n);
  const lumArr = new Float32Array(n);
  const chromaArr = new Float32Array(n);
  const minCArr = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const r = origData[p];
    const g = origData[p + 1];
    const b = origData[p + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    lumArr[i] = lum;
    guide[i] = lum / 255;
    chromaArr[i] = maxC - minC;
    minCArr[i] = minC;
    polyFloat[i] = rawPoly[p + 3] / 255;
  }

  // 2. Edge-snapping Guided Filter: tight radius snaps onto real panel boundaries without leaking onto seat/dek
  const guideRadius = Math.max(3, Math.round(w * 0.0032));
  const snapped = guidedFilterMask(guide, polyFloat, w, h, guideRadius, 0.0018);

  // 3. Multi-scale neighborhood means for panel seam (nat) & emblem/sticker extraction
  const smallR = Math.max(2, Math.round(w * 0.002));
  const emblemR = Math.max(7, Math.round(w * 0.0085));
  const meanSmall = boxFilterFloat(lumArr, w, h, smallR);
  const meanLarge = boxFilterFloat(lumArr, w, h, emblemR);

  // Universal border-connected studio background BFS: cleanly isolates seamless studio
  // wall/floor from BOTH Pearl White fairings AND bright specular highlights on glossy black tanks!
  const outerStudioBg = new Uint8Array(n);
  {
    const q = new Int32Array(n);
    let qHead = 0;
    let qTail = 0;
    const bgMinC = visual.isLightBase ? 242 : 226;
    const bgMaxChroma = visual.isLightBase ? 9 : 14;
    const pushBg = (px: number, py: number) => {
      const idx = py * w + px;
      if (outerStudioBg[idx]) return;
      if (minCArr[idx] >= bgMinC && chromaArr[idx] <= bgMaxChroma) {
        outerStudioBg[idx] = 1;
        q[qTail++] = idx;
      }
    };
    for (let x = 0; x < w; x++) {
      pushBg(x, 0);
      pushBg(x, h - 1);
    }
    for (let y = 1; y < h - 1; y++) {
      pushBg(0, y);
      pushBg(w - 1, y);
    }
    while (qHead < qTail) {
      const idx = q[qHead++];
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) pushBg(x - 1, y);
      if (x + 1 < w) pushBg(x + 1, y);
      if (y > 0) pushBg(x, y - 1);
      if (y + 1 < h) pushBg(x, y + 1);
    }
  }

  // Pre-build quick lookup for optional explicit emblem boxes (extra sensitivity)
  const boxes = visual.emblemBoxes ?? [];

  const bodyAlpha = new Float32Array(n);
  const rawDecal = new Float32Array(n);
  const valleyMask = new Float32Array(n);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const i = row + x;
      const s = snapped[i];
      if (s <= 0.03 && polyFloat[i] <= 0.03) continue;
      if (outerStudioBg[i]) continue;

      const lum = lumArr[i];
      const chroma = chromaArr[i];
      const minC = minCArr[i];

      if (visual.isLightBase) {
        // Pearl White OEM motorcycle (e.g., Vario 125 Old KZR 2012 Putih / Vario 125 LED Putih):
        // Paint ONLY smooth white body panels; keep ALL colored striping (blue/red), black graphics,
        // black seat, matte dek, mirrors & floorboard 100% untouched on top!
        if (lum < 116) continue;

        let alpha = smoothstep(0.14, 0.78, s);
        if (polyFloat[i] < 0.04) alpha = 0;

        // Protect vivid colored factory stickers/striping (e.g., KZR blue striping) cleanly on top layer
        const stickerChromaGuard = chroma > 14 ? smoothstep(26, 14, chroma) : 1.0;
        const whiteBodyGate = smoothstep(116, 152, lum);
        const valleyDepth = meanSmall[i] - lum;
        const valley =
          lum < 195 && valleyDepth > 14 ? smoothstep(14, 34, valleyDepth) : 0;
        valleyMask[i] = valley;

        alpha *= whiteBodyGate * stickerChromaGuard;
        bodyAlpha[i] = alpha;

        if (alpha > 0.05) {
          const colorDecal = smoothstep(14, 24, chroma);
          const nx = x / w;
          let inEmblemBox = false;
          for (let b = 0; b < boxes.length; b++) {
            const box = boxes[b];
            if (nx >= box[0] && nx <= box[2] && ny >= box[1] && ny <= box[3]) {
              inEmblemBox = true;
              break;
            }
          }
          const darkDrop = meanLarge[i] - lum;
          const darkEmblem = inEmblemBox
            ? smoothstep(14, 34, darkDrop)
            : smoothstep(38, 64, darkDrop);
          rawDecal[i] = Math.max(colorDecal, darkEmblem);
        }
        continue;
      }

      // Gloss/Matte dark OEM motorcycle:
      // NEVER punch holes in deep glossy black centers (lum 3..18 IS the main painted surface!).
      // Clamp strictly inside calibrated polygon boundary so seat, dek, frame & mirrors stay 100% untouched.
      if (polyFloat[i] < 0.04) continue;
      let alpha = smoothstep(0.14, 0.78, Math.min(1, s * 0.65 + polyFloat[i] * 0.45));

      // Soft anti-aliased edge guard right along the studio backdrop boundary
      const isNearBg =
        (x > 0 && outerStudioBg[i - 1]) ||
        (x + 1 < w && outerStudioBg[i + 1]) ||
        (y > 0 && outerStudioBg[i - w]) ||
        (y + 1 < h && outerStudioBg[i + w]);
      const bgGuard =
        isNearBg && minC > 195 ? smoothstep(232, 195, minC) : 1.0;

      // Local narrow seam valley (used ONLY for subtle 3D crease shading, never cutting holes in paint!)
      const valleyDepth = meanSmall[i] - lum;
      const valley =
        lum < 34 && valleyDepth > 12 ? smoothstep(12, 28, valleyDepth) : 0;
      valleyMask[i] = valley;

      alpha *= bgGuard;
      bodyAlpha[i] = alpha;

      // === TOP-LAYER EMBLEM, LOGO, LETTERING & STICKER DETECTOR ===
      if (alpha > 0.05) {
        // (A) Colored stickers, striping, reflectors, logos (e.g. red Supra X stripe, green ZX-25R, blue Vespa shield)
        const colorDecal = smoothstep(16, 30, chroma);

        // (B) Sharp bright-over-dark 3D chrome/silver/white emblems & model lettering
        // Broad smooth panel reflections have small (lum - meanLarge); crisp text/emblems jump sharply!
        const nx = x / w;
        let inEmblemBox = false;
        for (let b = 0; b < boxes.length; b++) {
          const box = boxes[b];
          if (nx >= box[0] && nx <= box[2] && ny >= box[1] && ny <= box[3]) {
            inEmblemBox = true;
            break;
          }
        }

        const highPass = lum - meanLarge[i];
        const microPeak = lum - meanSmall[i];
        let chromeEmblem = 0;

        if (inEmblemBox) {
          // Higher precision sensitivity inside known emblem/badge areas
          const pScore = smoothstep(12, 28, highPass);
          const lScore = smoothstep(64, 96, lum);
          chromeEmblem = pScore * lScore;
        } else if (meanLarge[i] < 138 && lum > 92) {
          // Global automatic detector for sharp silver/white logos & lettering on ANY motorcycle
          const pScore = smoothstep(26, 48, highPass);
          const sharpConfirm =
            highPass > 42 ? 1.0 : smoothstep(4, 16, microPeak + highPass * 0.25);
          chromeEmblem = pScore * sharpConfirm;
        }

        // Ultra-bright pure chrome/white specular badge core
        const pureChrome =
          lum > 186 && meanLarge[i] < 135 ? smoothstep(186, 212, lum) : 0;

        rawDecal[i] = Math.max(colorDecal, chromeEmblem, pureChrome);
      }
    }
  }

  // 4. 1px anti-aliased halo dilation on detected emblems/stickers so letter edges stay razor-clean
  const decalAlpha = new Float32Array(n);
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const i = row + x;
      const center = rawDecal[i];
      if (center >= 0.98) {
        decalAlpha[i] = 1;
        continue;
      }
      const maxNb = Math.max(
        rawDecal[i - 1],
        rawDecal[i + 1],
        rawDecal[i - w],
        rawDecal[i + w]
      );
      decalAlpha[i] = Math.max(center, maxNb * 0.62);
    }
  }

  if (maskCache.size > 16) {
    const firstKey = maskCache.keys().next().value;
    if (firstKey) maskCache.delete(firstKey);
  }
  const result = { bodyAlpha, decalAlpha, valleyMask };
  maskCache.set(maskKey, result);
  return result;
}

/**
 * Extracts a pixel-exact semantic body & body-kit mask + physical diffuse/specular
 * studio lighting channels from the motorcycle's pixel-aligned magenta reference image.
 * Leaves headlights, clear/smoked visors, seats, rough black dek, exhausts, mirrors,
 * shocks, tires, rims, and all outermost logos/emblems/stickers 100% untouched.
 */
async function buildSemanticMask(
  maskKey: string,
  visual: BikeVisualTemplate,
  origData: Uint8ClampedArray,
  w: number,
  h: number
): Promise<SemanticBodyMask | null> {
  const cached = semanticMaskCache.get(maskKey);
  if (cached) return cached;

  if (!visual.bodyMaskImage) return null;

  let maskImg: HTMLImageElement;
  try {
    maskImg = await loadImage(visual.bodyMaskImage);
  } catch {
    return null;
  }

  const refCanvas = document.createElement('canvas');
  refCanvas.width = w;
  refCanvas.height = h;
  const rctx = refCanvas.getContext('2d', { willReadFrequently: true });
  if (!rctx) return null;

  rctx.imageSmoothingEnabled = true;
  rctx.imageSmoothingQuality = 'high';
  rctx.drawImage(maskImg, 0, 0, w, h);
  const maskData = rctx.getImageData(0, 0, w, h).data;

  const n = w * h;
  const bodyAlpha = new Float32Array(n);
  const diffuseShade = new Float32Array(n);
  const clearSpec = new Float32Array(n);
  const excludeBoxes = visual.maskExcludeBoxes ?? [];

  // Border-connected studio background BFS: cleanly isolates outer white studio backdrop
  // WITHOUT ever punching holes or leaving 1px white fringes on Pearl White OEM painted body fairings!
  const outerStudioBg = new Uint8Array(n);
  {
    const q = new Int32Array(n);
    let qHead = 0;
    let qTail = 0;
    const bgMinC = visual.isLightBase ? 248 : 232;
    const bgMaxChroma = visual.isLightBase ? 8 : 13;
    const pushBg = (px: number, py: number) => {
      const idx = py * w + px;
      if (outerStudioBg[idx]) return;
      const p = idx * 4;
      const r = origData[p];
      const g = origData[p + 1];
      const b = origData[p + 2];
      const minC = Math.min(r, g, b);
      const chroma = Math.max(r, g, b) - minC;
      if (minC >= bgMinC && chroma <= bgMaxChroma) {
        if (visual.isLightBase) {
          // Stop flood-fill strictly at the pixel-exact AI magenta silhouette edge
          const mr = maskData[p];
          const mg = maskData[p + 1];
          const mb = maskData[p + 2];
          const refMag = Math.max(0, Math.min(mr - mg, (mb - mg) * 1.45));
          if (refMag > 16) return;
        }
        outerStudioBg[idx] = 1;
        q[qTail++] = idx;
      }
    };
    for (let x = 0; x < w; x++) {
      pushBg(x, 0);
      pushBg(x, h - 1);
    }
    for (let y = 1; y < h - 1; y++) {
      pushBg(0, y);
      pushBg(w - 1, y);
    }
    while (qHead < qTail) {
      const idx = q[qHead++];
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) pushBg(x - 1, y);
      if (x + 1 < w) pushBg(x + 1, y);
      if (y > 0) pushBg(x, y - 1);
      if (y + 1 < h) pushBg(x, y + 1);
    }
  }

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const i = row + x;
      if (outerStudioBg[i]) continue;

      if (excludeBoxes.length > 0) {
        const nx = x / w;
        let excluded = false;
        for (let b = 0; b < excludeBoxes.length; b++) {
          const box = excludeBoxes[b];
          if (nx >= box[0] && nx <= box[2] && ny >= box[1] && ny <= box[3]) {
            excluded = true;
            break;
          }
        }
        if (excluded) continue;
      }

      const p = i * 4;
      const origR = origData[p];
      const origG = origData[p + 1];
      const origB = origData[p + 2];

      const minC = Math.min(origR, origG, origB);
      const maxC = Math.max(origR, origG, origB);
      const origChroma = maxC - minC;

      // For non-light OEM bikes, also reject enclosed pure-white studio gaps (e.g. spoke gaps)
      if (!visual.isLightBase && minC > 235 && origChroma < 12) continue;

      const mr = maskData[p];
      const mg = maskData[p + 1];
      const mb = maskData[p + 2];

      // Pure #FF00AA magenta has both high (R - G) and high (B - G);
      // neutral chrome/silver/white/black emblems, red/gold/amber accents, green stripes & blue badges all yield ~0!
      const refMag = Math.max(0, Math.min(mr - mg, (mb - mg) * 1.45));
      if (refMag <= 6) continue;

      const origMag = Math.max(0, Math.min(origR - origG, (origB - origG) * 1.45));
      const netMag = Math.max(0, refMag - origMag);
      if (netMag <= 6) continue;

      let alpha = smoothstep(7, 25, netMag);

      // Protect vivid colored factory striping stickers cleanly on outermost top layer for light OEM bikes
      if (visual.isLightBase && origChroma > 24) {
        alpha *= smoothstep(42, 24, origChroma);
      }

      // Clean anti-aliased edge right against studio backdrop
      if (!visual.isLightBase && minC > 220 && origChroma < 14) {
        alpha *= smoothstep(235, 220, minC);
      }

      if (alpha <= 0.01) continue;
      bodyAlpha[i] = alpha;

      // Physical separation of 2K clearcoat white reflection vs smooth 3D diffuse body lighting
      const spec = clamp01((mg - mr * 0.08) / 205);
      const refDiff = clamp01((mr - mg * 0.52) / 236);
      const origLum = 0.299 * origR + 0.587 * origG + 0.114 * origB;

      if (visual.isLightBase) {
        // White OEM body shading: smooth 3D contour directly from studio-lit magenta + white luminance
        const origNorm = clamp01((origLum - 110) / 140);
        const seamFactor = origLum < 128 ? 0.52 + 0.48 * smoothstep(55, 128, origLum) : 1.0;
        diffuseShade[i] = clamp01((refDiff * 0.78 + origNorm * 0.22) * seamFactor);
      } else {
        const origNorm = clamp01((origLum - 6) / 138);
        // Keep physical panel seams (nat), grooves, and bolts razor-crisp
        const seamFactor = origLum < 20 ? 0.44 + 0.56 * smoothstep(6, 20, origLum) : 1.0;
        diffuseShade[i] = clamp01((refDiff * 0.74 + origNorm * 0.26) * seamFactor);
      }
      clearSpec[i] = spec;
    }
  }

  // Detect thin silver/chrome emblems sitting strictly INSIDE painted body panels
  // so they remain razor-legible even on bright Putih Mutiara / Cream paints
  const emblemOnLight = new Float32Array(n);
  const meanAlpha = boxFilterFloat(
    bodyAlpha,
    w,
    h,
    Math.max(5, Math.round(w * 0.0055))
  );

  for (let i = 0; i < n; i++) {
    const a = bodyAlpha[i];
    if (a >= 0.3 || meanAlpha[i] <= 0.54) continue;
    const p = i * 4;
    const r = origData[p];
    const g = origData[p + 1];
    const b = origData[p + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    if (lum > 116 && lum < 228 && chroma < 22) {
      emblemOnLight[i] = smoothstep(0.54, 0.74, meanAlpha[i]) * (1 - a);
    }
  }

  if (semanticMaskCache.size > 16) {
    const firstKey = semanticMaskCache.keys().next().value;
    if (firstKey) semanticMaskCache.delete(firstKey);
  }

  const result: SemanticBodyMask = {
    bodyAlpha,
    diffuseShade,
    clearSpec,
    emblemOnLight,
  };
  semanticMaskCache.set(maskKey, result);
  return result;
}

/**
 * Dual-Zone Super HD Renderer:
 * Layer 1: Original motorcycle photo (seat, lights, clear/smoked visor, mirrors, exhaust, rough dek, forks, tires)
 * Layer 2: Pixel-exact Semantic Body & Body Kit Paint (Gloss 2K, Candy Gloss, Metallic, Pearl, Satin, Doff)
 * Layer 3: Precision Wheel Rim Paint
 * Layer 4 (Topmost): Untouched crisp Logos, 3D Emblems, Lettering & Decals/Striping OVER the new paint
 */
export async function renderBikeCustomization(
  visualKey: string,
  visual: BikeVisualTemplate,
  rimColor: RimColor,
  rimFinish: ClearFinishMode,
  bodyColor: BodyColor,
  bodyFinish: ClearFinishMode
): Promise<string> {
  const isOriginalBody = Boolean(bodyColor.isOriginal) && bodyFinish === 'gloss';

  if (
    isOriginalBody &&
    visual.preRenderedFinishes &&
    visual.preRenderedFinishes[rimColor.id] &&
    rimFinish === rimColor.defaultFinish
  ) {
    return visual.preRenderedFinishes[rimColor.id];
  }

  const isNativeRimColor = visual.hasDarkRims
    ? rimColor.id === 'black-oem' && rimFinish === 'gloss'
    : rimColor.id === 'metallic-silver' && rimFinish === 'gloss';

  if (
    isOriginalBody &&
    !visual.preRenderedFinishes &&
    isNativeRimColor
  ) {
    return visual.baseImage;
  }

  const cacheKey = `${visualKey}__R:${rimColor.id}:${rimColor.hex}:${rimFinish}__B:${bodyColor.id}:${bodyColor.hex}:${bodyFinish}`;
  const cached = renderCache.get(cacheKey);
  if (cached) return cached;

  const startSrc =
    visual.preRenderedFinishes &&
    visual.preRenderedFinishes[rimColor.id] &&
    rimFinish === rimColor.defaultFinish
      ? visual.preRenderedFinishes[rimColor.id]
      : visual.baseImage;

  const rimAlreadyRendered =
    Boolean(
      visual.preRenderedFinishes &&
        visual.preRenderedFinishes[rimColor.id] &&
        rimFinish === rimColor.defaultFinish
    ) ||
    (!visual.preRenderedFinishes && isNativeRimColor);

  const baseImg = await loadImage(startSrc);
  const w = baseImg.naturalWidth;
  const h = baseImg.naturalHeight;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return startSrc;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(baseImg, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Optional pixel-diff reference image (for NMAX surgical wheel mask)
  let diffData: Uint8ClampedArray | null = null;
  if (!rimAlreadyRendered && visual.useDiffMask && visual.beforeImage) {
    const refImg = await loadImage(visual.beforeImage);
    const refCanvas = document.createElement('canvas');
    refCanvas.width = w;
    refCanvas.height = h;
    const refCtx = refCanvas.getContext('2d', { willReadFrequently: true });
    if (refCtx) {
      refCtx.drawImage(refImg, 0, 0, w, h);
      diffData = refCtx.getImageData(0, 0, w, h).data;
    }
  }

  // =========================================================================
  // PASS 1: PIXEL-EXACT SEMANTIC BODY & BODY KIT PAINT + TOP-LAYER EMBLEMS
  // =========================================================================
  let paintedBodyGuard: Float32Array | null = null;
  if (!isOriginalBody) {
    const [br, bg, bb] = hexToRgb(bodyColor.hex);
    const bodyTargetLum = (0.299 * br + 0.587 * bg + 0.114 * bb) / 255;

    const isCandy = bodyColor.finishLabel === 'Candy Gloss';
    const isMetallic =
      /metalik|metallic|silver|titanium|espresso|racing green|yamaha blue|orange sport/i.test(
        `${bodyColor.name} ${bodyColor.codeRef}`
      );
    const isPearl = bodyColor.id === 'body-pearl-white' || bodyTargetLum > 0.8;
    const isDarkStealth =
      bodyColor.id === 'body-matte-black' || Boolean(bodyColor.isOriginal);

    const maskKey = `${visualKey}::${startSrc}`;
    const semMask = visual.bodyMaskImage
      ? await buildSemanticMask(maskKey, visual, data, w, h)
      : null;

    if (semMask) {
      paintedBodyGuard = semMask.bodyAlpha;
      const { bodyAlpha, diffuseShade, clearSpec, emblemOnLight } = semMask;
      const n = w * h;

      // Clearcoat specular strength tuned per automotive finish
      const specStrength =
        bodyFinish === 'gloss'
          ? isCandy
            ? 1.04
            : isMetallic
            ? 0.92
            : 0.88
          : bodyFinish === 'satin'
          ? 0.34
          : 0.08;

      const shadeGamma =
        bodyFinish === 'gloss'
          ? isCandy
            ? 1.06
            : 0.92
          : bodyFinish === 'satin'
          ? 0.84
          : 0.76;

      for (let idx = 0; idx < n; idx++) {
        const bAlpha = bodyAlpha[idx];
        const p = idx * 4;
        const origR = data[p];
        const origG = data[p + 1];
        const origB = data[p + 2];

        // Subtle dark-chrome contrast enhancement for thin silver emblems over bright Putih Mutiara / Cream
        if (bAlpha <= 0.01) {
          if (bodyTargetLum > 0.76) {
            const eFactor = emblemOnLight[idx];
            if (eFactor > 0.01) {
              const darken = 1 - eFactor * 0.24;
              data[p] = clamp255(origR * darken);
              data[p + 1] = clamp255(origG * darken);
              data[p + 2] = clamp255(origB * darken);
            }
          }
          continue;
        }

        const diff = diffuseShade[idx];
        const shaped = Math.pow(diff, shadeGamma);
        const rawSpec = clearSpec[idx];
        const spec =
          bodyFinish === 'gloss'
            ? rawSpec * specStrength
            : bodyFinish === 'satin'
            ? Math.pow(rawSpec, 0.85) * specStrength
            : Math.pow(rawSpec, 1.15) * specStrength;

        let baseR: number;
        let baseG: number;
        let baseB: number;

        if (isDarkStealth) {
          // Stealth Matte / Satin Black: smooth velvety dark charcoal with controlled studio sheen
          const floor = bodyFinish === 'doff' ? 0.42 : 0.34;
          const gain = bodyFinish === 'doff' ? 0.72 : 0.84;
          const lit = floor + shaped * gain;
          const dr = Math.max(br, 26);
          const dg = Math.max(bg, 27);
          const db = Math.max(bb, 30);
          baseR = dr * lit;
          baseG = dg * lit;
          baseB = db * lit;
        } else if (isPearl) {
          // Luminous Pearl White / Cream Retro with silky 3D studio shading & cool pearl highlight
          const floor = bodyFinish === 'doff' ? 0.56 : 0.50;
          const gain = bodyFinish === 'doff' ? 0.44 : 0.52;
          const lit = floor + shaped * gain;
          baseR = br * lit;
          baseG = bg * lit;
          baseB = bb * lit;
        } else if (isCandy) {
          // Translucent Candy Gloss: deep velvet shadows + jewel-saturated metallic midtones + wet clearcoat
          const lit = 0.22 + shaped * 1.02;
          const midGlow = Math.sin(diff * Math.PI) * 0.20;
          const cr = br * (lit + midGlow);
          const cg = bg * (lit + midGlow * 0.68);
          const cb = bb * (lit + midGlow * 0.68);
          const cLum = 0.299 * cr + 0.587 * cg + 0.114 * cb;
          const satBoost = 1.18;
          baseR = cLum + (cr - cLum) * satBoost;
          baseG = cLum + (cg - cLum) * satBoost;
          baseB = cLum + (cb - cLum) * satBoost;
        } else if (isMetallic) {
          // Automotive Metallic Flop: rich shaded curves + shimmering metallic highlight flake
          const lit = 0.24 + shaped * 0.94;
          const flake = Math.pow(diff, 1.35) * 0.18;
          baseR = br * (lit + flake);
          baseG = bg * (lit + flake);
          baseB = bb * (lit + flake);
        } else {
          // Solid Automotive Paint (Gloss 2K / Satin / Doff): uniform full pigment with 3D depth
          const floor = bodyFinish === 'doff' ? 0.34 : bodyFinish === 'satin' ? 0.30 : 0.25;
          const gain = bodyFinish === 'doff' ? 0.78 : bodyFinish === 'satin' ? 0.86 : 0.96;
          const lit = floor + shaped * gain;
          baseR = br * lit;
          baseG = bg * lit;
          baseB = bb * lit;
        }

        // Physical Fresnel-style clearcoat reflection composited smoothly over basecoat
        const specBlend = clamp01(spec * (isPearl ? 0.55 : isDarkStealth ? 0.52 : 0.88));
        const specTintR = isPearl ? 255 : 244 + br * 0.04;
        const specTintG = isPearl ? 255 : 245 + bg * 0.04;
        const specTintB = isPearl ? 255 : 248 + bb * 0.03;

        const outR = baseR * (1 - specBlend) + specTintR * specBlend;
        const outG = baseG * (1 - specBlend) + specTintG * specBlend;
        const outB = baseB * (1 - specBlend) + specTintB * specBlend;

        // Blend strictly from original photo pixel (0% magenta ever enters output!)
        data[p] = clamp255(origR * (1 - bAlpha) + outR * bAlpha);
        data[p + 1] = clamp255(origG * (1 - bAlpha) + outG * bAlpha);
        data[p + 2] = clamp255(origB * (1 - bAlpha) + outB * bAlpha);
      }
    } else {
      // Fallback for any future custom template without bodyMaskImage
      const masks = buildPrecisionMasks(maskKey, visual, data, w, h);

      if (masks) {
        const { bodyAlpha, decalAlpha, valleyMask } = masks;
        const bodySpecBoost =
          bodyFinish === 'gloss'
            ? isCandy
              ? 0.58
              : isMetallic
              ? 0.5
              : 0.46
            : bodyFinish === 'satin'
            ? 0.22
            : 0.05;

        const specExp =
          bodyFinish === 'gloss' ? 1.85 : bodyFinish === 'satin' ? 1.45 : 1.25;

        const bodyContrastExp =
          bodyFinish === 'gloss'
            ? isCandy
              ? 1.02
              : 0.92
            : bodyFinish === 'satin'
            ? 0.84
            : 0.74;

        const lumScale = visual.bodyLumScale ?? 1.0;
        const n = w * h;

        for (let idx = 0; idx < n; idx++) {
          const bAlpha = bodyAlpha[idx];
          if (bAlpha <= 0.015) continue;

          const p = idx * 4;
          const origR = data[p];
          const origG = data[p + 1];
          const origB = data[p + 2];

          const lum = 0.299 * origR + 0.587 * origG + 0.114 * origB;
          // Smooth studio 3D illumination lift ensures even deep glossy black panels receive
          // 100% uniform, rich factory pigment coverage with zero blotchy dark centers!
          const rawNorm = visual.isLightBase
            ? clamp01(((lum - 118) / 132) * lumScale)
            : clamp01(
                0.28 + Math.pow(clamp01((lum - 4) / 148), 0.66) * 0.72 * lumScale
              );
          const shaped = Math.pow(rawNorm, bodyContrastExp);
          const rawSpec = visual.isLightBase
            ? clamp01((lum - 218) / 37)
            : clamp01((lum - 108) / 136);
          const spec = Math.pow(rawSpec, specExp) * bodySpecBoost;
          const seamDarken = 1 - valleyMask[idx] * 0.24;

          let baseR: number;
          let baseG: number;
          let baseB: number;

          if (isDarkStealth) {
            const floor = bodyFinish === 'doff' ? 0.40 : 0.32;
            const gain = bodyFinish === 'doff' ? 0.72 : 0.84;
            const lit = (floor + shaped * gain) * seamDarken;
            const dr = Math.max(br, 26);
            const dg = Math.max(bg, 27);
            const db = Math.max(bb, 30);
            baseR = dr * lit;
            baseG = dg * lit;
            baseB = db * lit;
          } else if (isPearl) {
            const floor = bodyFinish === 'doff' ? 0.56 : 0.50;
            const gain = bodyFinish === 'doff' ? 0.44 : 0.52;
            const lit = (floor + shaped * gain) * seamDarken;
            baseR = br * lit;
            baseG = bg * lit;
            baseB = bb * lit;
          } else if (isCandy) {
            const lit = (0.24 + shaped * 1.02) * seamDarken;
            const midGlow = Math.sin(rawNorm * Math.PI) * 0.20;
            const cr = br * (lit + midGlow);
            const cg = bg * (lit + midGlow * 0.68);
            const cb = bb * (lit + midGlow * 0.68);
            const cLum = 0.299 * cr + 0.587 * cg + 0.114 * cb;
            const satBoost = 1.18;
            baseR = cLum + (cr - cLum) * satBoost;
            baseG = cLum + (cg - cLum) * satBoost;
            baseB = cLum + (cb - cLum) * satBoost;
          } else if (isMetallic) {
            const lit = (0.26 + shaped * 0.94) * seamDarken;
            const flake = Math.pow(rawNorm, 1.35) * 0.18;
            baseR = br * (lit + flake);
            baseG = bg * (lit + flake);
            baseB = bb * (lit + flake);
          } else {
            const floor = bodyFinish === 'doff' ? 0.34 : bodyFinish === 'satin' ? 0.30 : 0.26;
            const gain = bodyFinish === 'doff' ? 0.78 : bodyFinish === 'satin' ? 0.86 : 0.96;
            const lit = (floor + shaped * gain) * seamDarken;
            baseR = br * lit;
            baseG = bg * lit;
            baseB = bb * lit;
          }

          const specBlend = clamp01(spec * (isPearl ? 0.58 : isDarkStealth ? 0.52 : 0.92));
          const specTintR = isPearl ? 255 : 244 + br * 0.04;
          const specTintG = isPearl ? 255 : 245 + bg * 0.04;
          const specTintB = isPearl ? 255 : 248 + bb * 0.03;

          const outR = baseR * (1 - specBlend) + specTintR * specBlend;
          const outG = baseG * (1 - specBlend) + specTintG * specBlend;
          const outB = baseB * (1 - specBlend) + specTintB * specBlend;

          let paintedR = origR * (1 - bAlpha) + outR * bAlpha;
          let paintedG = origG * (1 - bAlpha) + outG * bAlpha;
          let paintedB = origB * (1 - bAlpha) + outB * bAlpha;

          const dAlpha = decalAlpha[idx];
          if (dAlpha > 0.01) {
            let emblemR = origR;
            let emblemG = origG;
            let emblemB = origB;
            if (
              bodyTargetLum > 0.74 &&
              Math.max(origR, origG, origB) - Math.min(origR, origG, origB) < 22
            ) {
              emblemR = origR * 0.72;
              emblemG = origG * 0.72;
              emblemB = origB * 0.72;
            }
            paintedR = paintedR * (1 - dAlpha) + emblemR * dAlpha;
            paintedG = paintedG * (1 - dAlpha) + emblemG * dAlpha;
            paintedB = paintedB * (1 - dAlpha) + emblemB * dAlpha;
          }

          data[p] = clamp255(paintedR);
          data[p + 1] = clamp255(paintedG);
          data[p + 2] = clamp255(paintedB);
        }
      }
    }
  }

  // =========================================================================
  // PASS 2: WHEEL RIM SHADER
  // =========================================================================
  if (!rimAlreadyRendered) {
    const [tr, tg, tb] = hexToRgb(rimColor.hex);
    const targetLum = (0.299 * tr + 0.587 * tg + 0.114 * tb) / 255;
    const trN = tr / 255;
    const tgN = tg / 255;
    const tbN = tb / 255;

    const specularBoost =
      rimFinish === 'gloss'
        ? 0.24 + rimColor.metallic * 0.28
        : rimFinish === 'satin'
        ? 0.11 + rimColor.metallic * 0.14
        : 0.03 + rimColor.metallic * 0.05;

    const contrastExp =
      rimFinish === 'gloss' ? 1.14 : rimFinish === 'satin' ? 1.02 : 0.9;

    for (const zone of [visual.frontWheel, visual.rearWheel]) {
      const x0 = Math.max(0, Math.floor((zone.outer.cx - zone.outer.rx) * w));
      const x1 = Math.min(w - 1, Math.ceil((zone.outer.cx + zone.outer.rx) * w));
      const y0 = Math.max(0, Math.floor((zone.outer.cy - zone.outer.ry) * h));
      const y1 = Math.min(h - 1, Math.ceil((zone.outer.cy + zone.outer.ry) * h));

      for (let y = y0; y <= y1; y++) {
        const ny = y / h;
        for (let x = x0; x <= x1; x++) {
          const nx = x / w;
          let zoneAlpha = getZoneMaskAlpha(nx, ny, zone);
          if (zoneAlpha <= 0) continue;

          // Strictly prevent wheel rim paint from ever bleeding onto painted body/fender panels
          const pixelIdx = y * w + x;
          if (paintedBodyGuard && paintedBodyGuard[pixelIdx] > 0.05) {
            zoneAlpha *= Math.max(0, 1 - paintedBodyGuard[pixelIdx] * 1.45);
            if (zoneAlpha <= 0.01) continue;
          }

          const idx = pixelIdx * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;

          let pixelMask = 0;

          if (diffData) {
            const br = diffData[idx];
            const bg = diffData[idx + 1];
            const bb = diffData[idx + 2];
            const bLum = 0.299 * br + 0.587 * bg + 0.114 * bb;
            const delta = lum - bLum;
            if (delta <= 14) continue;
            pixelMask = Math.min(1, (delta - 14) / 36);
          } else if (visual.hasDarkRims) {
            // Dark/Black OEM Alloy Wheel Mode (e.g., Vario 125 Old KZR Putih):
            // Zone outer ellipse hugs the alloy rim lip strictly inside the rubber tire;
            // paint dark alloy rim & spokes while preserving white studio gaps through spokes!
            const minC = Math.min(r, g, b);
            const maxC = Math.max(r, g, b);
            const chroma = maxC - minC;

            if (minC > 196 && chroma < 16) continue;
            if (lum > 188) continue;
            if (chroma > 42) continue;

            const whiteGuard = lum > 135 ? smoothstep(188, 135, lum) : 1.0;
            const chromaGuard = chroma > 24 ? smoothstep(42, 24, chroma) : 1.0;
            pixelMask = whiteGuard * chromaGuard;
          } else {
            const minC = Math.min(r, g, b);
            const maxC = Math.max(r, g, b);
            const chroma = maxC - minC;

            // Smooth shaded-spoke silver rim detection (captures shaded spokes evenly without touching black rubber tires)
            if (lum < 48) continue;
            if (minC > 236 && chroma < 14) continue;
            if (chroma > 44) continue;

            const darkRamp = smoothstep(48, 86, lum);
            const whiteGuard = minC > 224 ? Math.max(0, (238 - minC) / 14) : 1;
            const chromaGuard = chroma > 24 ? Math.max(0, (44 - chroma) / 20) : 1;

            pixelMask = darkRamp * whiteGuard * chromaGuard;
          }

          const alpha = zoneAlpha * pixelMask;
          if (alpha <= 0.01) continue;

          const baseShade = visual.hasDarkRims
            ? clamp01(0.28 + (lum / 128) * 0.82)
            : Math.max(0.08, Math.min(1.18, lum / 215));
          const shapedShade = Math.pow(baseShade, contrastExp);
          const spec = visual.hasDarkRims
            ? Math.pow(Math.max(0, (lum - 62) / 92), 1.9) * specularBoost
            : Math.pow(Math.max(0, (lum - 175) / 75), 2.1) * specularBoost;
          const gain = (0.72 + rimColor.brightness * 0.45) * shapedShade;

          let outR: number;
          let outG: number;
          let outB: number;

          if (rimColor.id === 'black-oem' || targetLum < 0.18) {
            if (visual.hasDarkRims) {
              const darkLit = 0.55 + shapedShade * 0.55;
              outR = r * darkLit + spec * 95;
              outG = g * darkLit + spec * 98;
              outB = b * darkLit + spec * 105;
            } else {
              const darkScale = 0.24 + rimColor.brightness * 0.25;
              outR = r * darkScale * shapedShade + spec * 155;
              outG = g * darkScale * shapedShade + spec * 158;
              outB = b * darkScale * shapedShade + spec * 165;
            }
          } else if (rimColor.id === 'pearl-white') {
            const whiteLift = Math.min(1.0, 0.58 + shapedShade * 0.45);
            outR = 244 * whiteLift + spec * 35;
            outG = 246 * whiteLift + spec * 35;
            outB = 250 * whiteLift + spec * 38;
          } else {
            const mixR = trN * 255 * gain;
            const mixG = tgN * 255 * gain;
            const mixB = tbN * 255 * gain;
            const mixLum = 0.299 * mixR + 0.587 * mixG + 0.114 * mixB;
            const sat = rimColor.saturation;
            outR = mixLum + (mixR - mixLum) * sat + spec * (170 + trN * 85);
            outG = mixLum + (mixG - mixLum) * sat + spec * (170 + tgN * 85);
            outB = mixLum + (mixB - mixLum) * sat + spec * (170 + tbN * 85);
          }

          data[idx] = clamp255(r * (1 - alpha) + outR * alpha);
          data[idx + 1] = clamp255(g * (1 - alpha) + outG * alpha);
          data[idx + 2] = clamp255(b * (1 - alpha) + outB * alpha);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const url = canvas.toDataURL('image/jpeg', 0.95);

  if (renderCache.size > 48) {
    const firstKey = renderCache.keys().next().value;
    if (firstKey) renderCache.delete(firstKey);
  }
  renderCache.set(cacheKey, url);
  return url;
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  baseSize: number,
  minSize: number,
  weight: string,
  fontFamily: string,
  align: CanvasTextAlign
): void {
  let size = baseSize;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px ${fontFamily}`;

  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${fontFamily}`;
  }

  ctx.fillText(text, x, y, maxWidth);
}

/**
 * Computes a pixel-accurate studio background matte (0 = motorcycle foreground, 1 = studio wall/floor)
 * using border-connected flood-fill on the OEM base image + interior spoke/frame gap detection,
 * while strictly protecting painted body panels (even Putih Mutiara) and headlight/signal lenses.
 */
async function computeStudioBgMask(
  refImg: HTMLImageElement,
  w: number,
  h: number,
  visual?: BikeVisualTemplate
): Promise<Float32Array> {
  const refCanvas = document.createElement('canvas');
  refCanvas.width = w;
  refCanvas.height = h;
  const rctx = refCanvas.getContext('2d', { willReadFrequently: true });
  const n = w * h;
  const bgMask = new Float32Array(n);
  if (!rctx) return bgMask;

  rctx.imageSmoothingEnabled = true;
  rctx.imageSmoothingQuality = 'high';
  rctx.drawImage(refImg, 0, 0, w, h);
  const data = rctx.getImageData(0, 0, w, h).data;

  // Optional body mask check so even Pearl White body paint is 100% protected from behind-bike watermark
  let bodyAlpha: Float32Array | null = null;
  if (visual?.bodyMaskImage) {
    const maskKey = `dl-bg::${visual.baseImage}`;
    const sem = await buildSemanticMask(maskKey, visual, data, w, h);
    if (sem) bodyAlpha = sem.bodyAlpha;
  } else if (visual?.isLightBase && visual.bodyPolygons) {
    const maskKey = `dl-bg-poly::${visual.baseImage}`;
    const poly = buildPrecisionMasks(maskKey, visual, data, w, h);
    if (poly) bodyAlpha = poly.bodyAlpha;
  }

  const lumArr = new Float32Array(n);
  const minCArr = new Float32Array(n);
  const chromaArr = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    lumArr[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    minCArr[i] = minC;
    chromaArr[i] = maxC - minC;
  }

  // 1. Border-connected flood-fill (BFS) across the seamless studio backdrop & floor shadow
  const visited = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;

  const floorStartY = Math.floor(h * 0.75);

  const isBgPixel = (idx: number, y: number): boolean => {
    if (bodyAlpha && bodyAlpha[idx] > 0.08) return false;
    const chroma = chromaArr[idx];
    if (visual?.isLightBase) {
      if (chroma > 10) return false;
      const lum = lumArr[idx];
      const thresh = y >= floorStartY ? 228 : 244;
      return lum >= thresh;
    }
    if (chroma > 18) return false;
    const lum = lumArr[idx];
    const thresh = y >= floorStartY ? 184 : 216;
    return lum >= thresh;
  };

  const tryPush = (x: number, y: number) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    if (!isBgPixel(idx, y)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;

    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < w) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < h) tryPush(x, y + 1);
  }

  // 2. Smooth anti-aliased alpha for outer studio backdrop + 1px silhouette feathering
  for (let y = 0; y < h; y++) {
    const isFloor = y >= floorStartY;
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      const lum = lumArr[idx];
      const chroma = chromaArr[idx];

      if (visited[idx]) {
        if (isFloor) {
          // Gently fade watermark inside deeper floor shadows under the tires
          bgMask[idx] = smoothstep(184, 224, lum);
        } else {
          bgMask[idx] = smoothstep(214, 236, lum);
        }
        continue;
      }

      // 1px anti-aliased boundary neighbor check for silky motorcycle silhouettes
      if (
        (!bodyAlpha || bodyAlpha[idx] < 0.05) &&
        chroma <= 18 &&
        lum >= 205 &&
        ((x > 0 && visited[idx - 1]) ||
          (x + 1 < w && visited[idx + 1]) ||
          (y > 0 && visited[idx - w]) ||
          (y + 1 < h && visited[idx + w]))
      ) {
        bgMask[idx] = smoothstep(205, 238, lum) * 0.72;
        continue;
      }

      // 3. Interior pure-white studio gaps (between wheel spokes, behind frame/forks/swingarm)
      if (
        minCArr[idx] >= 234 &&
        chroma <= 10 &&
        (!bodyAlpha || bodyAlpha[idx] < 0.05)
      ) {
        let inExcludedLens = false;
        if (visual?.bodyExcludes && visual.bodyExcludes.length > 0) {
          const nx = x / w;
          const ny = y / h;
          for (let e = 0; e < visual.bodyExcludes.length; e++) {
            if (ellipseNormDist(nx, ny, visual.bodyExcludes[e]) < 1.05) {
              inExcludedLens = true;
              break;
            }
          }
        }
        if (!inExcludedLens) {
          bgMask[idx] = smoothstep(234, 246, minCArr[idx]);
        }
      }
    }
  }

  return bgMask;
}

export async function downloadSimulationHD(
  renderedSrc: string,
  bikeLabel: string,
  bodyName: string,
  rimName: string,
  rimFinishLabel: string,
  visual?: BikeVisualTemplate
): Promise<void> {
  const img = await loadImage(renderedSrc);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const footerH = Math.max(96, Math.round(h * 0.135));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h + footerH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, w, h);

  // Render crisp diagonal "#BACKYARDGARAGE" studio wall watermark STRICTLY BEHIND the motorcycle
  const wmCanvas = document.createElement('canvas');
  wmCanvas.width = w;
  wmCanvas.height = h;
  const wctx = wmCanvas.getContext('2d', { willReadFrequently: true });

  if (wctx) {
    wctx.fillStyle = '#FFFFFF';
    wctx.fillRect(0, 0, w, h);

    const wmText = '#BACKYARDGARAGE';
    const wmFontSize = Math.max(20, Math.round(w * 0.022));
    wctx.font = `800 ${wmFontSize}px Outfit, system-ui, sans-serif`;
    wctx.textAlign = 'center';
    wctx.textBaseline = 'middle';

    const angle = (-28 * Math.PI) / 180;
    const diag = Math.hypot(w, h);
    const textWidth = wctx.measureText(wmText).width;
    const stepX = Math.round(textWidth + wmFontSize * 1.15);
    const stepY = Math.round(wmFontSize * 2.15);

    wctx.save();
    wctx.translate(w / 2, h / 2);
    wctx.rotate(angle);
    wctx.fillStyle = 'rgba(24, 24, 28, 0.28)';

    let rowIdx = 0;
    for (let y = -diag * 0.65; y <= diag * 0.65; y += stepY) {
      const staggerX = (rowIdx % 2) * (stepX * 0.5);
      for (let x = -diag * 0.65 - stepX; x <= diag * 0.65 + stepX; x += stepX) {
        wctx.fillText(wmText, x + staggerX, y);
      }
      rowIdx += 1;
    }
    wctx.restore();

    // Compute exact studio background matte from base image so motorcycle foreground stays 100% crisp
    const matteRefImg = visual?.baseImage ? await loadImage(visual.baseImage) : img;
    const bgMask = await computeStudioBgMask(matteRefImg, w, h, visual);

    const bikeImgData = ctx.getImageData(0, 0, w, h);
    const bikePixels = bikeImgData.data;
    const wmPixels = wctx.getImageData(0, 0, w, h).data;
    const totalPixels = w * h;

    for (let i = 0; i < totalPixels; i++) {
      const m = bgMask[i];
      if (m <= 0.01) continue;

      const p = i * 4;
      // Multiply-blend watermark onto studio wall & floor shadow (motorcycle pixels stay untouched!)
      const wfR = wmPixels[p] / 255;
      const wfG = wmPixels[p + 1] / 255;
      const wfB = wmPixels[p + 2] / 255;

      const r = bikePixels[p];
      const g = bikePixels[p + 1];
      const b = bikePixels[p + 2];

      bikePixels[p] = clamp255(r * (1 - m + m * wfR));
      bikePixels[p + 1] = clamp255(g * (1 - m + m * wfG));
      bikePixels[p + 2] = clamp255(b * (1 - m + m * wfB));
    }

    ctx.putImageData(bikeImgData, 0, 0);
  }

  // Dark studio footer bar
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, h, w, footerH);

  // Crisp subtle top hairline divider
  ctx.fillStyle = '#27272A';
  ctx.fillRect(0, h, w, Math.max(1, Math.round(h * 0.0015)));

  const padX = Math.round(w * 0.028);
  const centerY = h + footerH / 2;
  const row1Y = h + footerH * 0.36;
  const row2Y = h + footerH * 0.67;
  let leftTextX = padX;

  try {
    const logoImg = await loadImage(BACKYARD_LOGO_SRC);
    const logoSize = Math.round(footerH * 0.64);
    const logoCx = padX + logoSize / 2;

    // White backing circle + clipped HD logo
    ctx.save();
    ctx.beginPath();
    ctx.arc(logoCx, centerY, logoSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.clip();

    const drawSize = logoSize * 1.12;
    ctx.drawImage(
      logoImg,
      logoCx - drawSize / 2,
      centerY - drawSize / 2,
      drawSize,
      drawSize
    );
    ctx.restore();

    // Crisp subtle circular ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(logoCx, centerY, logoSize / 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = Math.max(1.5, Math.round(footerH * 0.015));
    ctx.stroke();
    ctx.restore();

    leftTextX = padX + logoSize + Math.round(w * 0.016);
  } catch {
    // Fallback without logo
  }

  // Strictly separated Left (Brand) & Right (Specs) zones with center divider
  const dividerX = Math.round(w * 0.41);
  const gutter = Math.max(16, Math.round(w * 0.02));
  const leftMaxWidth = Math.max(120, dividerX - leftTextX - gutter);
  const rightMaxWidth = Math.max(160, w - padX - (dividerX + gutter));

  // Subtle vertical separator between Brand and Specs
  ctx.fillStyle = '#27272A';
  const sepHeight = Math.round(footerH * 0.56);
  ctx.fillRect(
    dividerX,
    Math.round(centerY - sepHeight / 2),
    Math.max(1, Math.round(w * 0.001)),
    sepHeight
  );

  // LEFT ZONE — 2 stacked lines: Brand Title + Identity Tag (no WhatsApp number)
  const brandTitleSize = Math.max(15, Math.round(footerH * 0.215));
  const brandSubSize = Math.max(11, Math.round(footerH * 0.145));

  ctx.fillStyle = '#FFFFFF';
  drawFittedText(
    ctx,
    'BACKYARD GARAGE by Taufiq',
    leftTextX,
    row1Y,
    leftMaxWidth,
    brandTitleSize,
    11,
    '700',
    'Outfit, system-ui, sans-serif',
    'left'
  );

  ctx.fillStyle = '#A1A1AA';
  drawFittedText(
    ctx,
    '#BACKGROUNDPINKWORKS',
    leftTextX,
    row2Y,
    leftMaxWidth,
    brandSubSize,
    10,
    '500',
    '"JetBrains Mono", ui-monospace, monospace',
    'left'
  );

  // RIGHT ZONE — 2 stacked lines: Motor Model/Year + Body & Velg Color Specs
  const specTitleSize = Math.max(14, Math.round(footerH * 0.2));
  const specSubSize = Math.max(12, Math.round(footerH * 0.155));

  ctx.fillStyle = '#FFFFFF';
  drawFittedText(
    ctx,
    bikeLabel,
    w - padX,
    row1Y,
    rightMaxWidth,
    specTitleSize,
    11,
    '700',
    'Outfit, system-ui, sans-serif',
    'right'
  );

  ctx.fillStyle = '#D4D4D8';
  drawFittedText(
    ctx,
    `Body: ${bodyName}  ·  Velg: ${rimName} (${rimFinishLabel})`,
    w - padX,
    row2Y,
    rightMaxWidth,
    specSubSize,
    10,
    '500',
    '"Plus Jakarta Sans", system-ui, sans-serif',
    'right'
  );

  const link = document.createElement('a');
  const slug = `${bikeLabel}-${bodyName}-${rimName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  link.download = `backyard-garage-${slug}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
