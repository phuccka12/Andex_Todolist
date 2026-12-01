export type CardThemeId = 'vintage';
export type CardAspectId = 'portrait' | 'square' | 'wide';

const VINTAGE_TEMPLATE_URL = '/images/christmas/vintage-postcard-template.jpg';

export interface CardThemeSpec {
  id: CardThemeId;
  label: string;
  swatch: string;
  bgTop: string;
  bgBottom: string;
  stageTop: string;
  stageBottom: string;
  border: string;
  accent: string;
  titleColor: string;
  textColor: string;
  mutedColor: string;
  snowColor: string;
  isDark: boolean;
}

export const CARD_THEMES: Record<CardThemeId, CardThemeSpec> = {
  vintage: {
    id: 'vintage',
    label: 'Thiệp Vintage',
    swatch: '#991B1B',
    bgTop: '#F5EAD5',
    bgBottom: '#EAD7B7',
    stageTop: '#F6EEDF',
    stageBottom: '#EADBC2',
    border: '#7C2D12',
    accent: '#B91C1C',
    titleColor: '#991B1B',
    textColor: '#3E2723',
    mutedColor: '#5D4037',
    snowColor: 'rgba(185, 28, 28, 0.14)',
    isDark: false,
  },
};

export interface ExportOrnamentInput {
  src: string;
  xPct: number;
  yPct: number;
  rotate: number;
  sizePx?: number;
  flipX?: boolean;
}

export interface ExportChristmasCardOptions {
  treeSrc: string;
  treeScalePct: number;
  ornaments: ExportOrnamentInput[];
  aspect: CardAspectId;
  themeId: CardThemeId;
  recipientName?: string;
  heading: string;
  message: string;
  senderName: string;
  streak?: number;
  showStreak?: boolean;
  previewWidthPx: number;
  previewHeightPx: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      if (lines.length < maxLines) lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
        if (lines.length >= maxLines) break;
      }
    }
    if (lines.length < maxLines) {
      lines.push(current);
    }
    if (lines.length >= maxLines) break;
  }

  return lines.slice(0, maxLines);
}

async function preloadAssets(urls: string[]): Promise<Map<string, HTMLImageElement>> {
  const uniqueUrls = Array.from(new Set(urls.filter(Boolean)));
  const loadedMap = new Map<string, HTMLImageElement>();
  await Promise.all(
    uniqueUrls.map(async (url) => {
      try {
        loadedMap.set(url, await loadImage(url));
      } catch {
        // Ignore missing image assets cleanly
      }
    })
  );
  return loadedMap;
}

function drawDecoratedTreeAndStickers(
  ctx: CanvasRenderingContext2D,
  loadedMap: Map<string, HTMLImageElement>,
  opts: ExportChristmasCardOptions,
  stageX: number,
  stageY: number,
  stageWidth: number,
  stageHeight: number
) {
  const treeImg = loadedMap.get(opts.treeSrc);
  if (treeImg) {
    const innerPad = Math.round(stageWidth * 0.03);
    const availW = stageWidth - innerPad * 2;
    const availH = stageHeight - innerPad * 2;
    const scaleFactor = Math.max(0.55, Math.min(1, opts.treeScalePct / 100));
    const maxW = availW * scaleFactor;
    const maxH = availH * scaleFactor;
    const ratio = Math.min(maxW / treeImg.width, maxH / treeImg.height);
    const drawW = treeImg.width * ratio;
    const drawH = treeImg.height * ratio;
    const drawX = stageX + (stageWidth - drawW) / 2;
    const drawY = stageY + (stageHeight - drawH) / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.drawImage(treeImg, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  const previewRefW = opts.previewWidthPx > 20 ? opts.previewWidthPx : 360;
  const previewRefH = opts.previewHeightPx > 20 ? opts.previewHeightPx : 224;
  // Scale stickers & horizontal offset relative to tree height (stageHeight / previewRefH)
  // so stickers stay 1:1 proportional to the tree regardless of Wide/Square/Portrait preview width
  const heightScale = stageHeight / previewRefH;
  const stageCenterX = stageX + stageWidth / 2;

  for (const orn of opts.ornaments) {
    const img = loadedMap.get(orn.src);
    if (!img) continue;

    const targetBoxPx = (orn.sizePx || 40) * heightScale;
    const ratio = Math.min(targetBoxPx / img.width, targetBoxPx / img.height);
    const dw = img.width * ratio;
    const dh = img.height * ratio;
    const rawCx = stageCenterX + (orn.xPct / 100 - 0.5) * previewRefW * heightScale;
    const cx = Math.max(stageX + dw * 0.35, Math.min(stageX + stageWidth - dw * 0.35, rawCx));
    const cy = stageY + (orn.yPct / 100) * stageHeight;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((orn.rotate * Math.PI) / 180);
    if (orn.flipX) ctx.scale(-1, 1);
    ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not encode PNG card'));
    }, 'image/png');
  });
}

async function ensureHandwritingFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('700 48px "Dancing Script"'),
        document.fonts.load('400 36px "Patrick Hand"'),
        document.fonts.ready,
      ]),
      new Promise<void>((resolve) => setTimeout(resolve, 1200)),
    ]);
  } catch {
    // Fallback gracefully if font network load fails
  }
}

async function renderVintagePostcardBlob(opts: ExportChristmasCardOptions): Promise<Blob> {
  const [, loadedMap] = await Promise.all([
    ensureHandwritingFonts(),
    preloadAssets([
      VINTAGE_TEMPLATE_URL,
      opts.treeSrc,
      ...opts.ornaments.map((o) => o.src),
    ]),
  ]);
  const templateImg = loadedMap.get(VINTAGE_TEMPLATE_URL);
  if (!templateImg) {
    throw new Error('Không tải được mẫu thiệp Vintage.');
  }

  const cardWidth = 2048;
  const cardHeight = Math.round((templateImg.height / templateImg.width) * cardWidth);

  const canvas = document.createElement('canvas');
  canvas.width = cardWidth;
  canvas.height = cardHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  ctx.drawImage(templateImg, 0, 0, cardWidth, cardHeight);

  // Left Parchment generous center zone (fills parchment nicely while clearing tag, snowman & cottage)
  const stageX = Math.round(cardWidth * 0.132);
  const stageY = Math.round(cardHeight * 0.175);
  const stageWidth = Math.round(cardWidth * 0.398);
  const stageHeight = Math.round(cardHeight * 0.625);

  ctx.save();
  drawRoundedRect(ctx, stageX, stageY, stageWidth, stageHeight, 28);
  ctx.clip();
  ctx.globalAlpha = 0.96;
  drawDecoratedTreeAndStickers(ctx, loadedMap, opts, stageX, stageY, stageWidth, stageHeight);
  ctx.restore();

  // Right Note Sheet — realistic handwritten ink blended into vintage stationery paper
  const noteLeftX = Math.round(cardWidth * 0.632);
  const noteMaxW = Math.round(cardWidth * 0.298);
  const cursiveFont = '"Dancing Script", "Segoe Print", cursive';
  const handFont = '"Patrick Hand", "Segoe Print", cursive';

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.shadowColor = 'rgba(72, 42, 24, 0.16)';
  ctx.shadowBlur = 1.2;

  // Fill "To you, ________" line at ~79.8% X, ~26.8% Y
  const recipient = (opts.recipientName || '').trim();
  if (recipient) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4A2B18';
    ctx.font = `700 42px ${cursiveFont}`;
    ctx.translate(Math.round(cardWidth * 0.798), Math.round(cardHeight * 0.268));
    ctx.rotate(-0.014);
    ctx.fillText(recipient, 0, 0, Math.round(cardWidth * 0.155));
    ctx.restore();
  }

  // Faint ruled note lines across the body area so handwriting sits naturally on paper
  const lineStartY = Math.round(cardHeight * 0.495);
  const lineGapY = 58;
  ctx.save();
  ctx.strokeStyle = 'rgba(122, 84, 56, 0.17)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 5; row++) {
    const ry = lineStartY + row * lineGapY + 9;
    ctx.beginPath();
    ctx.moveTo(noteLeftX, ry);
    ctx.lineTo(noteLeftX + noteMaxW, ry - 2);
    ctx.stroke();
  }
  ctx.restore();

  // Handwritten Card Heading (left-aligned with gentle natural slant)
  let headY = Math.round(cardHeight * 0.376);
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8A241E';
  ctx.font = `700 50px ${cursiveFont}`;
  const headingLines = wrapLines(
    ctx,
    (opts.heading || 'Merry Christmas & Happy New Year!').trim(),
    noteMaxW,
    2
  );
  for (let i = 0; i < headingLines.length; i++) {
    ctx.save();
    ctx.translate(noteLeftX, headY + i * 54);
    ctx.rotate(-0.01);
    ctx.fillText(headingLines[i], 0, 0, noteMaxW);
    ctx.restore();
  }
  ctx.restore();

  // Handwritten Body Message resting along the faint stationery lines
  ctx.save();
  ctx.globalAlpha = 0.88;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#462A19';
  ctx.font = `400 36px ${handFont}`;
  const msgLines = wrapLines(
    ctx,
    opts.message || 'Chúc bạn mùa Giáng Sinh an lành và ấm áp!',
    noteMaxW,
    5
  );
  for (let i = 0; i < msgLines.length; i++) {
    const ly = lineStartY + i * lineGapY;
    ctx.save();
    ctx.translate(noteLeftX, ly);
    ctx.rotate(-0.005);
    ctx.fillText(msgLines[i], 0, 0, noteMaxW);
    ctx.restore();
  }
  ctx.restore();

  // Bottom-left handwritten signature (safely left of stamp & candy cane)
  const sigY = Math.round(cardHeight * 0.818);
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4A2B18';
  ctx.font = `700 40px ${cursiveFont}`;
  ctx.translate(noteLeftX, sigY);
  ctx.rotate(-0.012);
  ctx.fillText(`From: ${opts.senderName || 'Gencoore'}`, 0, 0, Math.round(cardWidth * 0.22));
  ctx.restore();

  if (opts.showStreak && opts.streak) {
    ctx.save();
    ctx.globalAlpha = 0.82;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#435B39';
    ctx.font = `400 25px ${handFont}`;
    ctx.fillText(
      `✦ Streak ${opts.streak} ngày học • Gencoore`,
      noteLeftX,
      sigY + 38,
      Math.round(cardWidth * 0.22)
    );
    ctx.restore();
  }

  ctx.restore(); // End multiply paper-ink blend

  return canvasToPngBlob(canvas);
}

export async function renderChristmasCardBlob(
  opts: ExportChristmasCardOptions
): Promise<Blob> {
  return renderVintagePostcardBlob(opts);
}

let personSegmenterPromise: Promise<any> | null = null;

async function getPersonSegmenter() {
  if (!personSegmenterPromise) {
    personSegmenterPromise = (async () => {
      const { FilesetResolver, ImageSegmenter } = await import('@mediapipe/tasks-vision');
      const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      return ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/mediapipe/selfie_segmenter.tflite',
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
    })().catch((err) => {
      personSegmenterPromise = null;
      throw err;
    });
  }
  return personSegmenterPromise;
}

function wrapSilhouetteWithWhiteStickerBorder(
  source: HTMLCanvasElement | HTMLImageElement,
  srcW: number,
  srcH: number
): string {
  const maxInnerDim = 280;
  const pad = 18;
  const scale = Math.min(maxInnerDim / srcW, maxInnerDim / srcH, 1);
  const dw = Math.max(24, Math.round(srcW * scale));
  const dh = Math.max(24, Math.round(srcH * scale));
  const outW = dw + pad * 2;
  const outH = dh + pad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // White silhouette mask
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = outW;
  maskCanvas.height = outH;
  const mCtx = maskCanvas.getContext('2d');

  // Soft outer contour mask so white sticker border pops cleanly on light paper
  const edgeCanvas = document.createElement('canvas');
  edgeCanvas.width = outW;
  edgeCanvas.height = outH;
  const eCtx = edgeCanvas.getContext('2d');

  if (mCtx && eCtx) {
    mCtx.drawImage(source, pad, pad, dw, dh);
    mCtx.globalCompositeOperation = 'source-in';
    mCtx.fillStyle = '#FFFFFF';
    mCtx.fillRect(0, 0, outW, outH);

    eCtx.drawImage(source, pad, pad, dw, dh);
    eCtx.globalCompositeOperation = 'source-in';
    eCtx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    eCtx.fillRect(0, 0, outW, outH);

    const steps = 24;
    const outerR = 11;
    for (let a = 0; a < steps; a++) {
      const rad = (a / steps) * Math.PI * 2;
      ctx.drawImage(edgeCanvas, Math.cos(rad) * outerR, Math.sin(rad) * outerR);
    }

    const whiteR = 9;
    for (let a = 0; a < steps; a++) {
      const rad = (a / steps) * Math.PI * 2;
      ctx.drawImage(maskCanvas, Math.cos(rad) * whiteR, Math.sin(rad) * whiteR);
    }
  }

  ctx.drawImage(source, pad, pad, dw, dh);
  return canvas.toDataURL('image/png');
}

function cropCanvasToOpaqueBounds(srcCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const ctx = srcCanvas.getContext('2d');
  if (!ctx) return srcCanvas;

  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return srcCanvas;

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cCtx = cropped.getContext('2d');
  if (cCtx) {
    cCtx.drawImage(srcCanvas, minX, minY, cw, ch, 0, 0, cw, ch);
  }
  return cropped;
}

/**
 * Turns any uploaded photo into a full-person AI die-cut sticker with a crisp
 * white sticker outline (preserving the whole person silhouette — never a circle).
 */
export async function createFaceOrnamentDataUrl(imageSrc: string): Promise<string> {
  const img = await loadImage(imageSrc);

  // 1. Check if the uploaded image ALREADY has a transparent background cutout
  const probeCanvas = document.createElement('canvas');
  probeCanvas.width = 64;
  probeCanvas.height = 64;
  const pCtx = probeCanvas.getContext('2d');
  let hasAlphaCutout = false;
  if (pCtx) {
    pCtx.drawImage(img, 0, 0, 64, 64);
    const data = pCtx.getImageData(0, 0, 64, 64).data;
    let transparentCount = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 200) transparentCount++;
    }
    hasAlphaCutout = transparentCount > 64 * 64 * 0.05;
  }

  if (hasAlphaCutout) {
    const rawCanvas = document.createElement('canvas');
    const maxRaw = 512;
    const rScale = Math.min(maxRaw / img.width, maxRaw / img.height, 1);
    rawCanvas.width = Math.max(1, Math.round(img.width * rScale));
    rawCanvas.height = Math.max(1, Math.round(img.height * rScale));
    const rCtx = rawCanvas.getContext('2d');
    if (rCtx) {
      rCtx.drawImage(img, 0, 0, rawCanvas.width, rawCanvas.height);
      const tight = cropCanvasToOpaqueBounds(rawCanvas);
      return wrapSilhouetteWithWhiteStickerBorder(tight, tight.width, tight.height);
    }
    return wrapSilhouetteWithWhiteStickerBorder(img, img.width, img.height);
  }

  // 2. Run local MediaPipe AI Selfie/Person Segmentation to cut out the full person
  const maxWorkDim = 512;
  const scale = Math.min(maxWorkDim / img.width, maxWorkDim / img.height, 1);
  const workW = Math.max(64, Math.round(img.width * scale));
  const workH = Math.max(64, Math.round(img.height * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = workW;
  workCanvas.height = workH;
  const wCtx = workCanvas.getContext('2d');
  if (!wCtx) throw new Error('Canvas 2D unavailable');
  wCtx.drawImage(img, 0, 0, workW, workH);

  const segmenter = await getPersonSegmenter();
  const result = segmenter.segment(workCanvas);
  const masks = result?.confidenceMasks || [];
  const personMask = masks.length >= 2 ? masks[1] : masks[0];

  if (!personMask) {
    result?.close?.();
    throw new Error('Không nhận diện được người trong ảnh.');
  }

  const maskData: Float32Array = personMask.getAsFloat32Array();
  const maskW: number = personMask.width || workW;
  const maskH: number = personMask.height || workH;

  // Detect if mask is inverted by comparing center vs outer corners
  let centerSum = 0;
  let centerCnt = 0;
  for (let y = Math.floor(maskH * 0.3); y < Math.floor(maskH * 0.7); y += 2) {
    for (let x = Math.floor(maskW * 0.3); x < Math.floor(maskW * 0.7); x += 2) {
      centerSum += maskData[y * maskW + x];
      centerCnt++;
    }
  }
  const cornerAvg =
    (maskData[0] +
      maskData[maskW - 1] +
      maskData[(maskH - 1) * maskW] +
      maskData[maskH * maskW - 1]) /
    4;
  const isInverted = centerCnt > 0 && centerSum / centerCnt < cornerAvg - 0.15;

  const imgData = wCtx.getImageData(0, 0, workW, workH);
  const pixels = imgData.data;
  let fgPixels = 0;

  for (let y = 0; y < workH; y++) {
    const my = Math.min(maskH - 1, Math.floor((y / workH) * maskH));
    for (let x = 0; x < workW; x++) {
      const mx = Math.min(maskW - 1, Math.floor((x / workW) * maskW));
      const rawConf = maskData[my * maskW + mx];
      const conf = isInverted ? 1 - rawConf : rawConf;
      // Smoothstep alpha feathering around edge threshold
      const t = Math.max(0, Math.min(1, (conf - 0.36) / 0.32));
      const alpha = Math.round(t * t * (3 - 2 * t) * 255);
      pixels[(y * workW + x) * 4 + 3] = alpha;
      if (alpha > 128) fgPixels++;
    }
  }

  result?.close?.();

  if (fgPixels < workW * workH * 0.015) {
    throw new Error('Không thấy rõ dáng người trong ảnh, hãy thử ảnh rõ người hơn nhé!');
  }

  wCtx.putImageData(imgData, 0, 0);
  const tightCutout = cropCanvasToOpaqueBounds(workCanvas);
  return wrapSilhouetteWithWhiteStickerBorder(tightCutout, tightCutout.width, tightCutout.height);
}


