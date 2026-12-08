const STATUS_COLORS = {
  booked: "blue",
  "in-transit": "orange",
  "out-for-delivery": "purple",
  delivered: "green",
  cancelled: "grey",
};

/**
 * Presentational component displaying a single parcel summary.
 * Makes no API calls and delegates cancellation via onCancel(trackingId).
 */
function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const badgeColor = STATUS_COLORS[status] || "grey";

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="parcel-label">Tracking ID</span>
          <h3 className="parcel-tracking-id">{trackingId}</h3>
        </div>

        <div className="parcel-badges">
          {serviceType === "express" && (
            <span className="express-tag">EXPRESS</span>
          )}
          <span className={`status-badge status-${badgeColor}`}>
            {status}
          </span>
        </div>
      </div>

      <div className="parcel-details-grid">
        <div className="parcel-detail">
          <span className="parcel-label">Destination City</span>
          <span className="parcel-value">{destinationCity}</span>
        </div>

        <div className="parcel-detail">
          <span className="parcel-label">Weight</span>
          <span className="parcel-value">{weightKg} kg</span>
        </div>

        <div className="parcel-detail">
          <span className="parcel-label">Service Type</span>
          <span className="parcel-value capitalize">{serviceType}</span>
        </div>

        <div className="parcel-detail">
          <span className="parcel-label">Charge</span>
          <span className="parcel-value parcel-charge">₹{charge}</span>
        </div>
      </div>

      {status === "booked" && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn-danger"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}

export default ParcelCard;
