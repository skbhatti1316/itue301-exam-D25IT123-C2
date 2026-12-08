import { createContext, useCallback, useContext, useState } from "react";

const AuthContext = createContext(null);

/**
 * Provides authentication state (customer, token, role) and
 * temporary login/logout helpers across the application.
 */
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({
    customer: null,
    token: null,
    role: null,
  });

  // Temporary frontend login for Task 1 (JWT authentication belongs to Task 3)
  const login = useCallback(({ customer, token, role }) => {
    setAuth({
      customer,
      token,
      role,
    });
  }, []);

  const logout = useCallback(() => {
    setAuth({
      customer: null,
      token: null,
      role: null,
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        customer: auth.customer,
        token: auth.token,
        role: auth.role,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export default AuthContext;
