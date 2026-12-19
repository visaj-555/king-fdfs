import {
  Armchair,
  Clapperboard,
  MapPin,
  Monitor,
  Users,
} from 'lucide-react';
import type { RefObject } from 'react';
import crownAsset from '../assets/crown.webp';
import dateAsset from '../assets/Distressed Red Date on Black.png';
import kingMoviePoster from '../assets/Framed Fiery KING Movie Poster.png';
import pvrLogo from '../assets/pvr-inox-logo.png';
import srkLogo from '../assets/srk-warriors-logo.png';
import type { CelebrationPackage } from '../types';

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
  return (
    <div className="king-ticket-stage">
      <div className="king-ticket-scaler">
        <div
          ref={ticketRef}
          className="king-ticket"
          role="img"
          aria-label={`KING FDFS ticket for ${ticket.personName}`}
        >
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
              <span className="king-ticket-vsep" aria-hidden />
              <img
                src={crownAsset}
                alt=""
                className="king-ticket-crown"
                width={160}
                height={160}
                decoding="async"
                aria-hidden
              />
              <span className="king-ticket-vsep" aria-hidden />
              <img
                src={pvrLogo}
                alt="PVR INOX"
                className="king-ticket-pvr"
                width={140}
                height={40}
                decoding="async"
              />
            </header>

            <div className="king-ticket-feature">
              <div className="king-ticket-poster">
                <img
                  src={kingMoviePoster}
                  alt="KING movie poster"
                  className="king-ticket-poster-img"
                  width={1144}
                  height={1375}
                  decoding="async"
                />
              </div>

              <div className="king-ticket-side">
                <div className="king-ticket-side-head">
                  <img
                    src={dateAsset}
                    alt="24.12.26"
                    className="king-ticket-date-art"
                    width={360}
                    height={80}
                    decoding="async"
                  />
                  <p className="king-ticket-tagline">First Day First Show</p>
                </div>

                <div className="king-ticket-side-item">
                  <span className="king-ticket-label">Guest</span>
                  <strong className="king-ticket-name">
                    {ticket.personName || 'Guest Warrior'}
                  </strong>
                </div>

                <div className="king-ticket-side-item">
                  <span className="king-ticket-label king-ticket-label-icon">
                    <Users size={16} aria-hidden />
                    Count
                  </span>
                  <strong className="king-ticket-value king-ticket-count">
                    {ticket.seatCount || 0}
                  </strong>
                </div>

                <div className="king-ticket-side-item">
                  <span className="king-ticket-label king-ticket-label-icon">
                    <Monitor size={16} aria-hidden />
                    Screen
                  </span>
                  <strong className="king-ticket-value">
                    {ticket.screenNumber?.trim() || '—'}
                  </strong>
                </div>

                <div className="king-ticket-side-item">
                  <span className="king-ticket-label king-ticket-label-icon">
                    <Clapperboard size={16} aria-hidden />
                    Show Time
                  </span>
                  <strong className="king-ticket-value">
                    {ticket.showTime?.trim() || '—'}
                  </strong>
                </div>
              </div>
            </div>

            <div className="king-ticket-body">
              <div className="king-ticket-seats">
                <span className="king-ticket-label king-ticket-label-icon">
                  <Armchair size={16} aria-hidden />
                  Seats
                </span>
                <strong className="king-ticket-value">
                  {ticket.seatsLabel || '—'}
                </strong>
              </div>

              <div className="king-ticket-venue">
                <span className="king-ticket-label king-ticket-label-icon">
                  <MapPin size={16} aria-hidden />
                  Venue
                </span>
                <strong className="king-ticket-value king-ticket-venue-name">
                  INOX Himalaya Mall · Ahmedabad
                </strong>
              </div>

              {ticket.notes?.trim() ? (
                <p className="king-ticket-notes">{ticket.notes.trim()}</p>
              ) : null}
            </div>

            <div className="king-ticket-show-row">
              <span className="king-ticket-rule" aria-hidden />
              <p className="king-ticket-show">KING · FDFS · 24 December 2026</p>
              <span className="king-ticket-rule" aria-hidden />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
