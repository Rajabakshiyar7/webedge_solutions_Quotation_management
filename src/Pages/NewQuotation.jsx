
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  FileText,
} from "lucide-react";

import "./NewQuotation.css";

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

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function NewQuotation() {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [customerLoading, setCustomerLoading] = useState(true);

  const [customerId, setCustomerId] = useState("");
  const [quotationDate, setQuotationDate] = useState(getToday());
  const [validUntil, setValidUntil] = useState("");

  // Investment details
  const [packageName, setPackageName] = useState(
    "Complete Custom E-Commerce Website"
  );
  const [developmentFee, setDevelopmentFee] = useState("8000");
  const [taxRate, setTaxRate] = useState("0");

  // Quotation information
  const [notes, setNotes] = useState("");

  // Included features inside Quotation Items
  const [includedFeatures, setIncludedFeatures] = useState([]);
  const [selectedFeature, setSelectedFeature] = useState("");
  const [manualFeature, setManualFeature] = useState("");
  const [nextFeatureId, setNextFeatureId] = useState(1);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch customers
  useEffect(() => {
    const controller = new AbortController();

    const fetchCustomers = async () => {
      try {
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

        if (response.status === 401 || response.status === 403) {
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
          setCustomerLoading(false);
        }
      }
    };

    fetchCustomers();

    return () => controller.abort();
  }, [navigate]);

  // Investment calculations
  const subtotal = Number(developmentFee || 0);
  const tax = Number(taxRate || 0);

  const taxAmount =
    Number.isFinite(subtotal) && Number.isFinite(tax)
      ? (subtotal * tax) / 100
      : 0;

  const totalAmount = subtotal + taxAmount;

  const formatCurrency = (amount) => {
    return Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    });
  };

  // Check whether a feature already exists
  const featureAlreadyExists = (name) => {
    return includedFeatures.some(
      (feature) =>
        feature.feature_name.toLowerCase() ===
        name.trim().toLowerCase()
    );
  };

  // Add a feature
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

    setIncludedFeatures((previous) => [
      ...previous,
      {
        id: nextFeatureId,
        feature_name: featureName,
      },
    ]);

    setNextFeatureId((previous) => previous + 1);
    setError("");

    return true;
  };

  // Add selected dropdown feature
  const handleAddSelectedFeature = () => {
    if (addFeature(selectedFeature)) {
      setSelectedFeature("");
    }
  };

  // Add manually written feature
  const handleAddManualFeature = () => {
    if (addFeature(manualFeature)) {
      setManualFeature("");
    }
  };

  // Edit a selected feature
  const handleFeatureChange = (id, value) => {
    setIncludedFeatures((previous) =>
      previous.map((feature) =>
        feature.id === id
          ? { ...feature, feature_name: value }
          : feature
      )
    );
  };

  // Remove feature
  const removeFeature = (id) => {
    setIncludedFeatures((previous) =>
      previous.filter((feature) => feature.id !== id)
    );

    setError("");
  };

  // Submit quotation
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!customerId) {
      setError("Please select a customer.");
      return;
    }

    if (validUntil && validUntil < quotationDate) {
      setError("Validity date cannot be before the quotation date.");
      return;
    }

    if (!packageName.trim()) {
      setError("Please enter a package name.");
      return;
    }

    const fee = Number(developmentFee);
    const taxValue = Number(taxRate);

    if (!Number.isFinite(fee) || fee < 0) {
      setError("Please enter a valid development fee.");
      return;
    }

    if (
      !Number.isFinite(taxValue) ||
      taxValue < 0 ||
      taxValue > 100
    ) {
      setError("Tax rate must be between 0 and 100.");
      return;
    }

    if (
      includedFeatures.some(
        (feature) => !feature.feature_name.trim()
      )
    ) {
      setError("Please complete or remove empty feature descriptions.");
      return;
    }

    try {
      setSaving(true);

      const token = localStorage.getItem("token");

      const quotationData = {
        customer_id: Number(customerId),
        quotation_date: quotationDate,
        valid_until: validUntil || null,
        package_name: packageName.trim(),
        development_fee: fee,
        tax_rate: taxValue,
        notes: notes.trim(),

        included_features: includedFeatures.map((feature) => ({
          feature_name: feature.feature_name.trim(),
        })),
      };

      const response = await fetch(
        "http://localhost:5000/api/quotations",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(quotationData),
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
          result.message || "Could not create quotation"
        );
      }

      setSuccess(
        `Quotation ${result.quotation_number} created successfully!`
      );
    } catch (err) {
      setError(err.message || "Unable to create quotation");
    } finally {
      setSaving(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setCustomerId("");
    setQuotationDate(getToday());
    setValidUntil("");

    setPackageName("Complete Custom E-Commerce Website");
    setDevelopmentFee("8000");
    setTaxRate("0");

    setNotes("");

    setIncludedFeatures([]);
    setSelectedFeature("");
    setManualFeature("");
    setNextFeatureId(1);

    setSuccess("");
    setError("");
  };

  return (
    <>
      {/* Page header */}
      <header className="topbar">
        <div className="page-heading">
          <p className="breadcrumb">
            WORKSPACE / QUOTATIONS / NEW
          </p>

          <h1>New Quotation</h1>

          <p className="page-subtitle">
            Prepare a professional project quotation for your customer.
          </p>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate("/quotations")}
          >
            <ArrowLeft size={16} />
            Back to Quotations
          </button>
        </div>
      </header>

      {/* Success message */}
      {success && (
        <div className="quotation-success">
          <p>{success}</p>

          <div>
            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate("/quotations")}
            >
              View Quotations
            </button>

            <button
              type="button"
              className="primary-button"
              onClick={resetForm}
            >
              Create Another
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="dashboard-error">
          {error}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className="new-quotation-form"
      >
        {/* ===================================
            QUOTATION DETAILS
        =================================== */}

        <section className="form-card">
          <div className="form-section-heading">
            <div className="form-section-icon">
              <FileText size={19} />
            </div>

            <div>
              <h2>Quotation Details</h2>
              <p>Select your customer and quotation dates.</p>
            </div>
          </div>

          <div className="quotation-form-grid">
            <div className="quotation-field">
              <label htmlFor="customer">
                Customer *
              </label>

              <select
                id="customer"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                required
                disabled={customerLoading}
                className="quotation-form-input"
              >
                <option value="">
                  {customerLoading
                    ? "Loading customers..."
                    : "Select a customer"}
                </option>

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

              {!customerLoading && customers.length === 0 && (
                <small className="field-hint">
                  No customers found. Add a customer before creating a
                  quotation.
                </small>
              )}
            </div>

            <div className="quotation-field">
              <label htmlFor="quotationDate">
                Quotation Date *
              </label>

              <input
                id="quotationDate"
                type="date"
                value={quotationDate}
                onChange={(e) => setQuotationDate(e.target.value)}
                required
                className="quotation-form-input"
              />
            </div>

            <div className="quotation-field">
              <label htmlFor="validUntil">
                Valid Until
              </label>

              <input
                id="validUntil"
                type="date"
                min={quotationDate}
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="quotation-form-input"
              />
            </div>
          </div>
        </section>

        {/* ===================================
            QUOTATION ITEMS / INCLUDED FEATURES
        =================================== */}

        <section className="form-card">
          <div className="form-section-heading">
            <div className="form-section-icon">
              <FileText size={19} />
            </div>

            <div>
              <h2>Quotation Items</h2>
              <p>
                Select the project features you want to include in this
                quotation.
              </p>
            </div>
          </div>

          {/* Pre-written dropdown */}
          <div className="quotation-field">
            <label htmlFor="featureSelect">
              Select a Pre-written Item
            </label>

            <div
              style={{
                display: "flex",
                gap: "12px",
                alignItems: "stretch",
              }}
            >
              <select
                id="featureSelect"
                value={selectedFeature}
                onChange={(e) => setSelectedFeature(e.target.value)}
                className="quotation-form-input"
                style={{ flex: 1, minWidth: 0 }}
              >
                <option value="">
                  Choose a feature...
                </option>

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
                className="add-item-button"
                onClick={handleAddSelectedFeature}
                disabled={!selectedFeature}
              >
                <Plus size={17} />
                Add
              </button>
            </div>
          </div>

          {/* Manual entry */}
          <div className="quotation-field">
            <label htmlFor="manualFeature">
              Or Write an Item Manually
            </label>

            <div
              style={{
                display: "flex",
                gap: "12px",
                alignItems: "stretch",
              }}
            >
              <input
                id="manualFeature"
                type="text"
                maxLength={500}
                placeholder="Enter your own feature or description..."
                value={manualFeature}
                onChange={(e) => setManualFeature(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddManualFeature();
                  }
                }}
                className="quotation-form-input"
                style={{ flex: 1, minWidth: 0 }}
              />

              <button
                type="button"
                className="add-item-button"
                onClick={handleAddManualFeature}
                disabled={!manualFeature.trim()}
              >
                <Plus size={17} />
                Add Manually
              </button>
            </div>
          </div>

          {/* Selected items */}
          {includedFeatures.length > 0 && (
            <div
              style={{
                marginTop: "22px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <p
                style={{
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#667085",
                  margin: 0,
                }}
              >
                SELECTED ITEMS ({includedFeatures.length})
              </p>

              {includedFeatures.map((feature, index) => (
                <div
                  key={feature.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "10px 12px",
                    border: "1px solid #E7EAF0",
                    borderRadius: "8px",
                    background: "#FFFFFF",
                  }}
                >
                  <span
                    style={{
                      color: "#667085",
                      fontSize: "13px",
                      minWidth: "22px",
                    }}
                  >
                    {index + 1}.
                  </span>

                  <input
                    type="text"
                    maxLength={500}
                    value={feature.feature_name}
                    onChange={(e) =>
                      handleFeatureChange(
                        feature.id,
                        e.target.value
                      )
                    }
                    className="quotation-form-input"
                    aria-label={`Feature ${index + 1}`}
                    style={{
                      flex: 1,
                      minWidth: 0,
                    }}
                  />

                  <span
                    style={{
                      color: "#35B024",
                      fontSize: "12px",
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                    }}
                  >
                    Included
                  </span>

                  <button
                    type="button"
                    className="remove-item-button"
                    onClick={() => removeFeature(feature.id)}
                    title="Remove item"
                    aria-label="Remove item"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ===================================
            INVESTMENT
        =================================== */}

        <section className="form-card">
          <div className="form-section-heading">
            <div className="form-section-icon">
              <FileText size={19} />
            </div>

            <div>
              <h2>Investment</h2>
              <p>
                Enter one package name and the total project development
                fee.
              </p>
            </div>
          </div>

          <div className="quotation-form-grid">
            <div className="quotation-field">
              <label htmlFor="packageName">
                Package *
              </label>

              <input
                id="packageName"
                type="text"
                placeholder="Enter package name"
                value={packageName}
                onChange={(e) => setPackageName(e.target.value)}
                required
                className="quotation-form-input"
              />
            </div>

            <div className="quotation-field">
              <label htmlFor="developmentFee">
                Development Fee (₹) *
              </label>

              <input
                id="developmentFee"
                type="number"
                min="0"
                step="0.01"
                placeholder="Enter development fee"
                value={developmentFee}
                onChange={(e) => setDevelopmentFee(e.target.value)}
                required
                className="quotation-form-input"
              />
            </div>
          </div>

          <div
            style={{
              marginTop: "22px",
              padding: "18px",
              borderRadius: "10px",
              background: "#F5F7FA",
              border: "1px solid #E7EAF0",
            }}
          >
            <div className="quotation-field">
              <label htmlFor="taxRate">
                Tax Rate (%)
              </label>

              <input
                id="taxRate"
                type="number"
                min="0"
                max="100"
                step="any"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                required
                className="quotation-form-input"
              />
            </div>

            <div className="summary-line">
              <span>Development Fee</span>
              <strong>{formatCurrency(subtotal)}</strong>
            </div>

            <div className="summary-line">
              <span>Tax ({taxRate || 0}%)</span>
              <strong>{formatCurrency(taxAmount)}</strong>
            </div>

            <div className="summary-total">
              <span>Total Development Cost</span>
              <strong>{formatCurrency(totalAmount)}</strong>
            </div>
          </div>
        </section>

        {/* ===================================
            ADDITIONAL NOTES
        =================================== */}

        <section className="form-card">
          <div className="form-section-heading">
            <div>
              <h2>Additional Notes</h2>
              <p>
                Add any project-specific information or descriptions.
              </p>
            </div>
          </div>

          <textarea
            className="quotation-form-input quotation-notes"
            rows="5"
            placeholder="Enter additional notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </section>

        {/* ===================================
            FORM ACTIONS
        =================================== */}

        {!success && (
          <div className="quotation-form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate("/quotations")}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="primary-button"
              disabled={
                saving ||
                customerLoading ||
                customers.length === 0
              }
            >
              <Save size={17} />
              {saving ? "Creating..." : "Create Quotation"}
            </button>
          </div>
        )}
      </form>

      <footer className="dashboard-footer">
        <span>Quotation Management System</span>
        <span>New quotation</span>
      </footer>
    </>
  );
}

export default NewQuotation;
