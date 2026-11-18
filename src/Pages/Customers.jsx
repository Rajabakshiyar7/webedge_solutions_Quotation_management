
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  Users,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Save,
  RefreshCw,
} from "lucide-react";

import "./Customers.css";

const emptyForm = {
  customer_name: "",
  company_name: "",
  email: "",
  phone: "",
  address: "",
};

function Customers() {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Fetch customers
  useEffect(() => {
    const controller = new AbortController();

    const fetchCustomers = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const response = await fetch(
          "http://localhost:5000/api/customers",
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
            result.message || "Could not load customers"
          );
        }

        setCustomers(result.data || []);

      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load customers");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchCustomers();

    return () => controller.abort();
  }, [navigate, reloadKey]);

  // Open form for adding a customer
  const handleAdd = () => {
    setEditingId(null);
    setFormData({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Open form for editing
  const handleEdit = (customer) => {
    setEditingId(customer.customer_id);

    setFormData({
      customer_name: customer.customer_name || "",
      company_name: customer.company_name || "",
      email: customer.email || "",
      phone: customer.phone || "",
      address: customer.address || "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Add or update customer
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    try {
      setSaving(true);

      const token = localStorage.getItem("token");

      const url = editingId
        ? `http://localhost:5000/api/customers/${editingId}`
        : "http://localhost:5000/api/customers";

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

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
          result.message || "Could not save customer"
        );
      }

      setSuccess(
        editingId
          ? "Customer updated successfully."
          : "Customer added successfully."
      );

      setShowForm(false);
      setFormData({ ...emptyForm });
      setEditingId(null);

      setReloadKey((previous) => previous + 1);

    } catch (err) {
      setError(err.message || "Unable to save customer");
    } finally {
      setSaving(false);
    }
  };

  // Open custom delete popup
  const handleDelete = (customer) => {
    setCustomerToDelete(customer);
    setDeleteError("");
    setError("");
  };

  // Confirm customer deletion
  const confirmDelete = async () => {
    if (!customerToDelete || deleting) return;

    const customer = customerToDelete;

    try {
      setDeleting(true);
      setDeleteError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:5000/api/customers/${customer.customer_id}`,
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
          result.message || "Could not delete customer"
        );
      }

      setSuccess(
        `${customer.customer_name} deleted successfully.`
      );

      setCustomerToDelete(null);
      setReloadKey((previous) => previous + 1);

    } catch (err) {
      setDeleteError(
        err.message || "Unable to delete customer"
      );
    } finally {
      setDeleting(false);
    }
  };

  // Search customers
  const filteredCustomers = customers.filter((customer) => {
    const searchText = search.toLowerCase();

    return (
      customer.customer_name?.toLowerCase().includes(searchText) ||
      customer.company_name?.toLowerCase().includes(searchText) ||
      customer.email?.toLowerCase().includes(searchText) ||
      customer.phone?.toLowerCase().includes(searchText)
    );
  });

  return (
    <>
      {/* Page Header */}
      <header className="topbar">
        <div className="page-heading">
          <p className="breadcrumb">WORKSPACE / CUSTOMERS</p>

          <h1>Customers</h1>

          <p className="page-subtitle">
            Manage your customer information and business contacts.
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
            onClick={handleAdd}
          >
            <Plus size={18} />
            Add Customer
          </button>
        </div>
      </header>

      {/* Success Message */}
      {success && (
        <div className="customer-success">
          {success}
        </div>
      )}

      {/* General Error */}
      {error && (
        <p className="dashboard-error">{error}</p>
      )}

      {/* Add/Edit Customer Form */}
      {showForm && (
        <section className="customer-form-card">
          <div className="customer-form-heading">
            <div>
              <h2>
                {editingId
                  ? "Edit Customer"
                  : "Add New Customer"}
              </h2>

              <p>
                Enter the customer's information below.
              </p>
            </div>

            <button
              type="button"
              className="customer-close-button"
              onClick={() => {
                setShowForm(false);
                setError("");
              }}
              aria-label="Close form"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="customer-form-grid">

              <div className="customer-field">
                <label htmlFor="customer_name">
                  Customer Name *
                </label>

                <input
                  id="customer_name"
                  name="customer_name"
                  type="text"
                  className="customer-input"
                  placeholder="Enter customer name"
                  value={formData.customer_name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="customer-field">
                <label htmlFor="company_name">
                  Company Name
                </label>

                <input
                  id="company_name"
                  name="company_name"
                  type="text"
                  className="customer-input"
                  placeholder="Enter company name"
                  value={formData.company_name}
                  onChange={handleChange}
                />
              </div>

              <div className="customer-field">
                <label htmlFor="email">
                  Email Address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  className="customer-input"
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>

              <div className="customer-field">
                <label htmlFor="phone">
                  Phone Number
                </label>

                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  className="customer-input"
                  placeholder="Enter phone number"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="customer-field customer-address-field">
                <label htmlFor="address">
                  Address
                </label>

                <textarea
                  id="address"
                  name="address"
                  className="customer-input customer-textarea"
                  placeholder="Enter customer address"
                  value={formData.address}
                  onChange={handleChange}
                  rows="3"
                />
              </div>

            </div>

            <div className="customer-form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                <Save size={17} />

                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Add Customer"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Customer List */}
      <section className="table-card customer-list-card">
        <div className="table-heading">
          <div>
            <h2>All Customers</h2>

            <p>
              {loading
                ? "Loading customers..."
                : `${filteredCustomers.length} customer(s) found`}
            </p>
          </div>
        </div>

        <div className="customer-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search by name, company, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="customer-table">

          <div className="customer-table-header">
            <span>CUSTOMER</span>
            <span>EMAIL</span>
            <span>PHONE</span>
            <span>ADDRESS</span>
            <span>ACTIONS</span>
          </div>

          {loading ? (
            <div className="dashboard-message">
              Loading customers...
            </div>
          ) : error ? (
            <div className="dashboard-message">
              Unable to load customers.
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <Users size={27} />
              </div>

              <h3>
                {search
                  ? "No customers found"
                  : "No customers yet"}
              </h3>

              <p>
                {search
                  ? "Try searching with another name or company."
                  : "Add your first customer to get started."}
              </p>

              {!search && (
                <button
                  className="primary-button"
                  onClick={handleAdd}
                >
                  <Plus size={17} />
                  Add Your First Customer
                </button>
              )}
            </div>
          ) : (
            filteredCustomers.map((customer) => (
              <div
                className="customer-table-row"
                key={customer.customer_id}
              >
                <div className="customer-name-cell">
                  <strong>
                    {customer.customer_name}
                  </strong>

                  {customer.company_name && (
                    <small>
                      {customer.company_name}
                    </small>
                  )}
                </div>

                <span>{customer.email || "—"}</span>

                <span>{customer.phone || "—"}</span>

                <span className="customer-address">
                  {customer.address || "—"}
                </span>

                <div className="customer-actions">
                  <button
                    type="button"
                    className="customer-action-button edit"
                    onClick={() => handleEdit(customer)}
                    title="Edit customer"
                    aria-label={`Edit ${customer.customer_name}`}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    type="button"
                    className="customer-action-button delete"
                    onClick={() => handleDelete(customer)}
                    title="Delete customer"
                    aria-label={`Delete ${customer.customer_name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}

        </div>
      </section>

      {/* Footer */}
      <footer className="dashboard-footer">
        <span>Quotation Management System</span>
        <span>Customer management</span>
      </footer>

      {/* Custom Delete Confirmation Modal */}
      {customerToDelete && (
        <div
          className="delete-modal-overlay"
          onClick={() => {
            if (!deleting) {
              setCustomerToDelete(null);
            }
          }}
        >
          <div
            className="delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="delete-modal-close"
              onClick={() => setCustomerToDelete(null)}
              disabled={deleting}
              aria-label="Close"
            >
              <X size={19} />
            </button>

            <div className="delete-modal-icon">
              <Trash2 size={25} />
            </div>

            <h2 id="delete-modal-title">
              Delete Customer?
            </h2>

            <p>
              Are you sure you want to delete{" "}
              <strong>
                {customerToDelete.customer_name}
              </strong>
              ? This action cannot be undone.
            </p>

            {deleteError && (
              <p className="delete-modal-error">
                {deleteError}
              </p>
            )}

            <div className="delete-modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setCustomerToDelete(null)}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                type="button"
                className="delete-confirm-button"
                onClick={confirmDelete}
                disabled={deleting}
              >
                <Trash2 size={16} />

                {deleting
                  ? "Deleting..."
                  : "Delete Customer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Customers;
