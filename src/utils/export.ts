import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { SEAT_MAP } from '../data/seatingConfig';
import type { Allocation, AppData, Task } from '../types';
import { packageLabel, packageOption } from './packages';

function brandHeader(doc: jsPDF, subtitle: string) {
  doc.setFillColor(5, 5, 6);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 28, 'F');
  doc.setTextColor(229, 9, 20);
  doc.setFontSize(16);
  doc.text('KING', 14, 12);
  doc.setFontSize(9);
  doc.setTextColor(255, 107, 115);
  doc.text('FIRST DAY FIRST SHOW · INOX HIMALAYA MALL | AHMEDABAD', 14, 20);
  doc.setTextColor(200, 200, 200);
  doc.setFontSize(8);
  doc.text(subtitle, 14, 26);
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

export function exportSeatsPdf(data: AppData, stats: {
  total: number;
  available: number;
  allocated: number;
  sold: number;
  occupancy: number;
}) {
  const doc = new jsPDF();
  brandHeader(doc, `Seat Allocations · Exported ${new Date().toLocaleString()}`);
  doc.setFontSize(10);
  doc.text(
    `Capacity: ${stats.total}  |  Available: ${stats.available}  |  Allocated: ${stats.allocated}  |  Sold: ${stats.sold}  |  Occupancy: ${stats.occupancy}%`,
    14,
    36
  );
  autoTable(doc, {
    startY: 42,
    head: [['Person/Group', 'Contact', 'Seats', 'Total', 'Payment', 'Screen', 'Show', 'Package', 'Date', 'Notes']],
    body: data.allocations.map((a) => [
      a.personName,
      a.contact ?? '',
      groupSeatsByRow(a.seatIds),
      String(a.seatIds.length),
      a.paymentStatus,
      a.screenNumber ?? '',
      a.showTime ?? '',
      packageOption(a.celebrationPackage ?? '')?.label ?? 'None',
      a.allocationDate,
      a.notes ?? '',
    ]),
    styles: { fontSize: 8 },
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
    'Person/Group': a.personName,
    Contact: a.contact ?? '',
    Seats: groupSeatsByRow(a.seatIds),
    'Seat IDs': a.seatIds.map(seatLabel).join(', '),
    'Total Seats': a.seatIds.length,
    'Payment Status': a.paymentStatus,
    'Screen Number': a.screenNumber ?? '',
    'Show Time': a.showTime ?? '',
    Package: packageOption(a.celebrationPackage ?? '')?.label ?? 'None',
    'Package Code': packageLabel(a.celebrationPackage ?? ''),
    'Allocation Date': a.allocationDate,
    Notes: a.notes ?? '',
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

export function exportChecklistPdf(tasks: Task[]) {
  const doc = new jsPDF();
  brandHeader(doc, `Event Checklist · Exported ${new Date().toLocaleString()}`);
  autoTable(doc, {
    startY: 34,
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

export function exportDashboardPdf(
  seatStats: { total: number; available: number; allocated: number; sold: number; occupancy: number },
  taskStats: { total: number; todo: number; inProgress: number; done: number; completion: number }
) {
  const doc = new jsPDF();
  brandHeader(doc, `Dashboard Overview · Exported ${new Date().toLocaleString()}`);
  autoTable(doc, {
    startY: 34,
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
