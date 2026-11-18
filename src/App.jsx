
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Outlet,
  Navigate,
  useNavigate,
} from "react-router-dom";

import {
  LayoutDashboard,
  FileText,
  Users,
  Settings,
  Receipt,
  LogOut,
} from "lucide-react";

import companyLogo from "./assets/company logo.png";
import "./App.css";
import NewInvoice from "./Pages/NewInvoice.jsx";
import Dashboard from "./Pages/Dashboard.jsx";
import Login from "./Pages/Login.jsx";
import Quotations from "./Pages/Quotations.jsx";
import NewQuotation from "./Pages/NewQuotation.jsx";
import Customers from "./Pages/Customers.jsx";
import Invoices from "./Pages/Invoices.jsx";
import QuotationDetails from "./Pages/QuotationDetails.jsx";
import InvoiceDetails from "./Pages/InvoiceDetails.jsx";

// Protected routes
function ProtectedRoute() {
  const token = localStorage.getItem("token");

  return token ? <Outlet /> : <Navigate to="/login" replace />;
}

// Guest routes
function GuestRoute() {
  const token = localStorage.getItem("token");

  return token ? <Navigate to="/" replace /> : <Login />;
}

// Shared application layout
function AppLayout() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login", { replace: true });
  };

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="company-brand">
          <img
            src={companyLogo}
            alt="Company Logo"
            className="company-logo"
          />
        </div>

        <p className="nav-heading">WORKSPACE</p>

        <nav className="sidebar-nav">

          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/quotations"
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            <FileText size={19} />
            <span>Quotations</span>
          </NavLink>

          <NavLink
            to="/customers"
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            <Users size={19} />
            <span>Customers</span>
          </NavLink>

          <NavLink
            to="/invoices"
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            <Receipt size={19} />
            <span>Invoices</span>
          </NavLink>

        </nav>

        <div className="sidebar-bottom">

          <button
            type="button"
            className="nav-link logout-link"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Logout</span>
          </button>

          <div className="sidebar-note">
            <div className="sidebar-note-icon">
              <FileText size={18} />
            </div>

            <p>
              Manage your quotations and keep your business organized.
            </p>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">
        <Outlet />
      </main>

    </div>
  );
}

// Placeholder page
function PlaceholderPage({ title }) {
  return (
    <div className="page-heading">
      <p className="breadcrumb">
        WORKSPACE / {title.toUpperCase()}
      </p>

      <h1>{title}</h1>

      <p className="page-subtitle">
        This section is being set up. We'll build it next.
      </p>
    </div>
  );
}

// Main application
function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Login */}
        <Route
          path="/login"
          element={<GuestRoute />}
        />

        {/* Protected application */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>

            <Route index element={<Dashboard />} />

            <Route
              path="quotations"
              element={<Quotations />}
            />

            <Route
              path="quotations/new"
              element={<NewQuotation />}
            />
              <Route
              path="quotations/:id"
              element={<QuotationDetails />}
            />

            <Route
              path="customers"
              element={<Customers />}
            />

            {/* Invoices page */}
            <Route
              path="invoices"
              element={<Invoices />}
            />

            <Route
              path="invoices/new"
              element={<NewInvoice />}
            />

            <Route
              path="invoices/:id"
              element={<InvoiceDetails />}
            />

          </Route>
        </Route>

        {/* Unknown routes */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
