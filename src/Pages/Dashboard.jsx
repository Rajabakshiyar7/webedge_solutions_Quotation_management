
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  FileText,
  Clock3,
  CircleCheck,
  IndianRupee,
  ArrowUpRight,
  FilePlus2,
  Plus,
  Bell,
} from "lucide-react";

function Dashboard() {
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchDashboard = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const response = await fetch(
          "http://localhost:5000/api/quotations/dashboard/stats",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login", { replace: true });
          return;
        }

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Could not load dashboard"
          );
        }

        setDashboard(result.dashboard);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to connect to server");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => controller.abort();
  }, [navigate]);

  const formatCurrency = (amount) => {
    return Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    });
  };

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "—";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const stats = dashboard || {};

  const recentQuotations = stats.recent_quotations || [];

  return (
    <>
      {/* Top bar */}
      <header className="topbar">
        <div className="page-heading">
          <p className="breadcrumb">WORKSPACE / OVERVIEW</p>
          <h1>Dashboard</h1>
          <p className="page-subtitle">
            Here's an overview of your quotation activity.
          </p>
        </div>

        <div className="topbar-actions">
          <button
            className="primary-button"
            onClick={() => navigate("/quotations")}
          >
            <Plus size={18} />
            <span>New Quotation</span>
          </button>
        </div>
      </header>

      {/* Statistics */}
      <section className="stats-section">
        <div className="section-heading">
          <div>
            <h2>Business overview</h2>
            <p>Track your quotations at a glance.</p>
          </div>
        </div>

        {error && (
          <p className="dashboard-error">
            {error}
          </p>
        )}

        <div className="stats">

          {/* Total Quotations */}
          <div className="stat-card">
            <div className="stat-top">
              <span className="stat-label">
                Total Quotations
              </span>
              <div className="stat-icon green-icon">
                <FileText size={20} />
              </div>
            </div>

            <h3>
              {loading ? "..." : stats.total_quotations ?? 0}
            </h3>

            <p className="stat-description">
              All quotations created
            </p>
          </div>

          {/* Draft Quotations */}
          <div className="stat-card">
            <div className="stat-top">
              <span className="stat-label">
                Draft Quotations
              </span>
              <div className="stat-icon cyan-icon">
                <Clock3 size={20} />
              </div>
            </div>

            <h3>
              {loading ? "..." : stats.draft_quotations ?? 0}
            </h3>

            <p className="stat-description">
              Quotations being prepared
            </p>
          </div>

          {/* Accepted Quotations */}
          <div className="stat-card">
            <div className="stat-top">
              <span className="stat-label">
                Accepted Quotations
              </span>
              <div className="stat-icon teal-icon">
                <CircleCheck size={20} />
              </div>
            </div>

            <h3>
              {loading ? "..." : stats.accepted_quotations ?? 0}
            </h3>

            <p className="stat-description">
              Successfully accepted
            </p>
          </div>

          {/* Total Value */}
          <div className="stat-card">
            <div className="stat-top">
              <span className="stat-label">
                Total Quotation Value
              </span>
              <div className="stat-icon purple-icon">
                <IndianRupee size={20} />
              </div>
            </div>

            <h3>
              {loading
                ? "..."
                : formatCurrency(stats.total_quotation_value)}
            </h3>

            <p className="stat-description">
              Value of all quotations
            </p>
          </div>

        </div>
      </section>

      {/* Recent quotations */}
      <section className="table-card">
        <div className="table-heading">
          <div>
            <h2>Recent Quotations</h2>
            <p>Your latest quotation records.</p>
          </div>

          <button
            className="secondary-button"
            onClick={() => navigate("/quotations")}
          >
            View all
            <ArrowUpRight size={16} />
          </button>
        </div>

        <div className="quotation-table">

          <div className="table-header">
            <span>QUOTATION</span>
            <span>CUSTOMER</span>
            <span>DATE</span>
            <span>AMOUNT</span>
            <span>STATUS</span>
            <span></span>
          </div>

          {loading ? (
            <div className="dashboard-message">
              Loading quotations...
            </div>
          ) : error ? (
            <div className="dashboard-message">
              Could not load quotation records.
            </div>
          ) : recentQuotations.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <FilePlus2 size={27} />
              </div>

              <h3>No quotations yet</h3>

              <p>
                Your quotations will appear here once you create one.
              </p>

              <button
                className="primary-button empty-button"
                onClick={() => navigate("/quotations")}
              >
                <Plus size={17} />
                Create your first quotation
              </button>
            </div>
          ) : (
            recentQuotations.map((quotation) => (
              <div
                className="quotation-row"
                key={quotation.quotation_id}
              >
                <span className="quotation-number">
                  {quotation.quotation_number}
                </span>

                <span>
                  {quotation.customer_name}
                </span>

                <span>
                  {formatDate(quotation.quotation_date)}
                </span>

                <span>
                  {formatCurrency(quotation.total_amount)}
                </span>

                <span>
                  <span
                    className={`status-badge ${quotation.status?.toLowerCase()}`}
                  >
                    {quotation.status}
                  </span>
                </span>

                <button
                  className="row-view-button"
                  onClick={() =>
                    navigate("/quotations")
                  }
                  aria-label={`View ${quotation.quotation_number}`}
                >
                  <ArrowUpRight size={17} />
                </button>
              </div>
            ))
          )}

        </div>
      </section>

      <footer className="dashboard-footer">
        <span>Quotation Management System</span>
        <span>Business overview</span>
      </footer>
    </>
  );
}

export default Dashboard;
