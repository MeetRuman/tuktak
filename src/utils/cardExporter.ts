import { LCD_THEMES } from '../data/themes';
import type { LcdThemeId } from '../types';

export interface ExportCardOptions {
  sender: string;
  message: string;
  themeId: LcdThemeId;
  timestamp?: string;
  dateLabel?: string;
}

export interface ExportCardResult {
  ok: boolean;
  filename?: string;
  error?: string;
}

const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1350;

const SKY_PALETTES: Record<
  LcdThemeId,
  { top: string; mid: string; bottom: string; horizonBack: string; horizonFront: string }
> = {
  green: {
    top: '#d6eef7',
    mid: '#f4f0e2',
    bottom: '#f7e5c6',
    horizonBack: '#e5cfb3',
    horizonFront: '#d6b898',
  },
  amber: {
    top: '#f8e6ce',
    mid: '#faf0dd',
    bottom: '#f6dbb3',
    horizonBack: '#e7cba9',
    horizonFront: '#d7b28c',
  },
  blue: {
    top: '#cde7f7',
    mid: '#eef4f5',
    bottom: '#f5e8d2',
    horizonBack: '#e2ceb6',
    horizonFront: '#d2b79c',
  },
};

/**
 * Splits a string into user-perceived grapheme clusters so Bangla conjuncts
 * and vowel signs are never split mid-character when wrapping very long tokens.
 */
function splitGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, {
      granularity: 'grapheme',
    });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/**
 * Word-wraps bilingual Bangla + English text cleanly for Canvas 2D rendering.
 */
function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const paragraphs = text.replace(/\r\n?/g, '\n').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }

    const words = para.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = '';
        }

        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const g of splitGraphemes(word)) {
            if (ctx.measureText(chunk + g).width <= maxWidth) {
              chunk += g;
            } else {
              if (chunk) lines.push(chunk);
              chunk = g;
            }
          }
          currentLine = chunk;
        } else {
          currentLine = word;
        }
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  if (lines.length <= maxLines) return lines;
  const clipped = lines.slice(0, maxLines);
  clipped[maxLines - 1] = `${clipped[maxLines - 1].replace(/\s+$/, '')}…`;
  return clipped;
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number]
): void {
  const [tl, tr, br, bl] = Array.isArray(r) ? r : [r, r, r, r];
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

function drawEditorialCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  alpha = 0.92
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  ctx.fillStyle = '#fffdf8';
  ctx.beginPath();
  ctx.arc(-44, 8, 22, 0, Math.PI * 2);
  ctx.arc(-16, -6, 30, 0, Math.PI * 2);
  ctx.arc(24, 0, 25, 0, Math.PI * 2);
  ctx.arc(50, 11, 18, 0, Math.PI * 2);
  ctx.fillRect(-46, 10, 98, 20);
  ctx.fill();

  // Warm cream cloud underside tint
  ctx.fillStyle = 'rgba(241, 222, 194, 0.55)';
  ctx.fillRect(-56, 24, 116, 6);
  ctx.restore();
}

async function ensureFontsReady(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.allSettled([
      document.fonts.load('600 24px "Noto Sans Bengali"'),
      document.fonts.load('700 28px "Noto Sans Bengali"'),
      document.fonts.load('600 24px "IBM Plex Mono"'),
      document.fonts.load('700 26px "IBM Plex Mono"'),
      document.fonts.load('600 22px "Plus Jakarta Sans"'),
    ]);
    await document.fonts.ready;
  } catch {
    // Proceed gracefully if browser restricts font loading API
  }
}

function getDefaultTime(): { timestamp: string; dateLabel: string } {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const day = String(now.getDate()).padStart(2, '0');
  return {
    timestamp: `${hh}:${mm}`,
    dateLabel: `${day} ${months[now.getMonth()] ?? 'Oct'} 11`,
  };
}

/**
 * Renders a standalone high-resolution 1080x1350 (4:5 portrait) sunlit editorial
 * nostalgic TukTak PNG card onto HTML5 Canvas 2D with crisp native Bangla shaping.
 */
export async function exportTukTakPngCard(
  options: ExportCardOptions
): Promise<ExportCardResult> {
  try {
    await ensureFontsReady();

    const canvas = document.createElement('canvas');
    canvas.width = CARD_WIDTH;
    canvas.height = CARD_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { ok: false, error: 'Canvas rendering is unavailable.' };
    }

    const theme = LCD_THEMES[options.themeId] ?? LCD_THEMES.green;
    const sky = SKY_PALETTES[options.themeId] ?? SKY_PALETTES.green;
    const timeFallback = getDefaultTime();
    const timestamp = options.timestamp || timeFallback.timestamp;
    const dateLabel = options.dateLabel || timeFallback.dateLabel;
    const safeSender = options.sender.trim() || 'টুকটাক';
    const safeMessage = options.message.trim();

    // =========================================================================
    // 1. Bright, Lively Editorial-Illustrated 2011 Sunlit Backdrop
    // =========================================================================
    const skyGrad = ctx.createLinearGradient(0, 0, 0, CARD_HEIGHT);
    skyGrad.addColorStop(0, sky.top);
    skyGrad.addColorStop(0.54, sky.mid);
    skyGrad.addColorStop(1, sky.bottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    // Warm sunlit halo & editorial sun disc (upper-left)
    const sunHalo = ctx.createRadialGradient(148, 138, 16, 148, 138, 280);
    sunHalo.addColorStop(0, 'rgba(255, 224, 148, 0.72)');
    sunHalo.addColorStop(0.45, 'rgba(255, 214, 132, 0.24)');
    sunHalo.addColorStop(1, 'rgba(255, 214, 132, 0)');
    ctx.fillStyle = sunHalo;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    ctx.beginPath();
    ctx.arc(148, 138, 52, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 223, 146, 0.92)';
    ctx.fill();

    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = 'rgba(222, 168, 86, 0.58)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(148, 138, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Soft editorial clouds
    drawEditorialCloud(ctx, 210, 268, 1.15, 0.9);
    drawEditorialCloud(ctx, 885, 206, 1.25, 0.88);
    drawEditorialCloud(ctx, 640, 128, 0.72, 0.68);

    // Swooping 2011 telephone wires across upper outer sky
    ctx.save();
    ctx.strokeStyle = 'rgba(146, 122, 96, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, 392);
    ctx.quadraticCurveTo(130, 442, 260, 412);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(815, 316);
    ctx.quadraticCurveTo(955, 368, 1100, 298);
    ctx.stroke();

    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(825, 344);
    ctx.quadraticCurveTo(965, 388, 1100, 326);
    ctx.stroke();

    // Two tiny perched birds on upper-right wire
    ctx.fillStyle = 'rgba(112, 88, 68, 0.64)';
    ctx.beginPath();
    ctx.ellipse(952, 336, 8.5, 5.8, 0, 0, Math.PI * 2);
    ctx.arc(959, 331, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(981, 338, 8, 5.5, 0, 0, Math.PI * 2);
    ctx.arc(974, 333, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Folded paper airplane + dashed loop trail (upper-right)
    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = 'rgba(188, 130, 82, 0.56)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(740, 178);
    ctx.bezierCurveTo(790, 148, 835, 162, 882, 126);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(888, 112);
    ctx.rotate(-0.26);
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = '#9a7856';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(42, 0);
    ctx.lineTo(16, 29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e7cfa9';
    ctx.beginPath();
    ctx.moveTo(12, 19);
    ctx.lineTo(42, 0);
    ctx.lineTo(22, 23);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Subtle reactive theme backlight wash behind handset
    const auraGrad = ctx.createRadialGradient(
      CARD_WIDTH / 2,
      540,
      40,
      CARD_WIDTH / 2,
      560,
      460
    );
    auraGrad.addColorStop(0, `rgba(${theme.deskGlowRgb}, 0.25)`);
    auraGrad.addColorStop(0.55, `rgba(${theme.deskGlowRgb}, 0.08)`);
    auraGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = auraGrad;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    // Sunlit 2011 Rooftop Horizon Silhouette along Bottom
    ctx.save();
    ctx.fillStyle = sky.horizonBack;
    ctx.beginPath();
    ctx.moveTo(0, CARD_HEIGHT);
    ctx.lineTo(0, 1185);
    ctx.lineTo(92, 1185);
    ctx.lineTo(92, 1152);
    ctx.lineTo(194, 1152);
    ctx.lineTo(194, 1178);
    ctx.lineTo(310, 1178);
    ctx.lineTo(310, 1164);
    ctx.lineTo(450, 1164);
    ctx.lineTo(450, 1192);
    ctx.lineTo(680, 1192);
    ctx.lineTo(680, 1162);
    ctx.lineTo(820, 1162);
    ctx.lineTo(820, 1184);
    ctx.lineTo(924, 1184);
    ctx.lineTo(924, 1146);
    ctx.lineTo(1018, 1146);
    ctx.lineTo(1018, 1174);
    ctx.lineTo(CARD_WIDTH, 1174);
    ctx.lineTo(CARD_WIDTH, CARD_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Foreground rooftop parapets + water tank + classic Yagi antenna
    ctx.fillStyle = sky.horizonFront;
    ctx.beginPath();
    ctx.moveTo(0, CARD_HEIGHT);
    ctx.lineTo(0, 1218);
    ctx.lineTo(138, 1218);
    ctx.lineTo(138, 1198);
    ctx.lineTo(256, 1198);
    ctx.lineTo(256, 1228);
    ctx.lineTo(834, 1228);
    ctx.lineTo(834, 1200);
    ctx.lineTo(978, 1200);
    ctx.lineTo(978, 1220);
    ctx.lineTo(CARD_WIDTH, 1220);
    ctx.lineTo(CARD_WIDTH, CARD_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Rooftop water tank (left)
    ctx.fillStyle = '#c5a282';
    roundedRect(ctx, 162, 1166, 44, 24, 3);
    ctx.fill();
    ctx.fillRect(170, 1190, 5, 10);
    ctx.fillRect(193, 1190, 5, 10);

    // Classic Yagi TV antenna (right)
    ctx.strokeStyle = '#ae8a6a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(918, 1138);
    ctx.lineTo(918, 1200);
    ctx.moveTo(896, 1148);
    ctx.lineTo(940, 1148);
    ctx.moveTo(901, 1159);
    ctx.lineTo(935, 1159);
    ctx.moveTo(906, 1170);
    ctx.lineTo(930, 1170);
    ctx.stroke();

    // Subtle sunlit window slits
    ctx.fillStyle = 'rgba(255, 247, 228, 0.72)';
    ctx.fillRect(46, 1236, 12, 16);
    ctx.fillRect(68, 1236, 12, 16);
    ctx.fillRect(996, 1234, 12, 16);
    ctx.fillRect(1018, 1234, 12, 16);
    ctx.restore();

    // Clean archival editorial inset border
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 100, 68, 0.22)';
    ctx.lineWidth = 1.8;
    roundedRect(ctx, 38, 38, CARD_WIDTH - 76, CARD_HEIGHT - 76, 26);
    ctx.stroke();
    ctx.restore();

    // =========================================================================
    // 2. Sculpted 2011 TUKTAK TT-11 Candybar Handset (High Contrast Pop)
    // =========================================================================
    const phoneW = 540;
    const phoneH = 1016;
    const phoneX = (CARD_WIDTH - phoneW) / 2;
    const phoneY = 118;

    // Grounded warm sunlit contact shadow
    ctx.save();
    ctx.shadowColor = 'rgba(68, 46, 22, 0.36)';
    ctx.shadowBlur = 54;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 30;
    roundedRect(ctx, phoneX, phoneY, phoneW, phoneH, [72, 72, 86, 86]);
    ctx.fillStyle = '#1d1f25';
    ctx.fill();
    ctx.restore();

    // Brushed metallic-titanium outer chamfer rim
    const rimGrad = ctx.createLinearGradient(
      phoneX,
      phoneY,
      phoneX + phoneW,
      phoneY + phoneH
    );
    rimGrad.addColorStop(0, '#858a94');
    rimGrad.addColorStop(0.24, '#4e535d');
    rimGrad.addColorStop(0.65, '#2b2e36');
    rimGrad.addColorStop(1, '#5d626d');
    roundedRect(ctx, phoneX, phoneY, phoneW, phoneH, [72, 72, 86, 86]);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    // Molded satin charcoal main chassis
    const bodyInset = 8;
    const bodyGrad = ctx.createLinearGradient(
      phoneX,
      phoneY,
      phoneX + phoneW,
      phoneY + phoneH
    );
    bodyGrad.addColorStop(0, '#363a42');
    bodyGrad.addColorStop(0.32, '#272a31');
    bodyGrad.addColorStop(0.75, '#1e2026');
    bodyGrad.addColorStop(1, '#191b20');
    roundedRect(
      ctx,
      phoneX + bodyInset,
      phoneY + bodyInset,
      phoneW - bodyInset * 2,
      phoneH - bodyInset * 2,
      [65, 65, 79, 79]
    );
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 248, 236, 0.16)';
    ctx.lineWidth = 1.5;
    roundedRect(
      ctx,
      phoneX + 18,
      phoneY + 18,
      phoneW - 36,
      phoneH - 36,
      [56, 56, 70, 70]
    );
    ctx.stroke();
    ctx.restore();

    // Earpiece speaker pill (5 recessed slots)
    const earW = 104;
    const earH = 16;
    const earX = CARD_WIDTH / 2 - earW / 2;
    const earY = phoneY + 34;
    roundedRect(ctx, earX, earY, earW, earH, 8);
    ctx.fillStyle = '#111317';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 245, 228, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    for (let s = 0; s < 5; s++) {
      roundedRect(ctx, earX + 12 + s * 17, earY + 5.5, 11, 5, 2.5);
      ctx.fillStyle = '#343841';
      ctx.fill();
    }

    // Glowing tiny notification LED pinhole
    ctx.save();
    ctx.beginPath();
    ctx.arc(phoneX + phoneW - 56, earY + 8, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = `rgb(${theme.deskGlowRgb})`;
    ctx.shadowColor = `rgba(${theme.deskGlowRgb}, 0.95)`;
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.restore();

    // Laser-etched TUKTAK brand nameplate
    ctx.fillStyle = 'rgba(214, 207, 196, 0.78)';
    ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('T U K T A K', CARD_WIDTH / 2, earY + 38);

    // =========================================================================
    // 3. Classic Metallic Screen Surround Bezel + Recessed Monochrome LCD
    // =========================================================================
    const bezelX = phoneX + 38;
    const bezelY = phoneY + 94;
    const bezelW = phoneW - 76;
    const bezelH = 426;

    const bezelGrad = ctx.createLinearGradient(
      bezelX,
      bezelY,
      bezelX + bezelW,
      bezelY + bezelH
    );
    bezelGrad.addColorStop(0, '#6e737d');
    bezelGrad.addColorStop(0.32, '#444952');
    bezelGrad.addColorStop(0.7, '#2a2d34');
    bezelGrad.addColorStop(1, '#585d67');
    roundedRect(ctx, bezelX, bezelY, bezelW, bezelH, 28);
    ctx.fillStyle = bezelGrad;
    ctx.fill();

    // Inner dark glass cavity
    const cavityX = bezelX + 10;
    const cavityY = bezelY + 10;
    const cavityW = bezelW - 20;
    const cavityH = bezelH - 36;
    roundedRect(ctx, cavityX, cavityY, cavityW, cavityH, 19);
    ctx.fillStyle = '#101215';
    ctx.fill();

    // Stamped TT-11 badge inside metallic bezel chin
    ctx.fillStyle = 'rgba(228, 222, 212, 0.62)';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TT-11', CARD_WIDTH / 2, bezelY + bezelH - 13);

    // Backlit Monochrome LCD Display
    const lcdX = cavityX + 10;
    const lcdY = cavityY + 10;
    const lcdW = cavityW - 20;
    const lcdH = cavityH - 20;

    ctx.save();
    roundedRect(ctx, lcdX, lcdY, lcdW, lcdH, 12);
    ctx.clip();

    const lcdGrad = ctx.createLinearGradient(lcdX, lcdY, lcdX, lcdY + lcdH);
    lcdGrad.addColorStop(0, theme.lcdBgStart);
    lcdGrad.addColorStop(1, theme.lcdBgEnd);
    ctx.fillStyle = lcdGrad;
    ctx.fillRect(lcdX, lcdY, lcdW, lcdH);

    // Subtle classic side-LED backlight edge bloom
    const leftLed = ctx.createRadialGradient(
      lcdX,
      lcdY + lcdH * 0.45,
      8,
      lcdX,
      lcdY + lcdH * 0.45,
      150
    );
    leftLed.addColorStop(0, 'rgba(255, 255, 240, 0.24)');
    leftLed.addColorStop(1, 'rgba(255, 255, 240, 0)');
    ctx.fillStyle = leftLed;
    ctx.fillRect(lcdX, lcdY, lcdW, lcdH);

    const rightLed = ctx.createRadialGradient(
      lcdX + lcdW,
      lcdY + lcdH * 0.45,
      8,
      lcdX + lcdW,
      lcdY + lcdH * 0.45,
      150
    );
    rightLed.addColorStop(0, 'rgba(255, 255, 240, 0.2)');
    rightLed.addColorStop(1, 'rgba(255, 255, 240, 0)');
    ctx.fillStyle = rightLed;
    ctx.fillRect(lcdX, lcdY, lcdW, lcdH);

    // Dot-matrix pixel grid
    ctx.fillStyle = 'rgba(0, 0, 0, 0.055)';
    for (let gx = lcdX; gx < lcdX + lcdW; gx += 4) {
      ctx.fillRect(gx, lcdY, 1, lcdH);
    }
    for (let gy = lcdY; gy < lcdY + lcdH; gy += 4) {
      ctx.fillRect(lcdX, gy, lcdW, 1);
    }

    // LCD Top Status Bar
    const ink = theme.lcdInk;
    ctx.fillStyle = ink;

    const sigX = lcdX + 16;
    const sigY = lcdY + 13;
    ctx.fillRect(sigX, sigY + 1, 7, 2);
    ctx.fillRect(sigX + 3, sigY + 3, 2, 13);
    ctx.fillRect(sigX + 10, sigY + 11, 3, 5);
    ctx.fillRect(sigX + 15, sigY + 8, 3, 8);
    ctx.fillRect(sigX + 20, sigY + 5, 3, 11);
    ctx.fillRect(sigX + 25, sigY + 1, 3, 15);

    ctx.font = '700 15px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('TT-11', sigX + 36, sigY + 9);

    const batX = lcdX + lcdW - 46;
    const batY = lcdY + 15;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(batX, batY, 26, 13);
    ctx.fillRect(batX + 27, batY + 3.5, 3, 6);
    ctx.fillRect(batX + 3, batY + 3, 4, 7);
    ctx.fillRect(batX + 8.5, batY + 3, 4, 7);
    ctx.fillRect(batX + 14, batY + 3, 4, 7);
    ctx.fillRect(batX + 19.5, batY + 3, 4, 7);

    ctx.textAlign = 'right';
    ctx.fillText(timestamp, batX - 10, sigY + 9);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(lcdX, lcdY + 38, lcdW, 1.5);

    // Sender & Date row
    ctx.fillStyle = ink;
    ctx.font = '700 19px "IBM Plex Mono", "Noto Sans Bengali", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(safeSender, lcdX + 18, lcdY + 49, lcdW - 150);

    ctx.globalAlpha = 0.72;
    ctx.font = '600 14px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(dateLabel, lcdX + lcdW - 18, lcdY + 53);
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(lcdX + 16, lcdY + 80, lcdW - 32, 1.5);

    // SMS Body Text (Bangla / Banglish / English crisp shaping)
    ctx.fillStyle = ink;
    const isLong = safeMessage.length > 115;
    const fontSize = isLong ? 20.5 : 23;
    const lineHeight = isLong ? 31.5 : 35;
    ctx.font = `600 ${fontSize}px "IBM Plex Mono", "Noto Sans Bengali", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const maxBodyWidth = lcdW - 38;
    const maxBodyLines = isLong ? 7 : 6;
    const wrappedLines = wrapCanvasText(
      ctx,
      safeMessage,
      maxBodyWidth,
      maxBodyLines
    );

    let textY = lcdY + 94;
    for (const line of wrappedLines) {
      ctx.fillText(line, lcdX + 18, textY);
      textY += lineHeight;
    }

    // Bottom Softkey Bar inside LCD
    const softBarY = lcdY + lcdH - 36;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(lcdX, softBarY, lcdW, 1.5);

    ctx.fillStyle = ink;
    ctx.font = '700 16px "IBM Plex Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('Reply', lcdX + 16, softBarY + 19);
    ctx.textAlign = 'right';
    ctx.fillText('Inbox', lcdX + lcdW - 16, softBarY + 19);

    // Diagonal glass sheen overlay
    const sheenGrad = ctx.createLinearGradient(
      lcdX,
      lcdY,
      lcdX + lcdW * 0.72,
      lcdY + lcdH * 0.68
    );
    sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    sheenGrad.addColorStop(0.42, 'rgba(255, 255, 255, 0.04)');
    sheenGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(lcdX, lcdY, lcdW, lcdH);

    // Recessed inner shadow around LCD perimeter
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.lineWidth = 6;
    roundedRect(ctx, lcdX, lcdY, lcdW, lcdH, 12);
    ctx.stroke();

    ctx.restore();

    // =========================================================================
    // 4. Sculpted Navigation Cluster (Softkeys, Call/End, Metallic D-Pad + OK)
    // =========================================================================
    const navTopY = bezelY + bezelH + 22;
    const sideBtnW = 118;
    const sideBtnH = 44;
    const leftBtnX = bezelX + 4;
    const rightBtnX = bezelX + bezelW - sideBtnW - 4;

    const drawHardwareKey = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      roundedRect(ctx, x, y + 4, w, h, r);
      ctx.fillStyle = '#0e1013';
      ctx.fill();

      const kGrad = ctx.createLinearGradient(x, y, x, y + h);
      kGrad.addColorStop(0, '#41454f');
      kGrad.addColorStop(0.5, '#2c3038');
      kGrad.addColorStop(1, '#202228');
      roundedRect(ctx, x, y, w, h, r);
      ctx.fillStyle = kGrad;
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 248, 236, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };

    // Left Softkey + Call
    drawHardwareKey(leftBtnX, navTopY, sideBtnW, sideBtnH, 14);
    roundedRect(ctx, leftBtnX + 41, navTopY + 20, 36, 4, 2);
    ctx.fillStyle = 'rgba(232, 226, 214, 0.88)';
    ctx.fill();

    drawHardwareKey(leftBtnX, navTopY + 58, sideBtnW, sideBtnH, 14);
    ctx.strokeStyle = '#75c47c';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(
      leftBtnX + sideBtnW / 2,
      navTopY + 84,
      11,
      Math.PI * 1.15,
      Math.PI * 1.85
    );
    ctx.stroke();

    // Right Softkey + End
    drawHardwareKey(rightBtnX, navTopY, sideBtnW, sideBtnH, 14);
    roundedRect(ctx, rightBtnX + 41, navTopY + 20, 36, 4, 2);
    ctx.fillStyle = 'rgba(232, 226, 214, 0.88)';
    ctx.fill();

    drawHardwareKey(rightBtnX, navTopY + 58, sideBtnW, sideBtnH, 14);
    ctx.strokeStyle = '#de7265';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(
      rightBtnX + sideBtnW / 2,
      navTopY + 86,
      11,
      Math.PI * 1.15,
      Math.PI * 1.85
    );
    ctx.stroke();

    // Center Brushed Metallic D-Pad Ring + OK Button
    const dpadW = 166;
    const dpadH = 112;
    const dpadX = CARD_WIDTH / 2 - dpadW / 2;
    const dpadY = navTopY - 4;

    roundedRect(ctx, dpadX, dpadY + 5, dpadW, dpadH, 34);
    ctx.fillStyle = '#0d0f12';
    ctx.fill();

    const dpadGrad = ctx.createLinearGradient(
      dpadX,
      dpadY,
      dpadX + dpadW,
      dpadY + dpadH
    );
    dpadGrad.addColorStop(0, '#727782');
    dpadGrad.addColorStop(0.45, '#41454f');
    dpadGrad.addColorStop(1, '#292c34');
    roundedRect(ctx, dpadX, dpadY, dpadW, dpadH, 34);
    ctx.fillStyle = dpadGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.26)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const okW = 76;
    const okH = 50;
    const okX = CARD_WIDTH / 2 - okW / 2;
    const okY = dpadY + (dpadH - okH) / 2;
    roundedRect(ctx, okX, okY, okW, okH, 16);
    ctx.fillStyle = '#25282f';
    ctx.fill();
    ctx.strokeStyle = '#131519';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#f2ebe0';
    ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OK', CARD_WIDTH / 2, okY + okH / 2 + 1);

    // =========================================================================
    // 5. Tactile 12-Key Raised Rubberized Keypad (with homing nub on '5')
    // =========================================================================
    const padTopY = navTopY + 128;
    const keyCols = 3;
    const keyGapX = 18;
    const keyGapY = 14;
    const keyW = (bezelW - 8 - keyGapX * 2) / keyCols;
    const keyH = 60;

    const keypadDefs = [
      { d: '1', sub: '∞' },
      { d: '2', sub: 'ABC' },
      { d: '3', sub: 'DEF' },
      { d: '4', sub: 'GHI' },
      { d: '5', sub: 'JKL', nub: true },
      { d: '6', sub: 'MNO' },
      { d: '7', sub: 'PQRS' },
      { d: '8', sub: 'TUV' },
      { d: '9', sub: 'WXYZ' },
      { d: '*', sub: '+' },
      { d: '0', sub: '␣' },
      { d: '#', sub: '⇧' },
    ];

    keypadDefs.forEach((k, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const kx = bezelX + 4 + col * (keyW + keyGapX);
      const ky = padTopY + row * (keyH + keyGapY);

      drawHardwareKey(kx, ky, keyW, keyH, 18);

      ctx.fillStyle = '#f4efe5';
      ctx.font = '700 25px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(k.d, kx + keyW * 0.36, ky + keyH / 2 + 1);

      ctx.fillStyle = `rgba(${theme.deskGlowRgb}, 0.78)`;
      ctx.font = '600 13px "IBM Plex Mono", monospace';
      ctx.fillText(k.sub, kx + keyW * 0.68, ky + keyH / 2 + 2);

      if (k.nub) {
        ctx.beginPath();
        ctx.arc(kx + keyW / 2, ky + keyH - 10, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(242, 234, 222, 0.56)';
        ctx.fill();
      }
    });

    // Chin microphone pinhole
    roundedRect(ctx, CARD_WIDTH / 2 - 22, phoneY + phoneH - 36, 44, 6, 3);
    ctx.fillStyle = '#0f1114';
    ctx.fill();

    // =========================================================================
    // 6. Clean Sunlit Editorial Signature Badge at Bottom
    // =========================================================================
    const sigPillW = 470;
    const sigPillH = 92;
    const sigPillX = (CARD_WIDTH - sigPillW) / 2;
    const sigPillY = phoneY + phoneH + 56;

    ctx.save();
    roundedRect(ctx, sigPillX, sigPillY, sigPillW, sigPillH, 46);
    ctx.fillStyle = 'rgba(255, 250, 240, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(154, 122, 86, 0.32)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#251d15';
    ctx.font = '700 30px "Noto Sans Bengali", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('টুকটাক · 2011', CARD_WIDTH / 2, sigPillY + 34);

    ctx.fillStyle = '#754e28';
    ctx.font = '600 14px "IBM Plex Mono", monospace';
    ctx.fillText(
      'TUKTAK POCKET SMS · ZERO SERVER STORAGE',
      CARD_WIDTH / 2,
      sigPillY + 66
    );

    // =========================================================================
    // 7. Export High-Res PNG Download
    // =========================================================================
    const asciiSlug = safeSender
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 16);
    const filename = asciiSlug
      ? `tuktak-2011-${asciiSlug}.png`
      : 'tuktak-2011-sms.png';

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png', 1.0)
    );

    const anchor = document.createElement('a');
    anchor.download = filename;

    if (blob) {
      const objectUrl = URL.createObjectURL(blob);
      anchor.href = objectUrl;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    } else {
      anchor.href = canvas.toDataURL('image/png');
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    }

    return { ok: true, filename };
  } catch {
    return {
      ok: false,
      error: 'Could not create PNG card on this browser.',
    };
  }
}
