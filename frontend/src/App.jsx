import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import NavBar from "./components/NavBar";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import BookParcelPage from "./pages/BookParcelPage";
import LoginPage from "./pages/LoginPage";
import MyParcelsPage from "./pages/MyParcelsPage";

const AgentPanel = lazy(() => import("./pages/AgentPanel"));

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app-shell">
          <NavBar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<LoginPage />} />
              <Route
                path="/book"
                element={
                  <ProtectedRoute>
                    <BookParcelPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-parcels"
                element={
                  <ProtectedRoute>
                    <MyParcelsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/agent"
                element={
                  <ProtectedRoute requiredRole="agent">
                    <Suspense
                      fallback={
                        <div className="page-container">
                          <div className="card empty-state" role="status">
                            <p>Loading agent tools…</p>
                          </div>
                        </div>
                      }
                    >
                      <AgentPanel />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
