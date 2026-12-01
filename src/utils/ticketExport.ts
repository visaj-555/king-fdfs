import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

async function captureTicket(element: HTMLElement) {
  return html2canvas(element, {
    backgroundColor: '#050506',
    scale: 2,
    useCORS: true,
    allowTaint: true,
    logging: false,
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
  const pxToMm = 0.264583;
  const widthMm = canvas.width * pxToMm;
  const heightMm = canvas.height * pxToMm;
  const orientation = widthMm >= heightMm ? 'landscape' : 'portrait';
  const doc = new jsPDF({
    orientation,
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
