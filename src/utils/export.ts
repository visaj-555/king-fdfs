import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { SEAT_MAP } from '../data/seatingConfig';
import type { Allocation, AppData, Task } from '../types';
import kingLogo from '../assets/king-title.webp';
import srkLogo from '../assets/srk-warriors-logo.png';

interface PdfImage {
  dataUrl: string;
  ratio: number;
}

type PdfImageMode = 'king' | 'srk';

function loadPdfImage(src: string, mode?: PdfImageMode): Promise<PdfImage | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(null);
      ctx.drawImage(img, 0, 0);

      if (mode === 'king') {
        // king-title.webp already has a transparent background — just crop
        // its padding (by alpha) so the letters print at full size on white.
        const { width, height } = canvas;
        const { data } = ctx.getImageData(0, 0, width, height);
        let minX = width;
        let minY = height;
        let maxX = -1;
        let maxY = -1;
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            if (data[(y * width + x) * 4 + 3] > 10) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX < 0) return resolve(null);
        const pad = 4;
        const cropX = Math.max(0, minX - pad);
        const cropY = Math.max(0, minY - pad);
        const cropW = Math.min(width - cropX, maxX - minX + 1 + pad * 2);
        const cropH = Math.min(height - cropY, maxY - minY + 1 + pad * 2);
        const cropped = document.createElement('canvas');
        cropped.width = cropW;
        cropped.height = cropH;
        const croppedCtx = cropped.getContext('2d');
        if (!croppedCtx) return resolve(null);
        croppedCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
        return resolve({ dataUrl: cropped.toDataURL('image/png'), ratio: cropW / cropH });
      }

      if (mode === 'srk') {
        // Circular logo on black corners: keep only the disc for the white header.
        const { width, height } = canvas;
        const imageData = ctx.getImageData(0, 0, width, height);
        const { data } = imageData;
        const cx = (width - 1) / 2;
        const cy = (height - 1) / 2;
        const radius = Math.min(width, height) / 2;
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const dist = Math.hypot(x - cx, y - cy);
            const idx = (y * width + x) * 4;
            if (dist > radius) data[idx + 3] = 0;
            else if (dist > radius - 2) {
              data[idx + 3] = Math.round((data[idx + 3] * (radius - dist)) / 2);
            }
          }
        }
        ctx.putImageData(imageData, 0, 0);
      }

      resolve({
        dataUrl: canvas.toDataURL('image/png'),
        ratio: canvas.width / canvas.height,
      });
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function brandHeader(doc: jsPDF, subtitle: string) {
  const [king, srk] = await Promise.all([
    loadPdfImage(kingLogo, 'king'),
    loadPdfImage(srkLogo, 'srk'),
  ]);
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, 30, 'F');
  doc.setDrawColor(229, 9, 20);
  doc.setLineWidth(0.6);
  doc.line(0, 30, pageWidth, 30);

  if (king) {
    const h = 11;
    doc.addImage(king.dataUrl, 'PNG', 14, 4, h * king.ratio, h);
  } else {
    doc.setTextColor(229, 9, 20);
    doc.setFontSize(16);
    doc.text('KING', 14, 12);
  }

  const srkSize = 10;
  const srkX = pageWidth - 14 - srkSize;
  if (srk) {
    doc.addImage(srk.dataUrl, 'PNG', srkX, 4, srkSize, srkSize / srk.ratio);
  }
  doc.setFontSize(9);
  doc.setTextColor(17, 17, 17);
  doc.text('SRK WARRIORS AHMEDABAD', srk ? srkX - 2 : pageWidth - 14, 10.5, { align: 'right' });

  doc.setFontSize(9);
  doc.setTextColor(229, 9, 20);
  doc.text('FIRST DAY FIRST SHOW · INOX HIMALAYA MALL | AHMEDABAD', 14, 21);
  doc.setTextColor(90, 90, 90);
  doc.setFontSize(8);
  doc.text(subtitle, 14, 27);
  doc.setTextColor(0, 0, 0);
}

function seatLabel(id: string) {
  const s = SEAT_MAP[id];
  return s ? `${s.row}${s.number}` : id;
}

function groupSeatsByRow(seatIds: string[]) {
  const map = new Map<string, string[]>();
  for (const id of seatIds) {
    const s = SEAT_MAP[id];
    if (!s) continue;
    const list = map.get(s.row) ?? [];
    list.push(s.number);
    map.set(s.row, list);
  }
  return [...map.entries()]
    .map(([row, nums]) => `${row}: ${nums.sort().join(', ')}`)
    .join(' | ');
}

export async function exportSeatsPdf(data: AppData, stats: {
  total: number;
  available: number;
  allocated: number;
  sold: number;
  occupancy: number;
}) {
  const doc = new jsPDF();
  await brandHeader(doc, `Seat Allocations · Exported ${new Date().toLocaleString()}`);
  doc.setFontSize(10);
  doc.text(
    `Capacity: ${stats.total}  |  Available: ${stats.available}  |  Allocated: ${stats.allocated}  |  Sold: ${stats.sold}  |  Occupancy: ${stats.occupancy}%`,
    14,
    38
  );
  autoTable(doc, {
    startY: 44,
    head: [['Person', 'Contact', 'Seats', 'Total']],
    body: data.allocations.map((a) => [
      a.personName,
      a.contact ?? '',
      groupSeatsByRow(a.seatIds),
      String(a.seatIds.length),
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [229, 9, 20], textColor: [255, 255, 255] },
  });
  doc.save(`KING-Seats-${Date.now()}.pdf`);
}

export function exportSeatsExcel(data: AppData, stats: {
  total: number;
  available: number;
  allocated: number;
  sold: number;
  occupancy: number;
}) {
  const wb = XLSX.utils.book_new();
  const allocRows = data.allocations.map((a) => ({
    Person: a.personName,
    Contact: a.contact ?? '',
    Seats: groupSeatsByRow(a.seatIds),
    'Seat IDs': a.seatIds.map(seatLabel).join(', '),
    'Total Seats': a.seatIds.length,
  }));
  const summaryRows = [
    { Metric: 'Total Capacity', Value: stats.total },
    { Metric: 'Available', Value: stats.available },
    { Metric: 'Allocated', Value: stats.allocated },
    { Metric: 'Sold', Value: stats.sold },
    { Metric: 'Occupancy %', Value: stats.occupancy },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(allocRows), 'Seat Allocations');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Seat Summary');
  XLSX.writeFile(wb, `KING-Seats-${Date.now()}.xlsx`);
}

export async function exportChecklistPdf(tasks: Task[]) {
  const doc = new jsPDF();
  await brandHeader(doc, `Event Checklist · Exported ${new Date().toLocaleString()}`);
  autoTable(doc, {
    startY: 36,
    head: [['#', 'Task', 'Assigned', 'Priority', 'Status', 'Due', 'Notes']],
    body: tasks.map((t, i) => [
      String(i + 1),
      t.name,
      t.assignedTo ?? '',
      t.priority,
      t.status,
      t.dueDate ?? '',
      t.notes ?? t.description ?? '',
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [229, 9, 20], textColor: [255, 255, 255] },
  });
  doc.save(`KING-Checklist-${Date.now()}.pdf`);
}

export function exportChecklistExcel(tasks: Task[]) {
  const wb = XLSX.utils.book_new();
  const rows = tasks.map((t, i) => ({
    No: i + 1,
    'Task Name': t.name,
    Description: t.description ?? '',
    'Assigned To': t.assignedTo ?? '',
    Priority: t.priority,
    Status: t.status,
    'Due Date': t.dueDate ?? '',
    Notes: t.notes ?? '',
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 28 },
    { wch: 30 },
    { wch: 16 },
    { wch: 10 },
    { wch: 12 },
    { wch: 12 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Complete Checklist');
  XLSX.writeFile(wb, `KING-Checklist-${Date.now()}.xlsx`);
}

export async function exportDashboardPdf(
  seatStats: { total: number; available: number; allocated: number; sold: number; occupancy: number },
  taskStats: { total: number; todo: number; inProgress: number; done: number; completion: number }
) {
  const doc = new jsPDF();
  await brandHeader(doc, `Dashboard Overview · Exported ${new Date().toLocaleString()}`);
  autoTable(doc, {
    startY: 36,
    head: [['Metric', 'Value']],
    body: [
      ['Total Capacity', String(seatStats.total)],
      ['Available Seats', String(seatStats.available)],
      ['Allocated Seats', String(seatStats.allocated)],
      ['Sold Seats', String(seatStats.sold)],
      ['Occupancy %', `${seatStats.occupancy}%`],
      ['Total Tasks', String(taskStats.total)],
      ['Todo', String(taskStats.todo)],
      ['In Progress', String(taskStats.inProgress)],
      ['Done', String(taskStats.done)],
      ['Checklist Completion %', `${taskStats.completion}%`],
    ],
    styles: { fontSize: 10 },
    headStyles: { fillColor: [229, 9, 20], textColor: [255, 255, 255] },
  });
  doc.save(`KING-Dashboard-${Date.now()}.pdf`);
}

export function formatAllocationSeats(a: Allocation) {
  return groupSeatsByRow(a.seatIds);
}
