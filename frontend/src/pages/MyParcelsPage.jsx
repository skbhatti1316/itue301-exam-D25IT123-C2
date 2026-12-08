import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ParcelCard from "../components/ParcelCard";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL;

const STATUS_OPTIONS = [
  "All",
  "booked",
  "in-transit",
  "out-for-delivery",
  "delivered",
  "cancelled",
];

/**
 * Displays the authenticated customer's booked parcels fetched from the backend,
 * supports client-side status filtering, and handles parcel cancellation.
 */
function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    if (!token) {
      return;
    }

    let ignore = false;

    async function fetchMyParcels() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_URL}/api/v1/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401) {
          logout();
          navigate("/", { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error("Failed to load parcels");
        }

        const data = await response.json();
        const parcelList = Array.isArray(data)
          ? data
          : data.parcels || data.data || [];

        if (!ignore) {
          setParcels(parcelList);
        }
      } catch {
        if (!ignore) {
          setError("Unable to load your parcels. Please try again.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchMyParcels();

    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  async function handleCancelParcel(trackingId) {
    const targetParcel = parcels.find((item) => item.trackingId === trackingId);
    if (!targetParcel?._id) {
      setError("Unable to cancel this parcel because its ID is missing.");
      return;
    }

    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/v1/parcels/${targetParcel._id}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || "Unable to cancel parcel. Please try again."
        );
      }

      const updatedParcel = data?.parcel || data?.data || data;

      setParcels((prevParcels) =>
        prevParcels.map((parcel) =>
          parcel._id === targetParcel._id
            ? { ...parcel, ...updatedParcel }
            : parcel
        )
      );
    } catch (err) {
      setError(err.message || "Unable to cancel parcel. Please try again.");
    }
  }

  // Filter already-fetched parcels during rendering without another API request
  const filteredParcels =
    statusFilter === "All"
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section className="page-container">
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">My Parcels</h1>
          <p className="page-subtitle">
            Track active shipments and review your parcel booking history.
          </p>
        </div>

        <div className="filter-bar">
          <label htmlFor="status-filter" className="filter-label">
            Filter by Status
          </label>
          <select
            id="status-filter"
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card empty-state" role="status">
          <p>Loading your parcels…</p>
        </div>
      ) : parcels.length === 0 ? (
        !error && (
          <div className="card empty-state">
            <div className="empty-icon" aria-hidden="true">
              📦
            </div>
            <h2>No parcels booked yet</h2>
            <p>You have not booked any parcels yet.</p>
            <Link to="/book" className="btn-primary">
              Book a Parcel
            </Link>
          </div>
        )
      ) : filteredParcels.length === 0 ? (
        <div className="card empty-state">
          <h2>No matching parcels</h2>
          <p>No parcels found with status "{statusFilter}".</p>
        </div>
      ) : (
        <div className="parcel-list">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id || parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancelParcel}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default MyParcelsPage;
