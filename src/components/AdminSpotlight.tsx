import javedPhoto from '../assets/javed.jpg';
import mizanPhoto from '../assets/mizan-2.png';
import priteshPhoto from '../assets/pritesh.jpg';
import visajPhoto from '../assets/visaj-3.png';

const LEADERS = [
  {
    name: 'Javed Bhai',
    role: 'Founder · SRK Warriors',
    photo: javedPhoto,
    alt: 'Javed Bhai — Founder of SRK Warriors',
    note: 'Founder of SRK Warriors — building the vision and uniting Shah Rukh Khan fans across the country.',
  },
  {
    name: 'Pritesh Bhai',
    role: 'Co-Founder · SRK Warriors',
    photo: priteshPhoto,
    alt: 'Pritesh Bhai — Co-Founder of SRK Warriors',
    note: 'Co-Founder of SRK Warriors — driving the community spirit and FDFS celebrations.',
  },
  {
    name: 'Admin Mizan',
    role: 'Admin of SRK Warriors Ahmedabad',
    photo: mizanPhoto,
    alt: 'Admin Mizan — Admin of SRK Warriors Ahmedabad',
    note: 'Leading the charge for the First Day First Show celebration at INOX Himalaya Mall — bringing the entire Warriors family together for KING.',
  },
  {
    name: 'Visaj',
    role: 'Creator & Software Developer',
    photo: visajPhoto,
    alt: 'Visaj — Creator & Software Developer',
    note: 'Creator and software developer who designed and built this website for the KING FDFS celebration.',
  },
] as const;

export function AdminSpotlight() {
  return (
    <section
      className="leaders-grid"
      aria-label="SRK Warriors leadership"
    >
      {LEADERS.map((leader) => (
        <article key={leader.name} className="card admin-spotlight">
          <div className="admin-spotlight-media">
            <img
              src={leader.photo}
              alt={leader.alt}
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="admin-spotlight-copy">
            <h3 className="admin-spotlight-name">{leader.name}</h3>
            <p className="admin-spotlight-role">{leader.role}</p>
            <p className="admin-spotlight-note">{leader.note}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
