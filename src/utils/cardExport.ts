import jsPDF from 'jspdf';
import backCardUrl from '../assets/back-card.webp';
import frontCardUrl from '../assets/front-card-3.png';

/** ISO/IEC 7810 ID-1 / CR80 — ATM / credit card (landscape) */
export const CARD_WIDTH_MM = 85.6;
export const CARD_HEIGHT_MM = 53.98;

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;
export const A3_WIDTH_MM = 297;
export const A3_HEIGHT_MM = 420;

/** Artwork extends this far past trim on each side */
export const BLEED_MM = 3;
/** Minimum space between trim edges (crop marks + cut clearance) */
export const CUT_GUTTER_MM = 10;
/** Outer page margin (printer + crop marks) */
export const PAGE_MARGIN_MM = 10;

const CROP_MARK_LEN_MM = 3;
const CROP_MARK_GAP_MM = 1.5;
const JPEG_QUALITY = 0.95;

/** Measured seat fill box on front-card-3.png (1578×996) */
const SEAT_BOX = {
  left: 0.7148,
  top: 0.7841,
  width: 0.1578,
  height: 0.0602,
};

export type PaperSize = 'a4' | 'a3';
export type DuplexEdge = 'long' | 'short';

type SeatCardInput = {
  row: string;
  seatNumber: string;
};

export type ImpositionLayout = {
  paper: PaperSize;
  pageWidthMm: number;
  pageHeightMm: number;
  cols: number;
  rows: number;
  cardsPerSheet: number;
  originX: number;
  originY: number;
  stepX: number;
  stepY: number;
  cardWidthMm: number;
  cardHeightMm: number;
  bleedMm: number;
  gutterMm: number;
  marginMm: number;
};

export type ImpositionValidation = {
  ok: boolean;
  errors: string[];
  layout: ImpositionLayout;
  totalCards: number;
  sheetCount: number;
  pageCount: number;
};

function paperDims(paper: PaperSize): { w: number; h: number } {
  return paper === 'a3'
    ? { w: A3_WIDTH_MM, h: A3_HEIGHT_MM }
    : { w: A4_WIDTH_MM, h: A4_HEIGHT_MM };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function drawFrontCard(
  frontImg: HTMLImageElement,
  seatLabel: string,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = frontImg.naturalWidth;
  canvas.height = frontImg.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.drawImage(frontImg, 0, 0);

  const x = SEAT_BOX.left * canvas.width;
  const y = SEAT_BOX.top * canvas.height;
  const w = SEAT_BOX.width * canvas.width;
  const h = SEAT_BOX.height * canvas.height;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const fontSize = Math.round(h * 0.5);
  ctx.font = `800 ${fontSize}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = '#111111';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(seatLabel, x + w / 2, y + h / 2 + fontSize * 0.04);
  ctx.restore();

  return canvas;
}

function canvasToJpegDataUrl(canvas: HTMLCanvasElement, quality = JPEG_QUALITY) {
  return canvas.toDataURL('image/jpeg', quality);
}

/** Maximise CR80 cards on a portrait sheet with bleed + cut gutters. */
export function computeImpositionLayout(paper: PaperSize): ImpositionLayout {
  const { w: pageWidthMm, h: pageHeightMm } = paperDims(paper);
  const stepX = CARD_WIDTH_MM + CUT_GUTTER_MM;
  const stepY = CARD_HEIGHT_MM + CUT_GUTTER_MM;
  const usableW = pageWidthMm - 2 * PAGE_MARGIN_MM;
  const usableH = pageHeightMm - 2 * PAGE_MARGIN_MM;

  const cols = Math.max(1, Math.floor((usableW + CUT_GUTTER_MM) / stepX));
  const rows = Math.max(1, Math.floor((usableH + CUT_GUTTER_MM) / stepY));
  const gridW = cols * CARD_WIDTH_MM + (cols - 1) * CUT_GUTTER_MM;
  const gridH = rows * CARD_HEIGHT_MM + (rows - 1) * CUT_GUTTER_MM;

  return {
    paper,
    pageWidthMm,
    pageHeightMm,
    cols,
    rows,
    cardsPerSheet: cols * rows,
    originX: (pageWidthMm - gridW) / 2,
    originY: (pageHeightMm - gridH) / 2,
    stepX,
    stepY,
    cardWidthMm: CARD_WIDTH_MM,
    cardHeightMm: CARD_HEIGHT_MM,
    bleedMm: BLEED_MM,
    gutterMm: CUT_GUTTER_MM,
    marginMm: PAGE_MARGIN_MM,
  };
}

export function validateImposition(
  totalCards: number,
  paper: PaperSize,
): ImpositionValidation {
  const layout = computeImpositionLayout(paper);
  const errors: string[] = [];

  if (layout.cardWidthMm !== CARD_WIDTH_MM || layout.cardHeightMm !== CARD_HEIGHT_MM) {
    errors.push('Card trim size must be CR80 85.6×53.98 mm');
  }
  if (layout.bleedMm !== 3) errors.push('Bleed must be 3 mm');
  if (layout.gutterMm < 2 * BLEED_MM) {
    errors.push('Gutter too small for opposing bleeds');
  }
  if (layout.originX < BLEED_MM + CROP_MARK_GAP_MM) {
    errors.push('Horizontal margin too tight for bleed/crop marks');
  }
  if (layout.originY < BLEED_MM + CROP_MARK_GAP_MM) {
    errors.push('Vertical margin too tight for bleed/crop marks');
  }

  const right =
    layout.originX +
    (layout.cols - 1) * layout.stepX +
    CARD_WIDTH_MM;
  const bottom =
    layout.originY +
    (layout.rows - 1) * layout.stepY +
    CARD_HEIGHT_MM;
  if (right + BLEED_MM > layout.pageWidthMm - 2) {
    errors.push('Cards exceed page width with bleed');
  }
  if (bottom + BLEED_MM > layout.pageHeightMm - 2) {
    errors.push('Cards exceed page height with bleed');
  }
  if (layout.cardsPerSheet < 1) errors.push('No cards fit on sheet');

  const sheetCount = Math.ceil(Math.max(0, totalCards) / layout.cardsPerSheet) || 0;
  return {
    ok: errors.length === 0,
    errors,
    layout,
    totalCards,
    sheetCount,
    pageCount: sheetCount * 2,
  };
}

function slotPosition(
  layout: ImpositionLayout,
  col: number,
  row: number,
): { x: number; y: number } {
  return {
    x: layout.originX + col * layout.stepX,
    y: layout.originY + row * layout.stepY,
  };
}

/** Map front grid slot → back grid slot for duplex flip edge. */
function duplexSlot(
  col: number,
  row: number,
  cols: number,
  rows: number,
  edge: DuplexEdge,
): { col: number; row: number } {
  if (edge === 'long') {
    // Portrait long-edge flip mirrors left↔right
    return { col: cols - 1 - col, row };
  }
  // Short-edge flip mirrors top↔bottom
  return { col, row: rows - 1 - row };
}

function drawCropMarks(doc: jsPDF, x: number, y: number) {
  const mark = CROP_MARK_LEN_MM;
  const gap = CROP_MARK_GAP_MM;
  doc.setDrawColor(40);
  doc.setLineWidth(0.12);

  const corners: [number, number, number, number][] = [
    [x, y, -1, -1],
    [x + CARD_WIDTH_MM, y, 1, -1],
    [x, y + CARD_HEIGHT_MM, -1, 1],
    [x + CARD_WIDTH_MM, y + CARD_HEIGHT_MM, 1, 1],
  ];

  for (const [cx, cy, ox, oy] of corners) {
    doc.line(cx + ox * gap, cy, cx + ox * (gap + mark), cy);
    doc.line(cx, cy + oy * gap, cx, cy + oy * (gap + mark));
  }
}

function placeCardImage(
  doc: jsPDF,
  dataUrl: string,
  trimX: number,
  trimY: number,
  alias?: string,
) {
  const bleed = BLEED_MM;
  doc.addImage(
    dataUrl,
    'JPEG',
    trimX - bleed,
    trimY - bleed,
    CARD_WIDTH_MM + bleed * 2,
    CARD_HEIGHT_MM + bleed * 2,
    alias,
  );
  drawCropMarks(doc, trimX, trimY);
}

/**
 * Duplex imposition PDF:
 * odd pages = fronts (batch), even pages = matching backs (mirrored for flip).
 * CR80 85.6×53.98 mm, 3 mm bleed, crop marks, maximised grid.
 */
export async function downloadDuplexCardsPdf(
  seats: SeatCardInput[],
  filename: string,
  options?: {
    paper?: PaperSize;
    duplexEdge?: DuplexEdge;
    onProgress?: (done: number, total: number) => void;
  },
) {
  if (!seats.length) throw new Error('No cards to export');

  const paper = options?.paper ?? 'a4';
  const duplexEdge = options?.duplexEdge ?? 'long';
  const onProgress = options?.onProgress;
  const validation = validateImposition(seats.length, paper);
  if (!validation.ok) {
    throw new Error(validation.errors.join('; '));
  }

  const layout = validation.layout;
  const [frontImg, backImg] = await Promise.all([
    loadImage(frontCardUrl),
    loadImage(backCardUrl),
  ]);

  const backCanvas = document.createElement('canvas');
  backCanvas.width = backImg.naturalWidth;
  backCanvas.height = backImg.naturalHeight;
  const backCtx = backCanvas.getContext('2d');
  if (!backCtx) throw new Error('Canvas unavailable');
  backCtx.drawImage(backImg, 0, 0);
  const backDataUrl = canvasToJpegDataUrl(backCanvas);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: paper,
    compress: true,
  });

  const perSheet = layout.cardsPerSheet;
  const total = seats.length;
  let firstPage = true;

  for (let offset = 0; offset < total; offset += perSheet) {
    const batch = seats.slice(offset, offset + perSheet);

    // —— Fronts page ——
    if (!firstPage) doc.addPage(paper, 'portrait');
    firstPage = false;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(150);
    doc.text(
      `FRONTS · ${paper.toUpperCase()} · ${layout.cols}×${layout.rows} · CR80 ${CARD_WIDTH_MM}×${CARD_HEIGHT_MM}mm · bleed ${BLEED_MM}mm`,
      layout.pageWidthMm / 2,
      Math.max(4, layout.originY - 5),
      { align: 'center' },
    );

    for (let i = 0; i < batch.length; i++) {
      const col = i % layout.cols;
      const row = Math.floor(i / layout.cols);
      const { x, y } = slotPosition(layout, col, row);
      const seat = batch[i];
      const seatLabel = `${seat.row}${seat.seatNumber}`;
      const frontDataUrl = canvasToJpegDataUrl(drawFrontCard(frontImg, seatLabel));
      placeCardImage(doc, frontDataUrl, x, y);
      onProgress?.(offset + i + 1, total);
    }

    // —— Backs page (duplex mirror) ——
    doc.addPage(paper, 'portrait');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(150);
    doc.text(
      `BACKS · duplex ${duplexEdge}-edge · align with previous page`,
      layout.pageWidthMm / 2,
      Math.max(4, layout.originY - 5),
      { align: 'center' },
    );

    for (let i = 0; i < batch.length; i++) {
      const col = i % layout.cols;
      const row = Math.floor(i / layout.cols);
      const mir = duplexSlot(col, row, layout.cols, layout.rows, duplexEdge);
      const { x, y } = slotPosition(layout, mir.col, mir.row);
      placeCardImage(doc, backDataUrl, x, y, 'king-card-back');
    }

    await new Promise<void>((r) => setTimeout(r, 0));
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  return validation;
}

/** @deprecated Prefer downloadDuplexCardsPdf — kept for callers. */
export async function downloadRowCardsA4Pdf(
  seats: SeatCardInput[],
  filename: string,
  onProgress?: (done: number, total: number) => void,
) {
  return downloadDuplexCardsPdf(seats, filename, {
    paper: 'a4',
    duplexEdge: 'long',
    onProgress,
  });
}

export function cardBulkFilename(
  rows: string[],
  paper: PaperSize = 'a4',
) {
  const label =
    rows.length === 1
      ? `Row-${rows[0]}`
      : rows.length > 4
        ? `All-Rows-${rows[0]}-to-${rows[rows.length - 1]}`
        : `Rows-${rows.join('-')}`;
  return `KING-Cards-${paper.toUpperCase()}-Duplex-${label}-${Date.now()}.pdf`;
}
