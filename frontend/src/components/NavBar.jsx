import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Top navigation bar using react-router-dom Link for client-side routing.
 */
function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="brand-dot" aria-hidden="true" />
          SwiftParcel
        </Link>

        <nav className="navbar-links" aria-label="Main navigation">
          {!token && (
            <Link to="/" className="nav-link">
              Login
            </Link>
          )}
          <Link to="/book" className="nav-link">
            Book Parcel
          </Link>
          <Link to="/my-parcels" className="nav-link">
            My Parcels
          </Link>
          <Link to="/agent" className="nav-link">
            Agent Panel
          </Link>
        </nav>

        <div className="navbar-auth">
          {token ? (
            <>
              <span className="user-pill">
                {customer?.email || "User"} ({role})
              </span>
              <button
                type="button"
                className="btn-outline btn-sm"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <span className="guest-pill">Not signed in</span>
          )}
        </div>
      </div>
    </header>
  );
}

export default NavBar;
