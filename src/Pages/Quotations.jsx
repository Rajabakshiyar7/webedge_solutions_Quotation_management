
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  FileText,
  Search,
  Download,
  RefreshCw,
  Plus,
  Eye
} from "lucide-react";

function Quotations() {
  const navigate = useNavigate();

  const [quotations, setQuotations] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Fetch quotations from backend
  useEffect(() => {
    const controller = new AbortController();

    const fetchQuotations = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const response = await fetch(
          "http://localhost:5000/api/quotations",
          {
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
            result.message || "Could not load quotations"
          );
        }

        setQuotations(result.data || []);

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

    fetchQuotations();

    return () => controller.abort();
  }, [navigate, reloadKey]);

  // Format currency
  const formatCurrency = (amount) => {
    return Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    });
  };

  // Format date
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

  // Download quotation PDF
  const downloadPdf = async (quotation) => {
    try {
      setDownloadingId(quotation.quotation_id);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:5000/api/quotations/${quotation.quotation_id}/pdf`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error("Could not download quotation PDF");
      }

      const blob = await response.blob();

      const fileUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = fileUrl;
      link.download = `${quotation.quotation_number}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(fileUrl);

    } catch (err) {
      setError(err.message || "PDF download failed");
    } finally {
      setDownloadingId(null);
    }
  };

  // Search and status filtering
  const filteredQuotations = quotations.filter((quotation) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      quotation.quotation_number?.toLowerCase().includes(searchText) ||
      quotation.customer_name?.toLowerCase().includes(searchText) ||
      quotation.company_name?.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "All" ||
      quotation.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <>
      {/* Page header */}
      <header className="topbar">
        <div className="page-heading">
          <p className="breadcrumb">WORKSPACE / QUOTATIONS</p>
          <h1>Quotations</h1>
          <p className="page-subtitle">
            Create, track and manage your business quotations.
          </p>
        </div>

        <div className="topbar-actions">
  <button
    className="secondary-button"
    onClick={() => setReloadKey((previous) => previous + 1)}
    disabled={loading}
  >
    <RefreshCw size={16} />
    Refresh
  </button>

  <button
    className="primary-button"
    onClick={() => navigate("/quotations/new")}
  >
    <Plus size={18} />
    New Quotation
  </button>
</div>
      </header>

      {/* Quotation list */}
      <section className="table-card">
        <div className="table-heading">
          <div>
            <h2>All Quotations</h2>
            <p>
              {loading
                ? "Loading records..."
                : `${filteredQuotations.length} quotation(s) found`}
            </p>
          </div>
        </div>

        {/* Search and filters */}
        <div className="quotation-controls">
          <div className="quotation-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search quotation or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="quotation-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="Draft">Draft</option>
            <option value="Sent">Sent</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
            <option value="Expired">Expired</option>
          </select>
        </div>

        {error && (
          <p className="dashboard-error">{error}</p>
        )}

        <div className="quotation-table">

          {/* Table headings */}
          <div className="table-header">
            <span>QUOTATION</span>
            <span>CUSTOMER</span>
            <span>DATE</span>
            <span>AMOUNT</span>
            <span>STATUS</span>
            <span>ACTION</span>
          </div>

          {loading ? (
            <div className="dashboard-message">
              Loading quotations...
            </div>
          ) : error ? (
            <div className="dashboard-message">
              Unable to load quotations.
            </div>
          ) : filteredQuotations.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <FileText size={27} />
              </div>

              <h3>No quotations found</h3>

              <p>
                Try changing your search or status filter.
              </p>
            </div>
          ) : (
            filteredQuotations.map((quotation) => (
              <div
                className="quotation-row"
                key={quotation.quotation_id}
              >
                <span className="quotation-number">
                  {quotation.quotation_number}
                </span>

                <span>
                  {quotation.customer_name}
                  {quotation.company_name && (
                    <small className="customer-company">
                      {quotation.company_name}
                    </small>
                  )}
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

                <div className="quotation-row-actions">
                  <button
                    type="button"
                    className="quotation-detail-button"
                   onClick={() =>
                      navigate(`/quotations/${quotation.quotation_id}`)
                    }
                   title="View quotation"
                  >
                  <Eye size={17} />
                  </button>

                  <button
                    type="button"
                    className="row-view-button"
                    onClick={() => downloadPdf(quotation)}
                    disabled={downloadingId === quotation.quotation_id}
                    title="Download quotation PDF"
                  >
                    <Download size={17} />
                  </button>
                </div>
              </div>
            ))
          )}

        </div>
      </section>

      <footer className="dashboard-footer">
        <span>Quotation Management System</span>
        <span>Quotation management</span>
      </footer>
    </>
  );
}

export default Quotations;
