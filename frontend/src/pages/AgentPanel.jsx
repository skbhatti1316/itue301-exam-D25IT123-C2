import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL;

const STATUS_COLORS = {
  booked: "blue",
  "in-transit": "orange",
  "out-for-delivery": "purple",
  delivered: "green",
  cancelled: "grey",
};

const NEXT_STATUS_MAP = {
  booked: "in-transit",
  "in-transit": "out-for-delivery",
  "out-for-delivery": "delivered",
};

/**
 * Restricted agent workspace for viewing/searching all parcels,
 * advancing parcel delivery status, and toggling hub availability.
 */
function AgentPanel() {
  const { customer, token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [parcelsLoading, setParcelsLoading] = useState(Boolean(token));
  const [searchTrackingId, setSearchTrackingId] = useState("");
  const [updatingParcelId, setUpdatingParcelId] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [statusError, setStatusError] = useState("");

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubError, setHubError] = useState("");

  const fetchParcels = useCallback(async () => {
    setStatusError("");

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Unable to load parcels.");
      }

      setParcels(data?.parcels || []);
    } catch (err) {
      setStatusError(err.message || "Unable to load parcels.");
    } finally {
      setParcelsLoading(false);
    }
  }, [token, logout, navigate]);

  function handleRefreshParcels() {
    setParcelsLoading(true);
    fetchParcels();
  }

  useEffect(() => {
    if (token) {
      fetchParcels();
    }
  }, [token, fetchParcels]);

  useEffect(() => {
    let ignore = false;

    async function loadHubs() {
      try {
        const res = await fetch(`${API_URL}/api/v1/hubs`);
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.message || "Unable to load hubs.");
        }
        if (!ignore) {
          setHubs(data?.hubs || []);
        }
      } catch (err) {
        if (!ignore) {
          setHubError(err.message || "Unable to load hubs.");
        }
      } finally {
        if (!ignore) {
          setHubsLoading(false);
        }
      }
    }

    loadHubs();

    return () => {
      ignore = true;
    };
  }, []);

  async function handleAdvanceStatus(parcelId, nextStatus) {
    if (updatingParcelId) return;

    setStatusMessage("");
    setStatusError("");
    setUpdatingParcelId(parcelId);

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${parcelId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Failed to update parcel status.");
      }

      setParcels((prev) =>
        prev.map((item) => (item._id === parcelId ? data.parcel : item))
      );
      setStatusMessage(
        `Parcel ${data.parcel.trackingId} updated to "${data.parcel.status}".`
      );
    } catch (err) {
      setStatusError(err.message || "Failed to update parcel status.");
    } finally {
      setUpdatingParcelId("");
    }
  }

  async function handleToggleHub(hubId) {
    setHubError("");

    try {
      const res = await fetch(`${API_URL}/api/v1/hubs/${hubId}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Unable to toggle hub status.");
      }

      setHubs((prev) =>
        prev.map((hub) => (hub._id === hubId ? data.hub : hub))
      );
    } catch (err) {
      setHubError(err.message || "Unable to toggle hub status.");
    }
  }

  const query = searchTrackingId.trim().toLowerCase();
  const visibleParcels = query
    ? parcels.filter((parcel) =>
        parcel.trackingId?.toLowerCase().includes(query)
      )
    : parcels;

  return (
    <section className="page-container">
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Agent Panel</h1>
          <p className="page-subtitle">
            Manage parcel transit checkpoints and courier hub availability.
            {customer?.agentId ? ` (Agent ID: ${customer.agentId})` : ""}
          </p>
        </div>

        <button
          type="button"
          className="btn-outline btn-sm"
          onClick={handleRefreshParcels}
          disabled={parcelsLoading}
        >
          {parcelsLoading ? "Refreshing…" : "Refresh Parcels"}
        </button>
      </div>

      <div className="parcel-list">
        <div className="card">
          <div className="agent-toolbar">
            <h2>Parcel Status Updates</h2>
            <input
              type="search"
              className="search-input"
              value={searchTrackingId}
              onChange={(e) => setSearchTrackingId(e.target.value)}
              placeholder="Search by Tracking ID (e.g. SP...)"
              aria-label="Search parcels by tracking ID"
            />
          </div>

          {statusError && (
            <div className="error-banner" role="alert">
              {statusError}
            </div>
          )}

          {statusMessage && (
            <div className="success-banner" role="status">
              {statusMessage}
            </div>
          )}

          {parcelsLoading ? (
            <p>Loading parcels…</p>
          ) : visibleParcels.length === 0 ? (
            <div className="empty-state">
              <p>
                {parcels.length === 0
                  ? "No parcels found in the system."
                  : `No parcels matching "${searchTrackingId}".`}
              </p>
            </div>
          ) : (
            <div className="parcel-list">
              {visibleParcels.map((parcel) => {
                const badgeColor = STATUS_COLORS[parcel.status] || "grey";
                const nextStatus = NEXT_STATUS_MAP[parcel.status];

                return (
                  <article key={parcel._id} className="parcel-card">
                    <div className="parcel-card-header">
                      <div>
                        <span className="parcel-label">Tracking ID</span>
                        <h3 className="parcel-tracking-id">
                          {parcel.trackingId}
                        </h3>
                      </div>

                      <div className="parcel-badges">
                        {parcel.serviceType === "express" && (
                          <span className="express-tag">EXPRESS</span>
                        )}
                        <span className={`status-badge status-${badgeColor}`}>
                          {parcel.status}
                        </span>
                      </div>
                    </div>

                    <div className="parcel-details-grid">
                      <div className="parcel-detail">
                        <span className="parcel-label">Customer</span>
                        <span className="parcel-value">
                          {parcel.customerId?.name || "N/A"}
                        </span>
                        {parcel.customerId?.email && (
                          <span className="parcel-subvalue">
                            {parcel.customerId.email}
                          </span>
                        )}
                      </div>

                      <div className="parcel-detail">
                        <span className="parcel-label">Origin Hub</span>
                        <span className="parcel-value">
                          {parcel.originHubId
                            ? `${parcel.originHubId.name} (${parcel.originHubId.city})`
                            : "N/A"}
                        </span>
                      </div>

                      <div className="parcel-detail">
                        <span className="parcel-label">Destination City</span>
                        <span className="parcel-value">
                          {parcel.destinationCity}
                        </span>
                      </div>

                      <div className="parcel-detail">
                        <span className="parcel-label">Weight / Charge</span>
                        <span className="parcel-value">
                          {parcel.weightKg} kg · ₹{parcel.charge}
                        </span>
                      </div>
                    </div>

                    {nextStatus && (
                      <div className="parcel-card-actions">
                        <button
                          type="button"
                          className="btn-primary btn-sm"
                          disabled={updatingParcelId === parcel._id}
                          onClick={() =>
                            handleAdvanceStatus(parcel._id, nextStatus)
                          }
                        >
                          {updatingParcelId === parcel._id
                            ? "Updating…"
                            : `Move to ${nextStatus}`}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <h2>Courier Hubs</h2>
          {hubError && (
            <div className="error-banner" role="alert">
              {hubError}
            </div>
          )}

          {hubsLoading ? (
            <p>Loading hubs…</p>
          ) : (
            <div className="parcel-list">
              {hubs.map((hub) => (
                <div key={hub._id} className="parcel-card">
                  <div className="parcel-card-header">
                    <div>
                      <span className="parcel-label">
                        {hub.city} ({hub.pincode})
                      </span>
                      <h3 className="parcel-tracking-id">{hub.name}</h3>
                    </div>
                    <div className="parcel-badges">
                      <span
                        className={`status-badge ${
                          hub.isOperational ? "status-green" : "status-grey"
                        }`}
                      >
                        {hub.isOperational ? "Operational" : "Inactive"}
                      </span>
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        onClick={() => handleToggleHub(hub._id)}
                      >
                        Toggle
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default AgentPanel;
