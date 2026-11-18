
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Pencil,
  Download,
  Save,
  X,
  Plus,
  Trash2,
  FileText,
} from "lucide-react";

import "./QuotationDetails.css";

// Pre-written e-commerce features
const PREDEFINED_FEATURES = [
  "Custom UI/UX design",
  "Responsive design – mobile, tablet & desktop",
  "Homepage with banners, categories, offers & featured products",
  "Header, navigation, footer & mobile menu",
  "Shop / product catalogue",
  "Category pages",
  "Product detail pages",
  "Product variants, pricing, SKU & stock status",
  "Search, filtering & sorting",
  "Shopping cart",
  "Checkout flow",
  "Customer registration, login & profile",
  "Customer order history & order status",
  "Custom admin dashboard",
  "Product & category management",
  "Inventory / stock management",
  "Order & customer management",
  "Payment gateway integration",
  "Cash on Delivery option",
  "Shipping & delivery charge configuration",
  "WhatsApp & click-to-call integration",
  "Contact form & enquiry section",
  "About, Contact & FAQ pages",
  "Privacy, Terms, Shipping & Return/Refund pages",
  "Basic SEO setup",
  "Social media links",
  "Google Maps integration, if required",
  "Basic security configuration",
  "Browser, mobile & responsive testing",
  "Basic performance optimization",
  "Deployment & launch assistance",
  "One-time admin training",
  "Two rounds of minor revisions",
];

function dateValue(value) {
  if (!value) return "";

  if (/^\d{4}-\d{2}-\d{2}/.test(String(value))) {
    return String(value).slice(0, 10);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

function displayDate(value) {
  if (!value) return "Not specified";

  const date = dateValue(value);

  if (!date) return "Not specified";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function money(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  });
}

// Prepare quotation data for the edit form
function prepareFormData(record) {
  const packageItem = record.items?.[0] || {};

  const features = (record.included_features || []).map(
    (feature, index) => ({
      id: feature.feature_id || index + 1,
      feature_name: feature.feature_name || "",
    })
  );

  return {
    customer_id: String(record.customer_id),
    quotation_date: dateValue(record.quotation_date),
    valid_until: dateValue(record.valid_until),

    package_name:
      packageItem.item_name ||
      "Complete Custom E-Commerce Website",

    development_fee: String(
      record.subtotal ?? packageItem.unit_price ?? 0
    ),

    tax_rate: String(record.tax_rate ?? 0),
    notes: record.notes || "",
    included_features: features,
  };
}

function QuotationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [quotation, setQuotation] = useState(null);
  const [customers, setCustomers] = useState([]);

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedFeature, setSelectedFeature] = useState("");
  const [manualFeature, setManualFeature] = useState("");
  const [nextFeatureId, setNextFeatureId] = useState(1);

  const [formData, setFormData] = useState({
    customer_id: "",
    quotation_date: "",
    valid_until: "",
    package_name: "",
    development_fee: "0",
    tax_rate: "0",
    notes: "",
    included_features: [],
  });

  // Fetch quotation and customer records
  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [quotationResponse, customerResponse] =
          await Promise.all([
            fetch(
              `http://localhost:5000/api/quotations/${id}`,
              {
                headers,
                signal: controller.signal,
              }
            ),

            fetch(
              "http://localhost:5000/api/customers",
              {
                headers,
                signal: controller.signal,
              }
            ),
          ]);

        if (
          quotationResponse.status === 401 ||
          quotationResponse.status === 403 ||
          customerResponse.status === 401 ||
          customerResponse.status === 403
        ) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login", { replace: true });
          return;
        }

        const quotationResult = await quotationResponse.json();
        const customerResult = await customerResponse.json();

        if (!quotationResponse.ok || !quotationResult.success) {
          throw new Error(
            quotationResult.message || "Could not load quotation"
          );
        }

        if (!customerResponse.ok || !customerResult.success) {
          throw new Error(
            customerResult.message || "Could not load customers"
          );
        }

        const record = quotationResult.data;

        setQuotation(record);
        setCustomers(customerResult.data || []);

        const prepared = prepareFormData(record);

        setFormData(prepared);

        setNextFeatureId(
          prepared.included_features.length + 1
        );

      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load quotation");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => controller.abort();
  }, [id, navigate]);

  // Update ordinary form fields
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Check duplicate features
  const featureAlreadyExists = (name) => {
    return formData.included_features.some(
      (feature) =>
        feature.feature_name.trim().toLowerCase() ===
        name.trim().toLowerCase()
    );
  };

  // Add feature
  const addFeature = (name) => {
    const featureName = name.trim();

    if (!featureName) {
      setError("Please enter a feature description.");
      return false;
    }

    if (featureName.length > 500) {
      setError("Feature description cannot exceed 500 characters.");
      return false;
    }

    if (featureAlreadyExists(featureName)) {
      setError("This feature has already been added.");
      return false;
    }

    setFormData((previous) => ({
      ...previous,
      included_features: [
        ...previous.included_features,
        {
          id: nextFeatureId,
          feature_name: featureName,
        },
      ],
    }));

    setNextFeatureId((previous) => previous + 1);
    setError("");

    return true;
  };

  // Add dropdown selection
  const handleAddSelectedFeature = () => {
    if (addFeature(selectedFeature)) {
      setSelectedFeature("");
    }
  };

  // Add manual feature
  const handleAddManualFeature = () => {
    if (addFeature(manualFeature)) {
      setManualFeature("");
    }
  };

  // Edit feature
  const handleFeatureChange = (featureId, value) => {
    setFormData((previous) => ({
      ...previous,
      included_features: previous.included_features.map(
        (feature) =>
          feature.id === featureId
            ? { ...feature, feature_name: value }
            : feature
      ),
    }));
  };

  // Remove feature
  const removeFeature = (featureId) => {
    setFormData((previous) => ({
      ...previous,
      included_features: previous.included_features.filter(
        (feature) => feature.id !== featureId
      ),
    }));

    setError("");
  };

  // Calculate investment totals
  const subtotal = Number(formData.development_fee || 0);
  const taxRate = Number(formData.tax_rate || 0);

  const taxAmount =
    Number.isFinite(subtotal) && Number.isFinite(taxRate)
      ? (subtotal * taxRate) / 100
      : 0;

  const totalAmount = subtotal + taxAmount;

  // Download PDF
  const downloadPdf = async () => {
    try {
      setDownloading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:5000/api/quotations/${id}/pdf`,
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
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `${quotation.quotation_number}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

    } catch (err) {
      setError(err.message || "PDF download failed");
    } finally {
      setDownloading(false);
    }
  };

  // Start editing
  const startEditing = () => {
    setFormData(prepareFormData(quotation));
    setSelectedFeature("");
    setManualFeature("");
    setNextFeatureId(
      (quotation.included_features || []).length + 1
    );
    setError("");
    setSuccess("");
    setEditing(true);
  };

  // Cancel editing
  const cancelEditing = () => {
    setFormData(prepareFormData(quotation));
    setSelectedFeature("");
    setManualFeature("");
    setError("");
    setEditing(false);
  };

  // Save quotation edits
  const handleSave = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.customer_id) {
      setError("Please select a customer.");
      return;
    }

    if (
      formData.valid_until &&
      formData.valid_until < formData.quotation_date
    ) {
      setError("Validity date cannot be before quotation date.");
      return;
    }

    if (!formData.package_name.trim()) {
      setError("Please enter a package name.");
      return;
    }

    if (
      formData.development_fee === "" ||
      !Number.isFinite(Number(formData.development_fee)) ||
      Number(formData.development_fee) < 0
    ) {
      setError("Please enter a valid development fee.");
      return;
    }

    const tax = Number(formData.tax_rate);

    if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
      setError("Tax rate must be between 0 and 100.");
      return;
    }

    const invalidFeature = formData.included_features.some(
      (feature) => {
        const name = feature.feature_name.trim();

        return !name || name.length > 500;
      }
    );

    if (invalidFeature) {
      setError("Please complete or remove invalid feature descriptions.");
      return;
    }

    const featureNames = formData.included_features.map(
      (feature) => feature.feature_name.trim().toLowerCase()
    );

    if (new Set(featureNames).size !== featureNames.length) {
      setError("Duplicate features are not allowed.");
      return;
    }

    try {
      setSaving(true);

      const token = localStorage.getItem("token");

      const payload = {
        customer_id: Number(formData.customer_id),
        quotation_date: formData.quotation_date,
        valid_until: formData.valid_until || null,

        package_name: formData.package_name.trim(),
        development_fee: Number(formData.development_fee),

        tax_rate: tax,
        notes: formData.notes.trim(),

        included_features: formData.included_features.map(
          (feature) => ({
            feature_name: feature.feature_name.trim(),
          })
        ),
      };

      const response = await fetch(
        `http://localhost:5000/api/quotations/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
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
          result.message || "Could not update quotation"
        );
      }

      const selectedCustomer = customers.find(
        (customer) =>
          String(customer.customer_id) === formData.customer_id
      );

      // Update the local quotation with saved information
      setQuotation((previous) => ({
        ...previous,

        customer_id: Number(formData.customer_id),
        customer_name:
          selectedCustomer?.customer_name ||
          previous.customer_name,

        company_name:
          selectedCustomer?.company_name ||
          previous.company_name,

        quotation_date: formData.quotation_date,
        valid_until: formData.valid_until || null,

        notes: formData.notes.trim(),

        subtotal: result.subtotal,
        tax_rate: result.tax_rate,
        tax_amount: result.tax_amount,
        total_amount: result.total_amount,

        items: [
          {
            item_id: previous.items?.[0]?.item_id,
            item_name: payload.package_name,
            description: "Complete project development package",
            quantity: 1,
            unit_price: result.subtotal,
            amount: result.subtotal,
          },
        ],

        included_features: payload.included_features.map(
          (feature, index) => ({
            feature_id: index + 1,
            feature_name: feature.feature_name,
            status: "Included",
          })
        ),
      }));

      setSuccess("Quotation updated successfully.");
      setEditing(false);

    } catch (err) {
      setError(err.message || "Unable to update quotation");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="quotation-detail-message">
        Loading quotation...
      </div>
    );
  }

  if (!quotation) {
    return (
      <div className="quotation-detail-message">
        <p>{error || "Quotation not found."}</p>

        <button
          className="secondary-button"
          onClick={() => navigate("/quotations")}
        >
          <ArrowLeft size={16} />
          Back to Quotations
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Page Header */}
      <header className="topbar">
        <div className="page-heading">
          <p className="breadcrumb">
            WORKSPACE / QUOTATIONS / {quotation.quotation_number}
          </p>

          <h1>
            {editing ? "Edit Quotation" : "Quotation Details"}
          </h1>

          <p className="page-subtitle">
            {quotation.quotation_number}
          </p>
        </div>

        <div className="topbar-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => navigate("/quotations")}
          >
            <ArrowLeft size={16} />
            Back
          </button>

          {!editing ? (
            <>
              <button
                className="secondary-button"
                type="button"
                onClick={downloadPdf}
                disabled={downloading}
              >
                <Download size={16} />
                {downloading ? "Downloading..." : "Download PDF"}
              </button>

              <button
                className="primary-button"
                type="button"
                onClick={startEditing}
              >
                <Pencil size={16} />
                Edit Quotation
              </button>
            </>
          ) : (
            <button
              className="secondary-button"
              type="button"
              onClick={cancelEditing}
            >
              <X size={16} />
              Cancel Edit
            </button>
          )}
        </div>
      </header>

      {success && (
        <div className="quotation-detail-success">
          {success}
        </div>
      )}

      {error && (
        <p className="dashboard-error">{error}</p>
      )}

      {editing ? (
        // =============================================
        // EDIT QUOTATION
        // =============================================
        <form
          className="quotation-detail-form"
          onSubmit={handleSave}
        >
          {/* Quotation Details */}
          <section className="quotation-detail-card">
            <div className="quotation-detail-heading">
              <FileText size={20} />
              <div>
                <h2>Quotation Details</h2>
                <p>Update customer and quotation dates.</p>
              </div>
            </div>

            <div className="quotation-detail-grid">
              <div className="quotation-detail-field">
                <label>Customer *</label>

                <select
                  className="quotation-detail-input"
                  name="customer_id"
                  value={formData.customer_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select customer</option>

                  {customers.map((customer) => (
                    <option
                      key={customer.customer_id}
                      value={customer.customer_id}
                    >
                      {customer.customer_name}
                      {customer.company_name
                        ? ` — ${customer.company_name}`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="quotation-detail-field">
                <label>Quotation Date *</label>

                <input
                  className="quotation-detail-input"
                  type="date"
                  name="quotation_date"
                  value={formData.quotation_date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="quotation-detail-field">
                <label>Valid Until</label>

                <input
                  className="quotation-detail-input"
                  type="date"
                  name="valid_until"
                  min={formData.quotation_date}
                  value={formData.valid_until}
                  onChange={handleChange}
                />
              </div>
            </div>
          </section>

          {/* Quotation Items */}
          <section className="quotation-detail-card">
            <div className="quotation-detail-heading">
              <FileText size={20} />
              <div>
                <h2>Quotation Items</h2>
                <p>
                  Select pre-written features or enter your own.
                </p>
              </div>
            </div>

            {/* Dropdown */}
            <div className="quotation-detail-field">
              <label>Select a Pre-written Item</label>

              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  alignItems: "stretch",
                }}
              >
                <select
                  className="quotation-detail-input"
                  value={selectedFeature}
                  onChange={(e) =>
                    setSelectedFeature(e.target.value)
                  }
                  style={{ flex: 1, minWidth: 0 }}
                >
                  <option value="">Choose a feature...</option>

                  {PREDEFINED_FEATURES.map((feature) => (
                    <option
                      key={feature}
                      value={feature}
                      disabled={featureAlreadyExists(feature)}
                    >
                      {feature}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className="quotation-detail-add"
                  onClick={handleAddSelectedFeature}
                  disabled={!selectedFeature}
                >
                  <Plus size={16} />
                  Add
                </button>
              </div>
            </div>

            {/* Manual entry */}
            <div
              className="quotation-detail-field"
              style={{ marginTop: "18px" }}
            >
              <label>Or Write an Item Manually</label>

              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  alignItems: "stretch",
                }}
              >
                <input
                  className="quotation-detail-input"
                  type="text"
                  maxLength={500}
                  placeholder="Enter your own feature or description..."
                  value={manualFeature}
                  onChange={(e) =>
                    setManualFeature(e.target.value)
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddManualFeature();
                    }
                  }}
                  style={{ flex: 1, minWidth: 0 }}
                />

                <button
                  type="button"
                  className="quotation-detail-add"
                  onClick={handleAddManualFeature}
                  disabled={!manualFeature.trim()}
                >
                  <Plus size={16} />
                  Add Manually
                </button>
              </div>
            </div>

            {/* Selected Features */}
            {formData.included_features.length > 0 && (
              <div style={{ marginTop: "24px" }}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 100px 45px",
                    gap: "12px",
                    padding: "12px",
                    background: "#F5F7FA",
                    border: "1px solid #E7EAF0",
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#667085",
                  }}
                >
                  <span>FEATURE DESCRIPTION</span>
                  <span>STATUS</span>
                  <span></span>
                </div>

                {formData.included_features.map(
                  (feature, index) => (
                    <div
                      key={feature.id}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 100px 45px",
                        alignItems: "center",
                        gap: "12px",
                        padding: "10px 12px",
                        border: "1px solid #E7EAF0",
                        borderTop: "none",
                      }}
                    >
                      <input
                        className="quotation-detail-input"
                        type="text"
                        maxLength={500}
                        value={feature.feature_name}
                        onChange={(e) =>
                          handleFeatureChange(
                            feature.id,
                            e.target.value
                          )
                        }
                        aria-label={`Feature ${index + 1}`}
                      />

                      <span
                        style={{
                          color: "#35B024",
                          fontWeight: 600,
                          fontSize: "13px",
                        }}
                      >
                        Included
                      </span>

                      <button
                        type="button"
                        className="quotation-edit-remove"
                        onClick={() => removeFeature(feature.id)}
                        title="Remove feature"
                        aria-label="Remove feature"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  )
                )}
              </div>
            )}
          </section>

          {/* Investment */}
          <section className="quotation-detail-card">
            <div className="quotation-detail-heading">
              <FileText size={20} />
              <div>
                <h2>Investment</h2>
                <p>
                  Set one package price for the entire project.
                </p>
              </div>
            </div>

            <div className="quotation-detail-grid">
              <div className="quotation-detail-field">
                <label>Package Name *</label>

                <input
                  className="quotation-detail-input"
                  type="text"
                  name="package_name"
                  value={formData.package_name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="quotation-detail-field">
                <label>Development Fee (₹) *</label>

                <input
                  className="quotation-detail-input"
                  type="number"
                  min="0"
                  step="0.01"
                  name="development_fee"
                  value={formData.development_fee}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="quotation-detail-field">
                <label>Tax Rate (%)</label>

                <input
                  className="quotation-detail-input"
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  name="tax_rate"
                  value={formData.tax_rate}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="quotation-detail-totals">
              <div>
                <span>Development Fee</span>
                <strong>{money(subtotal)}</strong>
              </div>

              <div>
                <span>Tax ({formData.tax_rate || 0}%)</span>
                <strong>{money(taxAmount)}</strong>
              </div>

              <div className="quotation-detail-total">
                <span>Total Development Cost</span>
                <strong>{money(totalAmount)}</strong>
              </div>
            </div>
          </section>

          {/* Additional Notes */}
          <section className="quotation-detail-card">
            <div className="quotation-detail-field">
              <label>Additional Notes</label>

              <textarea
                className="quotation-detail-input quotation-detail-notes"
                name="notes"
                rows="5"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Enter additional notes..."
              />
            </div>
          </section>

          {/* Save */}
          <div className="quotation-detail-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={cancelEditing}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="primary-button"
              disabled={saving}
            >
              <Save size={17} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      ) : (
        // =============================================
        // VIEW QUOTATION
        // =============================================
        <>
          {/* Quotation information */}
          <section className="quotation-detail-card">
            <div className="quotation-detail-top">
              <div>
                <span className="quotation-detail-label">
                  QUOTATION NUMBER
                </span>

                <h2>{quotation.quotation_number}</h2>
              </div>

              <span
                className={`status-badge ${
                  quotation.status?.toLowerCase()
                }`}
              >
                {quotation.status}
              </span>
            </div>

            <div className="quotation-detail-grid">
              <div>
                <span className="quotation-detail-label">
                  CUSTOMER
                </span>

                <strong>{quotation.customer_name}</strong>
                <small>{quotation.company_name || "—"}</small>
              </div>

              <div>
                <span className="quotation-detail-label">
                  QUOTATION DATE
                </span>

                <strong>
                  {displayDate(quotation.quotation_date)}
                </strong>
              </div>

              <div>
                <span className="quotation-detail-label">
                  VALID UNTIL
                </span>

                <strong>
                  {displayDate(quotation.valid_until)}
                </strong>
              </div>

              <div>
                <span className="quotation-detail-label">
                  CREATED BY
                </span>

                <strong>
                  {quotation.created_by_name || "—"}
                </strong>
              </div>
            </div>
          </section>

          {/* Included Features */}
          <section className="quotation-detail-card">
            <div className="quotation-detail-heading">
              <FileText size={20} />

              <div>
                <h2>Included Features</h2>
                <p>
                  Features and services covered under this quotation.
                </p>
              </div>
            </div>

            <div
              style={{
                border: "1px solid #E7EAF0",
                borderRadius: "8px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 120px",
                  gap: "12px",
                  padding: "13px 15px",
                  background: "#F5F7FA",
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#667085",
                }}
              >
                <span>FEATURE</span>
                <span>STATUS</span>
              </div>

              {(quotation.included_features || []).length === 0 ? (
                <p
                  style={{
                    padding: "18px",
                    color: "#8992A2",
                    fontSize: "13px",
                  }}
                >
                  No included features have been added.
                </p>
              ) : (
                quotation.included_features.map((feature) => (
                  <div
                    key={feature.feature_id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 120px",
                      gap: "12px",
                      padding: "12px 15px",
                      borderTop: "1px solid #E7EAF0",
                      fontSize: "13px",
                      alignItems: "center",
                    }}
                  >
                    <span>{feature.feature_name}</span>

                    <span
                      style={{
                        color: "#35B024",
                        fontWeight: 600,
                      }}
                    >
                      {feature.status || "Included"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Investment */}
          <section className="quotation-detail-card">
            <div className="quotation-detail-heading">
              <FileText size={20} />

              <div>
                <h2>Investment</h2>
                <p>Project development package and cost.</p>
              </div>
            </div>

            <div
              className="quotation-detail-table"
              style={{ overflowX: "auto" }}
            >
              <div
                className="quotation-detail-table-head"
                style={{
                  gridTemplateColumns: "1fr minmax(130px, 200px)",
                }}
              >
                <span>PACKAGE</span>
                <span>DEVELOPMENT FEE</span>
              </div>

              <div
                className="quotation-detail-table-row"
                style={{
                  gridTemplateColumns: "1fr minmax(130px, 200px)",
                }}
              >
                <strong>
                  {quotation.items?.[0]?.item_name ||
                    "Complete Custom E-Commerce Website"}
                </strong>

                <strong>{money(quotation.subtotal)}</strong>
              </div>
            </div>

            <div className="quotation-detail-totals">
              <div>
                <span>Development Fee</span>
                <strong>{money(quotation.subtotal)}</strong>
              </div>

              <div>
                <span>Tax ({quotation.tax_rate || 0}%)</span>
                <strong>{money(quotation.tax_amount)}</strong>
              </div>

              <div className="quotation-detail-total">
                <span>Total Development Cost</span>
                <strong>{money(quotation.total_amount)}</strong>
              </div>
            </div>
          </section>

          {/* Additional Notes */}
          {quotation.notes && (
            <section className="quotation-detail-card">
              <h2>Additional Notes</h2>

              <p className="quotation-detail-notes-text">
                {quotation.notes}
              </p>
            </section>
          )}
        </>
      )}

      <footer className="dashboard-footer">
        <span>Quotation Management System</span>
        <span>Quotation details</span>
      </footer>
    </>
  );
}

export default QuotationDetails;
