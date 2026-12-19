import mizanPhoto from '../assets/mizan-2.png';
import visajPhoto from '../assets/visaj-3.png';

export function AdminSpotlight() {
  return (
    <div className="dashboard-credits">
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
            SRK Warriors Ahmedabad · KING FDFS Lead
          </p>
          <p className="admin-spotlight-note">
            Leading the charge for the First Day First Show celebration at INOX
            Himalaya Mall — bringing the entire Warriors family together for
            KING.
          </p>
        </div>
      </section>

      <section className="card dev-credit" aria-label="Built by Visaj">
        <div className="dev-credit-media">
          <img
            src={visajPhoto}
            alt="Visaj — Website Developer"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="dev-credit-copy">
          <h4 className="dev-credit-name">Visaj</h4>
          <p className="dev-credit-role">Developer · Built this website</p>
          <p className="dev-credit-note">
            Designed & built the KING FDFS command center for SRK Warriors
            Ahmedabad.
          </p>
        </div>
      </section>
    </div>
  );
}
