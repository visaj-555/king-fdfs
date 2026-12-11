import { Download, FileImage, Save, Ticket as TicketIcon, Wand2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { KingTicket, type TicketViewModel } from "../components/KingTicket";
import { useToast } from "../components/Toast";
import { useApp } from "../context/AppContext";
import { formatAllocationSeats } from "../utils/export";
import type { CelebrationPackage } from "../types";
import { PACKAGE_OPTIONS } from "../utils/packages";
import {
  downloadTicketPdf,
  downloadTicketPng,
  ticketFilename,
} from "../utils/ticketExport";

type SourceMode = "allocation" | "custom";

function shortCode(id: string) {
  return (
    id
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(-8)
      .toUpperCase() || "KING24"
  );
}

export function Tickets() {
  const { data, showDetails, updateShowDetails } = useApp();
  const { toast } = useToast();
  const ticketRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<SourceMode>("allocation");
  const [allocationId, setAllocationId] = useState(
    () => data.allocations[0]?.id ?? "",
  );
  const [customName, setCustomName] = useState("");
  const [customSeats, setCustomSeats] = useState("");
  const [customCount, setCustomCount] = useState("1");
  const [customPackage, setCustomPackage] = useState<CelebrationPackage>("");
  const [screenNumber, setScreenNumber] = useState(showDetails.screenNumber);
  const [showTime, setShowTime] = useState(showDetails.showTime);
  const [customNotes, setCustomNotes] = useState("");
  const [customCode] = useState(() =>
    shortCode(`CUSTOM${Math.random().toString(36)}`),
  );
  const [busy, setBusy] = useState<"png" | "pdf" | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedAllocation = useMemo(
    () => data.allocations.find((a) => a.id === allocationId) ?? null,
    [allocationId, data.allocations],
  );

  useEffect(() => {
    setScreenNumber(showDetails.screenNumber);
    setShowTime(showDetails.showTime);
  }, [showDetails.screenNumber, showDetails.showTime]);

  const hasShowDetailsChanges =
    screenNumber.trim() !== (showDetails.screenNumber ?? "").trim() ||
    showTime.trim() !== (showDetails.showTime ?? "").trim();

  const ticket: TicketViewModel = useMemo(() => {
    const shared = {
      screenNumber: screenNumber.trim() || undefined,
      showTime: showTime.trim() || undefined,
    };
    if (mode === "allocation" && selectedAllocation) {
      return {
        personName: selectedAllocation.personName,
        seatsLabel: formatAllocationSeats(selectedAllocation),
        seatCount: selectedAllocation.seatIds.length,
        celebrationPackage: selectedAllocation.celebrationPackage ?? "",
        notes: selectedAllocation.notes,
        ticketCode: shortCode(selectedAllocation.id),
        ...shared,
      };
    }
    const count = Number.parseInt(customCount, 10);
    return {
      personName: customName.trim() || "Guest Warrior",
      seatsLabel: customSeats.trim() || "General Admission",
      seatCount: Number.isFinite(count) && count > 0 ? count : 1,
      celebrationPackage: customPackage,
      notes: customNotes.trim() || undefined,
      ticketCode: customCode,
      ...shared,
    };
  }, [
    mode,
    selectedAllocation,
    customName,
    customSeats,
    customCount,
    customPackage,
    screenNumber,
    showTime,
    customNotes,
    customCode,
  ]);

  const saveShowDetails = () => {
    setSaving(true);
    void updateShowDetails({ screenNumber, showTime }).then((res) => {
      setSaving(false);
      if (!res.ok) {
        toast(res.error ?? "Could not save");
        return;
      }
      toast("Screen & show time saved for all tickets");
    });
  };

  const runDownload = async (format: "png" | "pdf") => {
    if (!ticketRef.current) {
      toast("Ticket preview not ready");
      return;
    }
    if (mode === "allocation" && !selectedAllocation) {
      toast("Select an allocation first");
      return;
    }
    setBusy(format);
    try {
      const name = ticketFilename(ticket.personName, format);
      if (format === "png") {
        await downloadTicketPng(ticketRef.current, name);
      } else {
        await downloadTicketPdf(ticketRef.current, name);
      }
      toast(`${format.toUpperCase()} downloaded`);
    } catch {
      toast(`Could not export ${format.toUpperCase()}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="tickets-page tickets-page-simple">
      <section className="card tickets-simple-controls">
        <div className="tickets-mode-switch" role="tablist" aria-label="Ticket source">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "allocation"}
            className={`tickets-mode-btn${mode === "allocation" ? " active" : ""}`}
            onClick={() => setMode("allocation")}
          >
            <TicketIcon size={14} aria-hidden /> Allocation
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "custom"}
            className={`tickets-mode-btn${mode === "custom" ? " active" : ""}`}
            onClick={() => setMode("custom")}
          >
            <Wand2 size={14} aria-hidden /> Custom
          </button>
        </div>

        {mode === "allocation" ? (
          <div className="field">
            <label htmlFor="ticket-allocation">Guest</label>
            {data.allocations.length ? (
              <select
                id="ticket-allocation"
                value={allocationId}
                onChange={(e) => setAllocationId(e.target.value)}
                disabled={busy !== null}
              >
                {data.allocations.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.personName} · {a.seatIds.length} seat
                    {a.seatIds.length === 1 ? "" : "s"}
                  </option>
                ))}
              </select>
            ) : (
              <p className="page-sub" role="status" style={{ margin: 0 }}>
                No allocations yet — switch to Custom.
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="field">
              <label htmlFor="ticket-name">Guest name</label>
              <input
                id="ticket-name"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Warrior name"
                autoComplete="name"
              />
            </div>
            <div className="field">
              <label htmlFor="ticket-seats">Seats</label>
              <input
                id="ticket-seats"
                value={customSeats}
                onChange={(e) => setCustomSeats(e.target.value)}
                placeholder="H: 08, 09"
              />
            </div>
            <div className="field">
              <label htmlFor="ticket-count">Count</label>
              <input
                id="ticket-count"
                type="number"
                min={1}
                value={customCount}
                onChange={(e) => setCustomCount(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="ticket-package">Package</label>
              <select
                id="ticket-package"
                value={customPackage}
                onChange={(e) =>
                  setCustomPackage(e.target.value as CelebrationPackage)
                }
              >
                <option value="">None</option>
                {PACKAGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.shortLabel}
                  </option>
                ))}
              </select>
            </div>
            <div className="field tickets-simple-notes">
              <label htmlFor="ticket-notes">Notes</label>
              <input
                id="ticket-notes"
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Optional"
              />
            </div>
          </>
        )}

        <div className="field">
          <label htmlFor="ticket-screen">Screen</label>
          <input
            id="ticket-screen"
            value={screenNumber}
            onChange={(e) => setScreenNumber(e.target.value)}
            placeholder="Audi 3"
          />
        </div>
        <div className="field">
          <label htmlFor="ticket-showtime">Show time</label>
          <input
            id="ticket-showtime"
            value={showTime}
            onChange={(e) => setShowTime(e.target.value)}
            placeholder="10:00 AM"
          />
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          disabled={saving || !hasShowDetailsChanges}
          onClick={saveShowDetails}
        >
          <Save size={16} aria-hidden />
          {saving ? "Saving…" : "Save show"}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy !== null}
          onClick={() => void runDownload("png")}
        >
          <FileImage size={16} aria-hidden />
          {busy === "png" ? "Preparing…" : "PNG"}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={busy !== null}
          onClick={() => void runDownload("pdf")}
        >
          <Download size={16} aria-hidden />
          {busy === "pdf" ? "Preparing…" : "PDF"}
        </button>
      </section>

      <p className="page-sub cards-simple-hint">
        Live preview · download PNG or PDF for print / share.
      </p>

      <section className="card cards-simple-preview tickets-simple-preview">
        <p className="stat-label">
          Preview · {ticket.personName} · {ticket.ticketCode}
        </p>
        <KingTicket ticket={ticket} ticketRef={ticketRef} />
      </section>
    </div>
  );
}
