import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL;

/**
 * Parcel booking page with controlled inputs, live hubs from GET /api/v1/hubs,
 * live estimated charge derived during render, and POST /api/v1/parcels submission.
 */
function BookParcelPage() {
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState("");
  const [destinationCity, setDestinationCity] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [serviceType, setServiceType] = useState("standard");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [bookedTrackingId, setBookedTrackingId] = useState("");

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let ignore = false;

    async function fetchHubs() {
      try {
        const response = await fetch(`${API_URL}/api/v1/hubs`);
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.message || "Unable to load hubs.");
        }
        const hubList = data?.hubs || [];
        if (!ignore) {
          setHubs(hubList);
          const firstOperational = hubList.find((h) => h.isOperational);
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          } else if (hubList[0]) {
            setOriginHubId(hubList[0]._id);
          }
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Unable to load courier hubs.");
        }
      } finally {
        if (!ignore) {
          setHubsLoading(false);
        }
      }
    }

    fetchHubs();

    return () => {
      ignore = true;
    };
  }, []);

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

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    setError("");
    setBookedTrackingId("");
    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/v1/parcels`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId: originHubId.trim(),
          destinationCity: destinationCity.trim(),
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      if (response.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const validationDetails = Array.isArray(data?.errors)
          ? data.errors.join(", ")
          : "";
        throw new Error(
          validationDetails ||
            data?.message ||
            "Unable to book parcel. Please try again."
        );
      }

      const trackingId =
        data?.trackingId || data?.parcel?.trackingId || data?.data?.trackingId;

      if (!trackingId) {
        throw new Error(
          "Server did not return a tracking ID for this booking."
        );
      }

      setBookedTrackingId(trackingId);
      setDestinationCity("");
      setWeightKg("");
      setServiceType("standard");
    } catch (err) {
      setError(err.message || "Unable to book parcel. Please try again.");
    } finally {
      setSubmitting(false);
    }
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
            <select
              id="origin-hub"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={hubsLoading}
              required
            >
              {hubsLoading ? (
                <option value="">Loading hubs…</option>
              ) : hubs.length === 0 ? (
                <option value="">No hubs available</option>
              ) : (
                hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} — {hub.city} ({hub.pincode})
                    {!hub.isOperational ? " [Inactive]" : ""}
                  </option>
                ))
              )}
            </select>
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
                min="0.1"
                max="30"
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
              Base ₹50 + ₹20/kg
              {serviceType === "express" ? " × 1.5 (Express)" : ""}
            </p>
          </div>

          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}

          {bookedTrackingId && (
            <div className="success-banner" role="status">
              Parcel booked successfully! Tracking ID:{" "}
              <strong>{bookedTrackingId}</strong>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={submitting || hubsLoading || !originHubId}
          >
            {submitting ? "Booking parcel…" : "Book Parcel"}
          </button>
        </form>
      </div>
    </section>
  );
}

export default BookParcelPage;
