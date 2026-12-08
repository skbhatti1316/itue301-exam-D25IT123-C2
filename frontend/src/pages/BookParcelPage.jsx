import { useState } from "react";

/**
 * Parcel booking page with controlled inputs and live estimated charge
 * derived directly during render (no separate state for estimated charge).
 */
function BookParcelPage() {
  const [originHub, setOriginHub] = useState("");
  const [destinationCity, setDestinationCity] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [serviceType, setServiceType] = useState("standard");
  const [notice, setNotice] = useState("");

  // Derive estimated charge directly during rendering
  const parsedWeight = Number(weightKg);
  let estimatedCharge = 0;

  if (parsedWeight > 0) {
    let charge = 50 + 20 * parsedWeight;
    if (serviceType === "express") {
      charge = charge * 1.5;
    }
    estimatedCharge = Math.round(charge);
  }

  function handleSubmit(event) {
    event.preventDefault();
    setNotice(
      "Booking form validated locally. Backend parcel submission will be connected in Task 2."
    );
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <h1 className="page-title">Book a Parcel</h1>
        <p className="page-subtitle">
          Enter shipment details below to calculate your live delivery estimate.
        </p>
      </div>

      <div className="booking-layout">
        <form onSubmit={handleSubmit} className="card form-stack">
          <div className="form-group">
            <label htmlFor="origin-hub">Origin Hub</label>
            <input
              id="origin-hub"
              type="text"
              value={originHub}
              onChange={(e) => setOriginHub(e.target.value)}
              placeholder="e.g. Anand Hub"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="destination-city">Destination City</label>
            <input
              id="destination-city"
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Ahmedabad"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="weight-kg">Weight (kg)</label>
              <input
                id="weight-kg"
                type="number"
                min="0"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="e.g. 2"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="service-type">Service Type</label>
              <select
                id="service-type"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard</option>
                <option value="express">Express</option>
              </select>
            </div>
          </div>

          <div className="estimate-box" aria-live="polite">
            <span className="estimate-label">Live Fare Calculation</span>
            <p className="estimate-value">
              Estimated charge: ₹{estimatedCharge}
            </p>
            <p className="estimate-formula">
              Base ₹50 + ₹20/kg{serviceType === "express" ? " × 1.5 (Express)" : ""}
            </p>
          </div>

          {notice && (
            <div className="info-banner" role="status">
              {notice}
            </div>
          )}

          <button type="submit" className="btn-primary">
            Book Parcel
          </button>
        </form>
      </div>
    </section>
  );
}

export default BookParcelPage;
