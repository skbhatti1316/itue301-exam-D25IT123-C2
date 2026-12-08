import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL;

/**
 * Provides separate Customer and Agent authentication tabs
 * for registration and login against the Express JWT backend.
 */
function LoginPage() {
  const [accountType, setAccountType] = useState("customer");
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [agentId, setAgentId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const { token, role: activeRole, customer, login } = useAuth();
  const navigate = useNavigate();

  function switchAccountType(nextType) {
    setAccountType(nextType);
    setIsRegisterMode(false);
    setError("");
    setSuccessMessage("");
    setPassword("");
    setConfirmPassword("");
  }

  function toggleMode() {
    setIsRegisterMode((prev) => !prev);
    setError("");
    setSuccessMessage("");
    setPassword("");
    setConfirmPassword("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    if (isRegisterMode) {
      if (!name.trim() || !phone.trim()) {
        setError("Please enter your full name and phone number.");
        return;
      }

      if (accountType === "agent") {
        if (!confirmPassword) {
          setError("Please confirm your password.");
          return;
        }
        if (password !== confirmPassword) {
          setError("Password and confirm password do not match.");
          return;
        }
      }
    }

    setError("");
    setSuccessMessage("");
    setSubmitting(true);

    try {
      if (accountType === "customer") {
        if (isRegisterMode) {
          const res = await fetch(`${API_URL}/api/v1/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: name.trim(),
              email: email.trim(),
              password,
              phone: phone.trim(),
            }),
          });

          const data = await res.json().catch(() => null);
          if (!res.ok) {
            throw new Error(
              data?.message || "Registration failed. Please try again."
            );
          }

          setSuccessMessage(
            "Customer account created! Please sign in with your credentials."
          );
          setIsRegisterMode(false);
          setPassword("");
        } else {
          const res = await fetch(`${API_URL}/api/v1/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: email.trim(),
              password,
            }),
          });

          const data = await res.json().catch(() => null);
          if (!res.ok) {
            throw new Error(data?.message || "Invalid email or password.");
          }

          login({
            customer: data.customer,
            token: data.token,
            role: data.customer.role,
          });

          if (data.customer.role === "agent") {
            navigate("/agent");
          } else {
            navigate("/my-parcels");
          }
        }
      } else {
        if (isRegisterMode) {
          const res = await fetch(`${API_URL}/api/v1/auth/agent/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: name.trim(),
              email: email.trim(),
              phone: phone.trim(),
              password,
              confirmPassword,
              agentId: agentId.trim() || undefined,
            }),
          });

          const data = await res.json().catch(() => null);
          if (!res.ok) {
            throw new Error(
              data?.message || "Agent registration failed. Please try again."
            );
          }

          setSuccessMessage(
            `Agent account created! Assigned Agent ID: ${data.agent.agentId}. Please sign in.`
          );
          setIsRegisterMode(false);
          setPassword("");
          setConfirmPassword("");
          setAgentId("");
        } else {
          const res = await fetch(`${API_URL}/api/v1/auth/agent/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: email.trim(),
              password,
            }),
          });

          const data = await res.json().catch(() => null);
          if (!res.ok) {
            throw new Error(data?.message || "Invalid agent credentials.");
          }

          login({
            customer: data.agent,
            token: data.token,
            role: data.agent.role,
          });

          navigate("/agent");
        }
      }
    } catch (err) {
      setError(err.message || "Authentication request failed.");
    } finally {
      setSubmitting(false);
    }
  }

  const heading =
    accountType === "agent"
      ? isRegisterMode
        ? "Agent Registration"
        : "Agent Sign In"
      : isRegisterMode
        ? "Create Customer Account"
        : "Sign in to SwiftParcel";

  const subtitle =
    accountType === "agent"
      ? "Delivery agents can manage parcel status updates and courier hubs."
      : "Book couriers, track shipments, and manage your parcel deliveries.";

  return (
    <section className="page-container auth-page">
      <div className="card auth-card">
        <div className="auth-tabs" role="tablist" aria-label="Account type">
          <button
            type="button"
            role="tab"
            aria-selected={accountType === "customer"}
            className={`auth-tab ${accountType === "customer" ? "active" : ""}`}
            onClick={() => switchAccountType("customer")}
          >
            Customer
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={accountType === "agent"}
            className={`auth-tab ${accountType === "agent" ? "active" : ""}`}
            onClick={() => switchAccountType("agent")}
          >
            Agent
          </button>
        </div>

        <h1 className="page-title">{heading}</h1>
        <p className="page-subtitle">{subtitle}</p>

        {token && (
          <div className="info-banner">
            Currently signed in as <strong>{customer?.email}</strong> (
            <code>{activeRole}</code>).
          </div>
        )}

        {successMessage && (
          <div className="success-banner" role="status">
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          {isRegisterMode && (
            <>
              <div className="form-group">
                <label htmlFor="register-name">Full Name</label>
                <input
                  id="register-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Siddharth Bhatti"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="register-phone">Phone Number</label>
                <input
                  id="register-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  required
                />
              </div>

              {accountType === "agent" && (
                <div className="form-group">
                  <label htmlFor="register-agent-id">
                    Agent ID (optional — auto-generated if blank)
                  </label>
                  <input
                    id="register-agent-id"
                    type="text"
                    value={agentId}
                    onChange={(e) => setAgentId(e.target.value)}
                    placeholder="e.g. AGT-1001 or leave blank"
                  />
                </div>
              )}
            </>
          )}

          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                accountType === "agent"
                  ? "e.g. agent@swiftparcel.com"
                  : "e.g. customer@charusat.edu.in"
              }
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
              placeholder="Enter your password"
              required
            />
          </div>

          {isRegisterMode && accountType === "agent" && (
            <div className="form-group">
              <label htmlFor="register-confirm-password">Confirm Password</label>
              <input
                id="register-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                required
              />
            </div>
          )}

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn-primary btn-full"
            disabled={submitting}
          >
            {submitting
              ? isRegisterMode
                ? "Creating account…"
                : "Signing in…"
              : accountType === "agent"
                ? isRegisterMode
                  ? "Register as Agent"
                  : "Agent Sign In"
                : isRegisterMode
                  ? "Create Customer Account"
                  : "Sign In"}
          </button>

          <button
            type="button"
            className="btn-outline btn-full"
            onClick={toggleMode}
          >
            {isRegisterMode
              ? "Already have an account? Sign In"
              : accountType === "agent"
                ? "New agent? Register Agent Account"
                : "New customer? Create an account"}
          </button>
        </form>
      </div>
    </section>
  );
}

export default LoginPage;
