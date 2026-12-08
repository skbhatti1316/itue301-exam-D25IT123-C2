import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL;

/**
 * Restricted agent workspace for updating parcel delivery statuses
 * and toggling hub operational availability.
 */
function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcelId, setParcelId] = useState("");
  const [nextStatus, setNextStatus] = useState("in-transit");
  const [statusMessage, setStatusMessage] = useState("");
  const [statusError, setStatusError] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubError, setHubError] = useState("");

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

  async function handleStatusUpdate(event) {
    event.preventDefault();
    if (updatingStatus) return;

    setStatusMessage("");
    setStatusError("");
    setUpdatingStatus(true);

    try {
      const res = await fetch(
        `${API_URL}/api/v1/parcels/${parcelId.trim()}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      if (res.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Failed to update parcel status.");
      }

      setStatusMessage(
        `Parcel ${data.parcel.trackingId} updated to "${data.parcel.status}".`
      );
    } catch (err) {
      setStatusError(err.message || "Failed to update parcel status.");
    } finally {
      setUpdatingStatus(false);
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

  return (
    <section className="page-container">
      <div className="page-header">
        <h1 className="page-title">Agent Panel</h1>
        <p className="page-subtitle">
          Manage parcel transit checkpoints and hub operational status.
        </p>
      </div>

      <div className="parcel-list">
        <div className="card">
          <h2>Parcel Status Updates</h2>
          <form onSubmit={handleStatusUpdate} className="form-stack">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="agent-parcel-id">Parcel MongoDB ID</label>
                <input
                  id="agent-parcel-id"
                  type="text"
                  value={parcelId}
                  onChange={(e) => setParcelId(e.target.value)}
                  placeholder="Paste parcel _id"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="agent-next-status">Next Status</label>
                <select
                  id="agent-next-status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                >
                  <option value="in-transit">in-transit</option>
                  <option value="out-for-delivery">out-for-delivery</option>
                  <option value="delivered">delivered</option>
                </select>
              </div>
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

            <button
              type="submit"
              className="btn-primary"
              disabled={updatingStatus}
            >
              {updatingStatus ? "Updating…" : "Update Status"}
            </button>
          </form>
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
                      <span className="parcel-label">{hub.city} ({hub.pincode})</span>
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
