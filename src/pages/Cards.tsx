import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { KingCard, type CardViewModel } from '../components/KingCard';
import { useToast } from '../components/Toast';
import { ROW_ORDER, SEATING_LAYOUT } from '../data/seatingConfig';
import {
  cardBulkFilename,
  computeImpositionLayout,
  downloadDuplexCardsPdf,
  type DuplexEdge,
  type PaperSize,
  validateImposition,
} from '../utils/cardExport';

export function Cards() {
  const { toast } = useToast();
  const [row, setRow] = useState('H');
  const [paper, setPaper] = useState<PaperSize>('a4');
  const [duplexEdge, setDuplexEdge] = useState<DuplexEdge>('long');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');

  const seats = useMemo(
    () => SEATING_LAYOUT.filter((s) => s.row === row),
    [row],
  );

  const layout = useMemo(() => computeImpositionLayout(paper), [paper]);
  const validation = useMemo(
    () => validateImposition(seats.length, paper),
    [seats.length, paper],
  );

  const previewCard: CardViewModel = useMemo(() => {
    const seat = seats[0] ?? { row, number: '01', id: `${row}01` };
    return {
      row: seat.row,
      seatNumber: seat.number,
      seatId: seat.id,
    };
  }, [row, seats]);

  const downloadRow = async () => {
    if (!seats.length) {
      toast('No seats in this row');
      return;
    }
    if (!validation.ok) {
      toast(validation.errors[0] ?? 'Invalid layout');
      return;
    }
    setBusy(true);
    setProgress(`0 / ${seats.length}`);
    try {
      const result = await downloadDuplexCardsPdf(
        seats.map((s) => ({ row: s.row, seatNumber: s.number })),
        cardBulkFilename([row], paper),
        {
          paper,
          duplexEdge,
          onProgress: (done, total) => setProgress(`${done} / ${total}`),
        },
      );
      toast(
        `PDF ready · ${result.totalCards} cards · ${result.sheetCount} sheets · ${result.pageCount} pages (${layout.cardsPerSheet}/sheet)`,
      );
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not download PDF');
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  return (
    <div className="cards-page cards-page-simple">
      <section className="card cards-simple-controls">
        <div className="field">
          <label htmlFor="card-row">Row</label>
          <select
            id="card-row"
            value={row}
            onChange={(e) => setRow(e.target.value)}
            disabled={busy}
          >
            {ROW_ORDER.map((r) => {
              const count = SEATING_LAYOUT.filter((s) => s.row === r).length;
              return (
                <option key={r} value={r}>
                  Row {r} · {count} seats
                </option>
              );
            })}
          </select>
        </div>
        <div className="field">
          <label htmlFor="card-paper">Paper</label>
          <select
            id="card-paper"
            value={paper}
            onChange={(e) => setPaper(e.target.value as PaperSize)}
            disabled={busy}
          >
            <option value="a4">A4 · {computeImpositionLayout('a4').cardsPerSheet}/sheet</option>
            <option value="a3">A3 · {computeImpositionLayout('a3').cardsPerSheet}/sheet</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="card-duplex">Duplex flip</label>
          <select
            id="card-duplex"
            value={duplexEdge}
            onChange={(e) => setDuplexEdge(e.target.value as DuplexEdge)}
            disabled={busy}
          >
            <option value="long">Long edge</option>
            <option value="short">Short edge</option>
          </select>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !seats.length || !validation.ok}
          onClick={() => void downloadRow()}
        >
          <Download size={16} aria-hidden />
          {busy
            ? progress || 'Preparing…'
            : `Download PDF · ${validation.pageCount} pages`}
        </button>
      </section>

      <p className="page-sub cards-simple-hint">
        CR80 {layout.cardWidthMm}×{layout.cardHeightMm} mm · {layout.bleedMm} mm
        bleed · {layout.cols}×{layout.rows} = {layout.cardsPerSheet}/sheet ·{' '}
        {validation.sheetCount} sheet
        {validation.sheetCount === 1 ? '' : 's'} · fronts then backs (duplex{' '}
        {duplexEdge}-edge)
      </p>

      <section className="card cards-simple-preview">
        <div className="king-card-duo">
          <div>
            <p className="stat-label">Front · {previewCard.seatId}</p>
            <div className="king-card-stage">
              <KingCard card={previewCard} side="front" />
            </div>
          </div>
          <div>
            <p className="stat-label">Back</p>
            <div className="king-card-stage">
              <KingCard card={previewCard} side="back" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
