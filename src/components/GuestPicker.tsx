import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ArrowDownAZ,
  Check,
  ChevronDown,
  Phone,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GuestRegistration } from '../types';

export type GuestSortMode = 'seats-desc' | 'seats-asc' | 'name-asc';

interface Props {
  guests: GuestRegistration[];
  value: string;
  selectedSeatCount?: number;
  onChange: (guestId: string) => void;
}

export function GuestPicker({ guests, value, selectedSeatCount, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<GuestSortMode>('seats-desc');
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selectedGuest = useMemo(
    () => guests.find((g) => g.id === value) ?? null,
    [guests, value]
  );

  const filteredGuests = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? guests.filter(
          (g) =>
            g.name.toLowerCase().includes(q) ||
            (g.phone && g.phone.toLowerCase().includes(q))
        )
      : [...guests];

    list.sort((a, b) => {
      if (sort === 'seats-desc') {
        return b.seats - a.seats || a.name.localeCompare(b.name);
      }
      if (sort === 'seats-asc') {
        return a.seats - b.seats || a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [guests, query, sort]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => searchRef.current?.focus());
    } else {
      setQuery('');
    }
  }, [open]);

  const handleSelect = (id: string) => {
    onChange(id);
    setOpen(false);
  };

  return (
    <div className="field guest-picker" ref={rootRef}>
      <div className="guest-picker-label-row">
        <label id="guestPick-label">Guest</label>
        <span className="guest-picker-count">
          {guests.length} unallocated
        </span>
      </div>

      <div className={`guest-picker-trigger-wrap ${open ? 'is-open' : ''}`}>
        <button
          type="button"
          className="guest-picker-trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby="guestPick-label"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="guest-picker-trigger-main">
            <UserRound size={16} className="guest-picker-icon" aria-hidden />
            {selectedGuest ? (
              <span className="guest-picker-selected">
                <span className="guest-picker-selected-name">{selectedGuest.name}</span>
                <span className="guest-picker-seat-pill">
                  {selectedGuest.seats} seat{selectedGuest.seats === 1 ? '' : 's'}
                </span>
              </span>
            ) : (
              <span className="guest-picker-placeholder">
                Select a guest (or enter custom below)
              </span>
            )}
          </span>
          <ChevronDown
            size={16}
            className={`guest-picker-chevron ${open ? 'is-open' : ''}`}
            aria-hidden
          />
        </button>

        {selectedGuest ? (
          <button
            type="button"
            className="guest-picker-clear"
            aria-label="Clear selected guest"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
          >
            <X size={14} />
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="guest-picker-panel" role="listbox" aria-labelledby="guestPick-label">
          <div className="guest-picker-controls">
            <div className="guest-picker-search">
              <Search size={14} className="guest-picker-search-icon" aria-hidden />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search guest or phone…"
                aria-label="Search guests"
              />
              {query ? (
                <button
                  type="button"
                  className="guest-picker-search-clear"
                  aria-label="Clear search"
                  onClick={() => setQuery('')}
                >
                  <X size={12} />
                </button>
              ) : null}
            </div>

            <div className="guest-picker-sort" role="group" aria-label="Sort guests">
              <button
                type="button"
                className={`guest-sort-btn ${sort === 'seats-desc' ? 'is-active' : ''}`}
                onClick={() => setSort('seats-desc')}
                title="Most seats first"
              >
                <ArrowDownWideNarrow size={13} aria-hidden />
                Seats High
              </button>
              <button
                type="button"
                className={`guest-sort-btn ${sort === 'seats-asc' ? 'is-active' : ''}`}
                onClick={() => setSort('seats-asc')}
                title="Fewest seats first"
              >
                <ArrowUpNarrowWide size={13} aria-hidden />
                Seats Low
              </button>
              <button
                type="button"
                className={`guest-sort-btn ${sort === 'name-asc' ? 'is-active' : ''}`}
                onClick={() => setSort('name-asc')}
                title="Sort alphabetically"
              >
                <ArrowDownAZ size={13} aria-hidden />
                A–Z
              </button>
            </div>
          </div>

          <div className="guest-picker-list">
            <button
              type="button"
              role="option"
              aria-selected={value === ''}
              className={`guest-option guest-option-custom ${value === '' ? 'is-selected' : ''}`}
              onClick={() => handleSelect('')}
            >
              <div className="guest-option-info">
                <span className="guest-option-name">Other (custom entry)</span>
                <span className="guest-option-meta">Type name & contact manually</span>
              </div>
              {value === '' ? <Check size={15} className="guest-option-check" /> : null}
            </button>

            {filteredGuests.length === 0 ? (
              <div className="guest-picker-empty">No matching guests found</div>
            ) : (
              filteredGuests.map((g) => {
                const isSelected = g.id === value;
                const isExactMatch =
                  typeof selectedSeatCount === 'number' &&
                  selectedSeatCount > 0 &&
                  g.seats === selectedSeatCount;

                return (
                  <button
                    key={g.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`guest-option ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => handleSelect(g.id)}
                  >
                    <div className="guest-option-info">
                      <span className="guest-option-name">{g.name}</span>
                      {g.phone ? (
                        <span className="guest-option-meta">
                          <Phone size={11} aria-hidden />
                          {g.phone}
                        </span>
                      ) : null}
                    </div>

                    <div className="guest-option-right">
                      <span
                        className={`guest-picker-seat-pill ${isExactMatch ? 'is-match' : ''}`}
                        title={isExactMatch ? 'Matches selected seat count' : undefined}
                      >
                        {g.seats} seat{g.seats === 1 ? '' : 's'}
                      </span>
                      {isSelected ? <Check size={15} className="guest-option-check" /> : null}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
