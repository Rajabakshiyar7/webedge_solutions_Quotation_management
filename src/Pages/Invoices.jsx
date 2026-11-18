
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  Receipt,
  Plus,
  Search,
  Download,
  Trash2,
  RefreshCw,
  X,
  Eye
} from "lucide-react";

import "./Invoices.css";

function Invoices() {
  const navigate = useNavigate();

  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [downloadingId, setDownloadingId] = useState(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [reloadKey, setReloadKey] = useState(0);

  // Fetch invoices
  useEffect(() => {
    const controller = new AbortController();

    const fetchInvoices = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const response = await fetch(
          "http://localhost:5000/api/invoices",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (
          response.status === 401 ||
          response.status === 403
        ) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login", { replace: true });
          return;
        }

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Could not load invoices"
          );
        }

        setInvoices(result.data || []);

      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load invoices");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchInvoices();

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

  // Format dates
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

  // Calculate payment status from payment received
  const getPaymentStatus = (invoice) => {
    const total = Number(invoice.total_amount || 0);
    const received = Number(invoice.payment_received || 0);

    if (received >= total) {
      return "Paid";
    }

    if (received > 0) {
      return "Partially Paid";
    }

    return "Unpaid";
  };

  // Download invoice PDF
  const downloadPdf = async (invoice) => {
    try {
      setDownloadingId(invoice.invoice_id);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:5000/api/invoices/${invoice.invoice_id}/pdf`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (
        response.status === 401 ||
        response.status === 403
      ) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error("Could not download invoice PDF");
      }

      const blob = await response.blob();
      const fileUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = fileUrl;
      link.download = `${invoice.invoice_number}.pdf`;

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

  // Open custom delete popup
  const handleDelete = (invoice) => {
    setInvoiceToDelete(invoice);
    setDeleteError("");
    setError("");
  };

  // Confirm invoice deletion
  const confirmDelete = async () => {
    if (!invoiceToDelete || deleting) return;

    const invoice = invoiceToDelete;

    try {
      setDeleting(true);
      setDeleteError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:5000/api/invoices/${invoice.invoice_id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (
        response.status === 401 ||
        response.status === 403
      ) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Could not delete invoice"
        );
      }

      setSuccess(
        `Invoice ${invoice.invoice_number} deleted successfully.`
      );

      setInvoiceToDelete(null);
      setReloadKey((previous) => previous + 1);

    } catch (err) {
      setDeleteError(
        err.message || "Unable to delete invoice"
      );
    } finally {
      setDeleting(false);
    }
  };

  // Search and filter
  const filteredInvoices = invoices.filter((invoice) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      invoice.invoice_number?.toLowerCase().includes(searchText) ||
      invoice.customer_name?.toLowerCase().includes(searchText) ||
      invoice.company_name?.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "All" ||
      invoice.status === statusFilter;

    const matchesPayment =
      paymentFilter === "All" ||
      getPaymentStatus(invoice) === paymentFilter;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesPayment
    );
  });

  return (
    <>
      {/* Page Header */}
      <header className="topbar">
        <div className="page-heading">
          <p className="breadcrumb">WORKSPACE / INVOICES</p>

          <h1>Invoices</h1>

          <p className="page-subtitle">
            Create, track and manage your business invoices.
          </p>
        </div>

        <div className="topbar-actions">
          <button
            className="secondary-button"
            onClick={() =>
              setReloadKey((previous) => previous + 1)
            }
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            className="primary-button"
            onClick={() => navigate("/invoices/new")}
          >
            <Plus size={18} />
            New Invoice
          </button>
        </div>
      </header>

      {/* Messages */}
      {success && (
        <div className="invoice-success">
          {success}
        </div>
      )}

      {error && (
        <p className="dashboard-error">{error}</p>
      )}

      {/* Invoice List */}
      <section className="table-card invoice-list-card">

        <div className="table-heading">
          <div>
            <h2>All Invoices</h2>

            <p>
              {loading
                ? "Loading invoices..."
                : `${filteredInvoices.length} invoice(s) found`}
            </p>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="invoice-controls">

          <div className="invoice-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search invoice or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="invoice-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All invoice statuses</option>
            <option value="Draft">Draft</option>
            <option value="Issued">Issued</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <select
            className="invoice-filter"
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
          >
            <option value="All">All payment statuses</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Paid">Paid</option>
          </select>

        </div>

        {/* Invoice Table */}
        <div className="invoice-table">

          <div className="invoice-table-header">
            <span>INVOICE</span>
            <span>CUSTOMER</span>
            <span>INVOICE DATE</span>
            <span>DUE DATE</span>
            <span>TOTAL AMOUNT</span>
            <span>INVOICE STATUS</span>
            <span>PAYMENT</span>
            <span>ACTIONS</span>
          </div>

          {loading ? (
            <div className="dashboard-message">
              Loading invoices...
            </div>
          ) : error ? (
            <div className="dashboard-message">
              Unable to load invoices.
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <Receipt size={27} />
              </div>

              <h3>
                {search ||
                statusFilter !== "All" ||
                paymentFilter !== "All"
                  ? "No invoices found"
                  : "No invoices yet"}
              </h3>

              <p>
                {search ||
                statusFilter !== "All" ||
                paymentFilter !== "All"
                  ? "Try changing your search or filters."
                  : "Create your first invoice to get started."}
              </p>

              {!search &&
                statusFilter === "All" &&
                paymentFilter === "All" && (
                  <button
                    className="primary-button"
                    onClick={() => navigate("/invoices/new")}
                  >
                    <Plus size={17} />
                    Create Your First Invoice
                  </button>
                )}
            </div>
          ) : (
            filteredInvoices.map((invoice) => {
              const paymentStatus = getPaymentStatus(invoice);

              return (
                <div
                  className="invoice-table-row"
                  key={invoice.invoice_id}
                >
                  <span className="invoice-number">
                    {invoice.invoice_number}
                  </span>

                  <div className="invoice-customer">
                    <strong>{invoice.customer_name}</strong>

                    {invoice.company_name && (
                      <small>{invoice.company_name}</small>
                    )}
                  </div>

                  <span>
                    {formatDate(invoice.invoice_date)}
                  </span>

                  <span>
                    {formatDate(invoice.due_date)}
                  </span>

                  <strong className="invoice-amount">
                    {formatCurrency(invoice.total_amount)}
                  </strong>

                  <span>
                    <span
                      className={`invoice-status-badge ${
                        invoice.status?.toLowerCase()
                      }`}
                    >
                      {invoice.status || "Draft"}
                    </span>
                  </span>

                  <span>
                    <span
                      className={`payment-status-badge ${
                        paymentStatus.toLowerCase().replace(" ", "-")
                      }`}
                    >
                      {paymentStatus}
                    </span>
                  </span>

                  <div className="invoice-actions">
                    <button
                        type="button"
                        className="invoice-action-button view"
                        onClick={() =>
                          navigate(`/invoices/${invoice.invoice_id}`)
                        }
                        title="View invoice"
                        aria-label={`View ${invoice.invoice_number}`}
                      >
                        <Eye size={16} />
                      </button>
                    <button
                      type="button"
                      className="invoice-action-button download"
                      onClick={() => downloadPdf(invoice)}
                      disabled={
                        downloadingId === invoice.invoice_id
                      }
                      title="Download invoice PDF"
                      aria-label={`Download ${invoice.invoice_number}`}
                    >
                      <Download size={16} />
                    </button>

                    <button
                      type="button"
                      className="invoice-action-button delete"
                      onClick={() => handleDelete(invoice)}
                      title="Delete invoice"
                      aria-label={`Delete ${invoice.invoice_number}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })
          )}

        </div>
      </section>

      {/* Footer */}
      <footer className="dashboard-footer">
        <span>Quotation Management System</span>
        <span>Invoice management</span>
      </footer>

      {/* Custom Delete Confirmation */}
      {invoiceToDelete && (
        <div
          className="invoice-delete-overlay"
          onClick={() => {
            if (!deleting) {
              setInvoiceToDelete(null);
            }
          }}
        >
          <div
            className="invoice-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invoice-delete-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="invoice-delete-close"
              onClick={() => setInvoiceToDelete(null)}
              disabled={deleting}
              aria-label="Close"
            >
              <X size={19} />
            </button>

            <div className="invoice-delete-icon">
              <Trash2 size={25} />
            </div>

            <h2 id="invoice-delete-title">
              Delete Invoice?
            </h2>

            <p>
              Are you sure you want to delete invoice{" "}
              <strong>{invoiceToDelete.invoice_number}</strong>?
              This action cannot be undone.
            </p>

            {deleteError && (
              <p className="invoice-delete-error">
                {deleteError}
              </p>
            )}

            <div className="invoice-delete-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setInvoiceToDelete(null)}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                type="button"
                className="invoice-delete-confirm"
                onClick={confirmDelete}
                disabled={deleting}
              >
                <Trash2 size={16} />
                {deleting ? "Deleting..." : "Delete Invoice"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Invoices;
