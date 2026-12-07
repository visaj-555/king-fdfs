import type { RefObject } from 'react';
import crownAsset from '../assets/crown.webp';
import kingPoster from '../assets/king-title.webp';
import dateAsset from '../assets/Distressed Red Date on Black.png';
import merchandiseAsset from '../assets/merchandise.png';
import pvrLogo from '../assets/pvr-inox-logo.png';
import srkLogo from '../assets/srk-warriors-logo.png';
import type { CelebrationPackage } from '../types';
import { packageOption } from '../utils/packages';

export interface TicketViewModel {
  personName: string;
  seatsLabel: string;
  seatCount: number;
  celebrationPackage?: CelebrationPackage;
  screenNumber?: string;
  showTime?: string;
  notes?: string;
  ticketCode: string;
}

interface Props {
  ticket: TicketViewModel;
  ticketRef: RefObject<HTMLDivElement | null>;
}

export function KingTicket({ ticket, ticketRef }: Props) {
  const selectedPackage = packageOption(ticket.celebrationPackage ?? '');
  const includesMerchandise = ticket.celebrationPackage === '600';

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
                width={64}
                height={64}
                decoding="async"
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
              width={160}
              height={160}
              decoding="async"
              aria-hidden
            />
            <img
              src={pvrLogo}
              alt="PVR INOX"
              className="king-ticket-pvr"
              width={140}
              height={40}
              decoding="async"
            />
          </header>

          <div className="king-ticket-hero">
            <img
              src={kingPoster}
              alt="KING"
              className="king-ticket-title-art"
              width={520}
              height={160}
              decoding="async"
            />
            <img
              src={dateAsset}
              alt="24.12.26"
              className="king-ticket-date-art"
              width={360}
              height={80}
              loading="lazy"
              decoding="async"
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
                <span className="king-ticket-label">🖥️ Screen</span>
                <strong className="king-ticket-value">
                  {ticket.screenNumber?.trim() || '—'}
                </strong>
              </div>
              <div className="king-ticket-field">
                <span className="king-ticket-label">🎬 Show Time</span>
                <strong className="king-ticket-value">
                  {ticket.showTime?.trim() || '—'}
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

            {selectedPackage ? (
              <div className="king-ticket-addons" aria-label="Celebration package">
                <span className="king-ticket-addon on">
                  {selectedPackage.shortLabel} Package
                </span>
                {selectedPackage.ticketLines.map((line) => (
                  <span key={line} className="king-ticket-addon on">
                    {line} ✓
                  </span>
                ))}
              </div>
            ) : null}

            {includesMerchandise ? (
              <div className="king-ticket-merch" aria-label="Included merchandise">
                <div className="king-ticket-merch-copy">
                  <span className="king-ticket-label">Included Merchandise</span>
                  <strong className="king-ticket-value">KING T-Shirt</strong>
                  <p className="king-ticket-merch-note">
                    Front + back design · Team SRK Warriors
                  </p>
                </div>
                <img
                  src={merchandiseAsset}
                  alt="KING merchandise t-shirt front and back"
                  className="king-ticket-merch-img"
                  width={640}
                  height={360}
                  decoding="async"
                />
              </div>
            ) : null}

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
