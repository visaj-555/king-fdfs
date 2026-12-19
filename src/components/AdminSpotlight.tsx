import mizanPhoto from '../assets/mizan-2.png';

export function AdminSpotlight() {
  return (
    <section className="card admin-spotlight" aria-label="Admin Mizan">
      <div className="admin-spotlight-media">
        <img
          src={mizanPhoto}
          alt="Admin Mizan — SRK Warriors Ahmedabad"
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="admin-spotlight-copy">
        <h3 className="admin-spotlight-name">Admin Mizan</h3>
        <p className="admin-spotlight-role">
          Admin of SRK Warriors Ahmedabad
        </p>
        <p className="admin-spotlight-note">
          Leading the charge for the First Day First Show celebration at INOX
          Himalaya Mall — bringing the entire Warriors family together for
          KING.
        </p>
      </div>
    </section>
  );
}
