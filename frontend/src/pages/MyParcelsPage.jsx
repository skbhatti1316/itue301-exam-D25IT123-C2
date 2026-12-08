import { Link } from "react-router-dom";

/**
 * Displays the customer's booked parcels.
 * Task 1 renders an empty state without hardcoded records (API integration is Task 2).
 */
function MyParcelsPage() {
  return (
    <section className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Parcels</h1>
        <p className="page-subtitle">
          Track active shipments and review your parcel booking history.
        </p>
      </div>

      <div className="card empty-state">
        <div className="empty-icon" aria-hidden="true">
          📦
        </div>
        <h2>No parcels booked yet</h2>
        <p>
          Your booked shipments will appear here once backend parcel fetching is
          connected in Task 2.
        </p>
        <Link to="/book" className="btn-primary">
          Book a Parcel
        </Link>
      </div>
    </section>
  );
}

export default MyParcelsPage;
