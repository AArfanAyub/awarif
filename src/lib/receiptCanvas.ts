import { COLOUR_TOKENS, PAYMENT_METHOD, PAYEE_NAME, BRAND, WHATSAPP_NOTICE } from './config';
import { formatMYR } from './pricing';
import { buildReceiptSummary } from './receipt';
import type { Order } from '../types';

const SCALE = 2;
const PAGE_WIDTH = 760;
const INK = COLOUR_TOKENS.ink;
const ACCENT = COLOUR_TOKENS.accent;
const ACCENT_WASH = '#F7EDE8';
const HAIRLINE = COLOUR_TOKENS.hairline;
const MUTED = COLOUR_TOKENS.muted;
const TABLE_TOP = 470;
const ROW_HEIGHT = 34;
const QR_SIZE = 132;

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
}

function drawBrandMark(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy - 4, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 13);
  ctx.lineTo(cx + 20, cy + 13);
  ctx.stroke();
}

function drawImageQr(ctx: CanvasRenderingContext2D, url: string, x: number, y: number, size: number) {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, x, y, size, size);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = url;
  });
}

export async function renderReceipt(order: Order): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  const rows = Math.max(order.lines.length, 1);
  const pageHeight = Math.max(1240, Math.ceil(TABLE_TOP + rows * ROW_HEIGHT + 560));
  canvas.width = PAGE_WIDTH * SCALE;
  canvas.height = pageHeight * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(SCALE, SCALE);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, PAGE_WIDTH, pageHeight);
  ctx.fillStyle = INK;
  ctx.textBaseline = 'alphabetic';

  const left = 56;
  const right = PAGE_WIDTH - 56;

  drawBrandMark(ctx, left + 14, 96);
  ctx.fillStyle = INK;
  ctx.font = '600 22px Georgia, serif';
  ctx.fillText(BRAND, left + 44, 104);

  ctx.font = '600 13px Arial, sans-serif';
  ctx.fillStyle = MUTED;
  ctx.fillText('ORDER REFERENCE', left, 170);
  ctx.fillStyle = INK;
  ctx.font = '600 18px monospace';
  ctx.fillText(order.reference, left, 196);

  ctx.fillStyle = MUTED;
  ctx.font = '600 13px Arial, sans-serif';
  ctx.fillText('CUSTOMER', left, 240);
  ctx.fillStyle = INK;
  ctx.font = '15px Arial, sans-serif';
  ctx.fillText(order.name, left, 266);
  ctx.fillText(order.email, left, 290);
  ctx.fillText(order.phone, left, 314);

  ctx.fillStyle = MUTED;
  ctx.font = '600 13px Arial, sans-serif';
  ctx.fillText('PAYMENT METHOD', right - 220, 240);
  ctx.fillStyle = INK;
  ctx.font = '15px Arial, sans-serif';
  ctx.fillText("Touch 'n Go eWallet", right - 220, 266);
  ctx.fillText('(DuitNow QR)', right - 220, 290);

  ctx.fillStyle = MUTED;
  ctx.font = '600 13px Arial, sans-serif';
  ctx.fillText('FULFILLMENT', left, 360);
  ctx.fillStyle = INK;
  ctx.font = '15px Arial, sans-serif';
  ctx.fillText(order.shippingLabel, left, 386);

  ctx.fillStyle = MUTED;
  ctx.font = '600 13px Arial, sans-serif';
  const sectionLabel =
    order.fulfillment === 'pickup' ? 'COLLECTION' : 'DELIVERY ADDRESS';
  ctx.fillText(sectionLabel, right - 220, 360);
  ctx.fillStyle = INK;
  ctx.font = '15px Arial, sans-serif';
  if (order.fulfillment === 'pickup') {
    ctx.fillText('Collect from seller', right - 220, 386);
  } else {
    const words = order.address.split(/\s+/);
    let line = '';
    let y = 386;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 220) {
        ctx.fillText(line, right - 220, y);
        y += 24;
        line = w;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, right - 220, y);
  }

  // Table
  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(left, TABLE_TOP);
  ctx.lineTo(right, TABLE_TOP);
  ctx.stroke();

  ctx.fillStyle = MUTED;
  ctx.font = '600 12px Arial, sans-serif';
  ctx.fillText('ITEM', left, TABLE_TOP + 24);
  ctx.fillText('QTY', left + 360, TABLE_TOP + 24);
  ctx.fillText('UNIT', left + 440, TABLE_TOP + 24);
  ctx.fillText('AMOUNT', right - 60, TABLE_TOP + 24);

  let rowY = TABLE_TOP + ROW_HEIGHT;
  for (const line of order.lines) {
    ctx.fillStyle = INK;
    ctx.font = '15px Arial, sans-serif';
    ctx.fillText(line.name, left, rowY + 18);
    ctx.fillText(String(line.quantity), left + 360, rowY + 18);
    ctx.fillText(formatMYR(line.unitPrice), left + 440, rowY + 18);
    ctx.fillText(formatMYR(line.lineTotal), right - 60, rowY + 18);
    rowY += ROW_HEIGHT;
  }
  const unitsLineY = rowY + 12;
  ctx.fillStyle = MUTED;
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText(
    `${order.totalUnits} unit(s) — kasturi oils RM14.00 each, inhaler RM10.00`,
    left,
    unitsLineY
  );

  // Summary rows
  const summary = buildReceiptSummary(order);
  let sumY = unitsLineY + 44;
  for (const row of summary.lines) {
    ctx.fillStyle = INK;
    ctx.font = '15px Arial, sans-serif';
    ctx.fillText(row.label, left, sumY);
    ctx.fillText(formatMYR(row.amount), right - 60, sumY);
    sumY += 34;
  }

  ctx.strokeStyle = HAIRLINE;
  ctx.beginPath();
  ctx.moveTo(left, sumY);
  ctx.lineTo(right, sumY);
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.font = '600 18px Georgia, serif';
  ctx.fillText('TOTAL (MYR)', left, sumY + 34);
  ctx.fillText(formatMYR(summary.grandTotal), right - 60, sumY + 34);

  // QR block
  const qrY = sumY + 80;
  ctx.strokeStyle = HAIRLINE;
  roundRectPath(ctx, left, qrY, QR_SIZE, QR_SIZE);
  ctx.stroke();
  await drawImageQr(
    ctx,
    `${import.meta.env.BASE_URL}images/payment-qr.png`,
    left,
    qrY,
    QR_SIZE
  );
  ctx.fillStyle = INK;
  ctx.font = '600 13px Arial, sans-serif';
  ctx.fillText('Pay with Touch \'n Go eWallet', left + QR_SIZE + 24, qrY + 24);
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText('Scan this DuitNow QR', left + QR_SIZE + 24, qrY + 48);
  ctx.fillStyle = MUTED;
  ctx.font = '12px Arial, sans-serif';
  ctx.fillText(
    `DuitNow QR in the name of ${PAYEE_NAME}. Scannable in Touch 'n Go eWallet`,
    left + QR_SIZE + 24,
    qrY + 72
  );
  ctx.fillText('and most Malaysian banking apps.', left + QR_SIZE + 24, qrY + 92);

  // Accent wash band with WhatsApp notice
  const bandY = qrY + QR_SIZE + 48;
  ctx.fillStyle = ACCENT_WASH;
  ctx.fillRect(left - 8, bandY, PAGE_WIDTH - (left - 8) * 2, 64);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(left - 8, bandY, 3, 64);
  ctx.fillStyle = INK;
  ctx.font = '600 12px Arial, sans-serif';
  ctx.fillText(WHATSAPP_NOTICE, left + 16, bandY + 38);

  ctx.fillStyle = ACCENT;
  ctx.font = 'italic 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(summary.closingLine, PAGE_WIDTH / 2, bandY + 110);
  ctx.textAlign = 'left';

  return await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export function receiptFilename(reference: string): string {
  return `${BRAND}-receipt-${reference}.png`;
}

export { PAYMENT_METHOD };
