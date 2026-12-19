import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const EXPORT_WIDTH_PX = 750;
const EXPORT_HEIGHT_PX = 1000;
const PDF_TICKET_WIDTH_MM = 75;
const PDF_TICKET_HEIGHT_MM = 100;

async function captureTicket(element: HTMLElement) {
  return html2canvas(element, {
    backgroundColor: '#050506',
    width: EXPORT_WIDTH_PX,
    height: EXPORT_HEIGHT_PX,
    windowWidth: EXPORT_WIDTH_PX,
    windowHeight: EXPORT_HEIGHT_PX,
    scale: 1,
    useCORS: true,
    allowTaint: true,
    logging: false,
    onclone: (clonedDoc) => {
      const scaler = clonedDoc.querySelector<HTMLElement>('.king-ticket-scaler');
      if (scaler) {
        scaler.style.width = `${EXPORT_WIDTH_PX}px`;
        scaler.style.height = `${EXPORT_HEIGHT_PX}px`;
        scaler.style.transform = 'none';
        scaler.style.zoom = '1';
      }
      const ticket = clonedDoc.querySelector<HTMLElement>('.king-ticket');
      if (ticket) {
        ticket.style.width = `${EXPORT_WIDTH_PX}px`;
        ticket.style.height = `${EXPORT_HEIGHT_PX}px`;
        ticket.style.margin = '0';
        ticket.style.transform = 'none';
      }
    },
  });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function downloadTicketPng(element: HTMLElement, filename: string) {
  const canvas = await captureTicket(element);
  await new Promise<void>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not create PNG'));
        return;
      }
      downloadBlob(blob, filename.endsWith('.png') ? filename : `${filename}.png`);
      resolve();
    }, 'image/png');
  });
}

export async function downloadTicketPdf(element: HTMLElement, filename: string) {
  const canvas = await captureTicket(element);
  const imgData = canvas.toDataURL('image/png');
  const widthMm = PDF_TICKET_WIDTH_MM;
  const heightMm = PDF_TICKET_HEIGHT_MM;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [widthMm, heightMm],
  });
  doc.addImage(imgData, 'PNG', 0, 0, widthMm, heightMm);
  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export function ticketFilename(personName: string, extension: 'png' | 'pdf') {
  const safe = personName
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `KING-Ticket-${safe || 'Guest'}-${Date.now()}.${extension}`;
}
