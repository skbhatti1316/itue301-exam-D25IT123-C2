import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL;

/**
 * Authenticates users against /api/v1/auth/login and supports
 * new customer registration via /api/v1/auth/register.
 */
function LoginPage() {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const { token, role: activeRole, customer, login } = useAuth();
  const navigate = useNavigate();

  function toggleMode() {
    setIsRegisterMode((prev) => !prev);
    setError("");
    setSuccessMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    if (isRegisterMode && (!name.trim() || !phone.trim())) {
      setError("Please enter your name and phone number.");
      return;
    }

    setError("");
    setSuccessMessage("");
    setSubmitting(true);

    try {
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
          "Account created successfully! Please sign in with your credentials."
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
          throw new Error(
            data?.message || "Invalid email or password."
          );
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
    } catch (err) {
      setError(err.message || "Authentication request failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page-container auth-page">
      <div className="card auth-card">
        <h1 className="page-title">
          {isRegisterMode ? "Create SwiftParcel Account" : "Sign in to SwiftParcel"}
        </h1>
        <p className="page-subtitle">
          Book couriers, track shipments, or manage parcel status updates.
        </p>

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
            </>
          )}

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
              placeholder="Enter your password"
              required
            />
          </div>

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
              : isRegisterMode
                ? "Create Account"
                : "Sign In"}
          </button>

          <button
            type="button"
            className="btn-outline btn-full"
            onClick={toggleMode}
          >
            {isRegisterMode
              ? "Already have an account? Sign In"
              : "New customer? Create an account"}
          </button>
        </form>
      </div>
    </section>
  );
}

export default LoginPage;
