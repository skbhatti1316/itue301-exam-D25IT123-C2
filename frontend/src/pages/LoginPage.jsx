import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Temporary frontend login page to demonstrate AuthContext in Task 1.
 * Real JWT authentication with the backend will be implemented in Task 3.
 */
function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("customer");
  const [error, setError] = useState("");

  const { token, role: activeRole, customer, login } = useAuth();
  const navigate = useNavigate();

  function handleSubmit(event) {
    event.preventDefault();

    if (!email.trim() || !password.trim()) {
      setError("Please enter both email and password.");
      return;
    }

    setError("");
    login({
      customer: { email: email.trim() },
      token: "temp-task1-token",
      role,
    });

    if (role === "agent") {
      navigate("/agent");
    } else {
      navigate("/my-parcels");
    }
  }

  return (
    <section className="page-container auth-page">
      <div className="card auth-card">
        <div className="temp-banner" role="note">
          <strong>Temporary Frontend Testing:</strong> This login simulates
          authentication state in React Context only. Real JWT authentication
          will be added in Task 3.
        </div>

        <h1 className="page-title">Sign in to SwiftParcel</h1>
        <p className="page-subtitle">
          Book couriers, track shipments, or manage parcel status updates.
        </p>

        {token && (
          <div className="info-banner">
            Currently signed in as <strong>{customer?.email}</strong> (
            <code>{activeRole}</code>). Submitting this form will switch the
            active test session.
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. customer@charusat.edu.in"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter any temporary password"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-role">Test Role (Temporary)</label>
            <select
              id="login-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="customer">Customer</option>
              <option value="agent">Agent</option>
            </select>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary btn-full">
            Sign In (Test Mode)
          </button>
        </form>
      </div>
    </section>
  );
}

export default LoginPage;
