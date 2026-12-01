import type { RefObject } from 'react';
import crownAsset from '../assets/Blood-Red Paint Splash Crown.png';
import kingPoster from '../assets/Blood-Dripped KING Poster.png';
import dateAsset from '../assets/Distressed Red Date on Black.png';
import pvrLogo from '../assets/pvr-inox-logo.png';
import srkLogo from '../assets/srk-warriors-logo.png';

export interface TicketViewModel {
  personName: string;
  contact?: string;
  seatsLabel: string;
  seatCount: number;
  paymentStatus?: string;
  notes?: string;
  ticketCode: string;
}

interface Props {
  ticket: TicketViewModel;
  ticketRef: RefObject<HTMLDivElement | null>;
}

export function KingTicket({ ticket, ticketRef }: Props) {
  return (
    <div className="king-ticket-stage">
      <div
        ref={ticketRef}
        className="king-ticket"
        role="img"
        aria-label={`KING FDFS ticket for ${ticket.personName}`}
      >
        <div className="king-ticket-glow" aria-hidden />
        <div className="king-ticket-frame">
          <header className="king-ticket-top">
            <div className="king-ticket-brand">
              <img
                src={srkLogo}
                alt="SRK Warriors Ahmedabad"
                className="king-ticket-srk"
              />
              <div>
                <p className="king-ticket-club">SRK Warriors</p>
                <p className="king-ticket-city">Ahmedabad</p>
              </div>
            </div>
            <img
              src={crownAsset}
              alt=""
              className="king-ticket-crown"
              aria-hidden
            />
            <img
              src={pvrLogo}
              alt="PVR INOX"
              className="king-ticket-pvr"
            />
          </header>

          <div className="king-ticket-hero">
            <img
              src={kingPoster}
              alt="KING"
              className="king-ticket-title-art"
            />
            <img
              src={dateAsset}
              alt="24.12.26"
              className="king-ticket-date-art"
            />
            <p className="king-ticket-tagline">First Day First Show</p>
          </div>

          <div className="king-ticket-body">
            <div className="king-ticket-field">
              <span className="king-ticket-label">Guest</span>
              <strong className="king-ticket-value king-ticket-name">
                {ticket.personName || 'Guest Warrior'}
              </strong>
            </div>

            <div className="king-ticket-grid">
              <div className="king-ticket-field">
                <span className="king-ticket-label">Seats</span>
                <strong className="king-ticket-value">
                  {ticket.seatsLabel || '—'}
                </strong>
              </div>
              <div className="king-ticket-field">
                <span className="king-ticket-label">Count</span>
                <strong className="king-ticket-value">
                  {ticket.seatCount || 0}
                </strong>
              </div>
              <div className="king-ticket-field">
                <span className="king-ticket-label">Payment</span>
                <strong className="king-ticket-value">
                  {ticket.paymentStatus ?? '—'}
                </strong>
              </div>
              <div className="king-ticket-field">
                <span className="king-ticket-label">Contact</span>
                <strong className="king-ticket-value">
                  {ticket.contact?.trim() || '—'}
                </strong>
              </div>
            </div>

            <div className="king-ticket-venue">
              <span className="king-ticket-label">Venue</span>
              <strong className="king-ticket-value">
                INOX Himalaya Mall · Ahmedabad
              </strong>
              <p className="king-ticket-show">
                KING · FDFS · 24 December 2026
              </p>
            </div>

            {ticket.notes?.trim() ? (
              <p className="king-ticket-notes">{ticket.notes.trim()}</p>
            ) : null}
          </div>

          <footer className="king-ticket-footer">
            <div className="king-ticket-perforation" aria-hidden />
            <div className="king-ticket-meta">
              <span>Ticket {ticket.ticketCode}</span>
              <span>SRK Warriors Ahmedabad</span>
              <span>Admit One Party</span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
