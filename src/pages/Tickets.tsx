import { Download, FileImage, Save, Ticket as TicketIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { KingTicket, type TicketViewModel } from "../components/KingTicket";
import { useToast } from "../components/Toast";
import { useApp } from "../context/AppContext";
import { formatAllocationSeats } from "../utils/export";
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
  const { data, updateAllocation } = useApp();
  const { toast } = useToast();
  const ticketRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<SourceMode>("allocation");
  const [allocationId, setAllocationId] = useState(
    () => data.allocations[0]?.id ?? "",
  );
  const [customName, setCustomName] = useState("");
  const [customSeats, setCustomSeats] = useState("");
  const [customCount, setCustomCount] = useState("1");
  const [customBeverages, setCustomBeverages] = useState(false);
  const [customMerchandise, setCustomMerchandise] = useState(false);
  const [screenNumber, setScreenNumber] = useState("");
  const [showTime, setShowTime] = useState("");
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

  const hasShowDetailsChanges = Boolean(
    selectedAllocation &&
      ((selectedAllocation.screenNumber ?? "") !== screenNumber.trim() ||
        (selectedAllocation.showTime ?? "") !== showTime.trim()),
  );

  useEffect(() => {
    if (mode !== "allocation" || !selectedAllocation) return;
    setScreenNumber(selectedAllocation.screenNumber ?? "");
    setShowTime(selectedAllocation.showTime ?? "");
  }, [mode, selectedAllocation?.id]);

  const ticket: TicketViewModel = useMemo(() => {
    if (mode === "allocation" && selectedAllocation) {
      return {
        personName: selectedAllocation.personName,
        seatsLabel: formatAllocationSeats(selectedAllocation),
        seatCount: selectedAllocation.seatIds.length,
        beverages: Boolean(selectedAllocation.beverages),
        merchandise: Boolean(selectedAllocation.merchandise),
        screenNumber: screenNumber.trim() || undefined,
        showTime: showTime.trim() || undefined,
        notes: selectedAllocation.notes,
        ticketCode: shortCode(selectedAllocation.id),
      };
    }
    const count = Number.parseInt(customCount, 10);
    return {
      personName: customName.trim() || "Guest Warrior",
      seatsLabel: customSeats.trim() || "General Admission",
      seatCount: Number.isFinite(count) && count > 0 ? count : 1,
      beverages: customBeverages,
      merchandise: customMerchandise,
      screenNumber: screenNumber.trim() || undefined,
      showTime: showTime.trim() || undefined,
      notes: customNotes.trim() || undefined,
      ticketCode: customCode,
    };
  }, [
    mode,
    selectedAllocation,
    customName,
    customSeats,
    customCount,
    customBeverages,
    customMerchandise,
    screenNumber,
    showTime,
    customNotes,
    customCode,
  ]);

  const saveShowDetails = () => {
    if (!selectedAllocation) {
      toast("Select an allocation first");
      return;
    }
    setSaving(true);
    void updateAllocation(selectedAllocation.id, {
      screenNumber,
      showTime,
    }).then((res) => {
      setSaving(false);
      if (!res.ok) {
        toast(res.error ?? "Could not save");
        return;
      }
      toast(
        selectedAllocation.screenNumber || selectedAllocation.showTime
          ? "Screen & show time updated"
          : "Screen & show time saved",
      );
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
    <div className="tickets-page">
      <section className="card tickets-intro">
        <div className="tickets-intro-copy">
          <p className="stat-label">Special Feature</p>
          <h3 className="section-title" style={{ margin: 0 }}>
            King Theme Ticket Generator
          </h3>
          <p className="page-sub" style={{ marginTop: "0.35rem" }}>
            Build cinematic FDFS passes for SRK Warriors Ahmedabad, then
            download as PNG or PDF.
          </p>
        </div>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy !== null}
            onClick={() => void runDownload("png")}
          >
            <FileImage size={16} aria-hidden />
            {busy === "png" ? "Preparing…" : "Download PNG"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy !== null}
            onClick={() => void runDownload("pdf")}
          >
            <Download size={16} aria-hidden />
            {busy === "pdf" ? "Preparing…" : "Download PDF"}
          </button>
        </div>
      </section>

      <div className="tickets-layout">
        <section className="card tickets-form">
          <div className="toolbar" style={{ marginBottom: "1rem" }}>
            <button
              type="button"
              className={`btn btn-sm${mode === "allocation" ? " btn-primary" : " btn-ghost"}`}
              onClick={() => setMode("allocation")}
            >
              <TicketIcon size={14} aria-hidden /> From Allocation
            </button>
            <button
              type="button"
              className={`btn btn-sm${mode === "custom" ? " btn-primary" : " btn-ghost"}`}
              onClick={() => setMode("custom")}
            >
              Custom Ticket
            </button>
          </div>

          {mode === "allocation" ? (
            <div className="grid" style={{ gap: "0.85rem" }}>
              <div className="field">
                <label htmlFor="ticket-allocation">Allocation</label>
                {data.allocations.length ? (
                  <select
                    id="ticket-allocation"
                    value={allocationId}
                    onChange={(e) => setAllocationId(e.target.value)}
                  >
                    {data.allocations.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.personName} · {a.seatIds.length} seat
                        {a.seatIds.length === 1 ? "" : "s"}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="page-sub" role="status">
                    No allocations yet. Allocate seats first, or switch to Custom
                    Ticket.
                  </p>
                )}
              </div>
              <div className="grid grid-2" style={{ gap: "0.85rem" }}>
                <div className="field">
                  <label htmlFor="ticket-screen">Screen Number</label>
                  <input
                    id="ticket-screen"
                    value={screenNumber}
                    onChange={(e) => setScreenNumber(e.target.value)}
                    placeholder="e.g. Audi 3"
                  />
                </div>
                <div className="field">
                  <label htmlFor="ticket-showtime">Show Time</label>
                  <input
                    id="ticket-showtime"
                    value={showTime}
                    onChange={(e) => setShowTime(e.target.value)}
                    placeholder="e.g. 10:00 AM"
                  />
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!selectedAllocation || saving || !hasShowDetailsChanges}
                onClick={saveShowDetails}
              >
                <Save size={16} aria-hidden />
                {saving
                  ? "Saving…"
                  : selectedAllocation?.screenNumber || selectedAllocation?.showTime
                    ? "Update Screen & Show Time"
                    : "Save Screen & Show Time"}
              </button>
            </div>
          ) : (
            <div className="grid" style={{ gap: "0.85rem" }}>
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
                <label htmlFor="ticket-count">Seat count</label>
                <input
                  id="ticket-count"
                  type="number"
                  min={1}
                  value={customCount}
                  onChange={(e) => setCustomCount(e.target.value)}
                />
              </div>
              <div className="grid grid-2" style={{ gap: "0.85rem" }}>
                <div className="field">
                  <label htmlFor="ticket-screen-custom">Screen Number</label>
                  <input
                    id="ticket-screen-custom"
                    value={screenNumber}
                    onChange={(e) => setScreenNumber(e.target.value)}
                    placeholder="e.g. Audi 3"
                  />
                </div>
                <div className="field">
                  <label htmlFor="ticket-showtime-custom">Show Time</label>
                  <input
                    id="ticket-showtime-custom"
                    value={showTime}
                    onChange={(e) => setShowTime(e.target.value)}
                    placeholder="e.g. 10:00 AM"
                  />
                </div>
              </div>
              <fieldset className="check-group">
                <legend>Add-ons</legend>
                <label className="check-row" htmlFor="ticket-beverages">
                  <input
                    id="ticket-beverages"
                    type="checkbox"
                    checked={customBeverages}
                    onChange={(e) => setCustomBeverages(e.target.checked)}
                  />
                  <span>🥤 Beverages</span>
                </label>
                <label className="check-row" htmlFor="ticket-merchandise">
                  <input
                    id="ticket-merchandise"
                    type="checkbox"
                    checked={customMerchandise}
                    onChange={(e) => setCustomMerchandise(e.target.checked)}
                  />
                  <span>🧢 Merchandise</span>
                </label>
              </fieldset>
              <div className="field">
                <label htmlFor="ticket-notes">Notes</label>
                <textarea
                  id="ticket-notes"
                  rows={3}
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="Optional note on the ticket"
                />
              </div>
            </div>
          )}
        </section>

        <KingTicket ticket={ticket} ticketRef={ticketRef} />
      </div>
    </div>
  );
}
