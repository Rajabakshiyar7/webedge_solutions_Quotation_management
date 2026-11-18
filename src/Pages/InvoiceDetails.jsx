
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
  Receipt,
} from "lucide-react";

import "./InvoiceDetails.css";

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
  const date = dateValue(value);

  if (!date) return "Not specified";

  return new Date(`${date}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}

function money(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  });
}

function InvoiceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState(null);
  const [customers, setCustomers] = useState([]);

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [nextItemId, setNextItemId] = useState(1);

  const [formData, setFormData] = useState({
    customer_id: "",
    invoice_date: "",
    due_date: "",
    tax_rate: "0",
    payment_received: "0",
    payment_mode: "",
    notes: "",
    bill_to_name: "",
    bill_to_company: "",
    bill_to_email: "",
    bill_to_phone: "",
    bill_to_address: "",
    items: [],
  });

  // Fetch invoice and customers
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

        const [invoiceResponse, customerResponse] =
          await Promise.all([
            fetch(
              `http://localhost:5000/api/invoices/${id}`,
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
          invoiceResponse.status === 401 ||
          invoiceResponse.status === 403 ||
          customerResponse.status === 401 ||
          customerResponse.status === 403
        ) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login", { replace: true });
          return;
        }

        const invoiceResult = await invoiceResponse.json();
        const customerResult = await customerResponse.json();

        if (!invoiceResponse.ok || !invoiceResult.success) {
          throw new Error(
            invoiceResult.message || "Could not load invoice"
          );
        }

        if (!customerResponse.ok || !customerResult.success) {
          throw new Error(
            customerResult.message || "Could not load customers"
          );
        }

        const record = invoiceResult.data;

        const preparedItems = (record.items || []).map(
          (item, index) => ({
            id: item.item_id || index + 1,
            item_name: item.item_name || "",
            description: item.description || "",
            quantity: String(item.quantity),
            unit_price: String(item.unit_price),
          })
        );

        setInvoice(record);
        setCustomers(customerResult.data || []);

        setFormData({
          customer_id: String(record.customer_id),
          invoice_date: dateValue(record.invoice_date),
          due_date: dateValue(record.due_date),
          tax_rate: String(record.tax_rate ?? 0),
          payment_received: String(record.payment_received ?? 0),
          payment_mode: record.payment_mode || "",
          notes: record.notes || "",

          bill_to_name: record.bill_to_name || "",
          bill_to_company: record.bill_to_company || "",
          bill_to_email: record.bill_to_email || "",
          bill_to_phone: record.bill_to_phone || "",
          bill_to_address: record.bill_to_address || "",

          items: preparedItems,
        });

        setNextItemId(preparedItems.length + 1);

      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load invoice");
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

  // Update form fields
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Update invoice item
  const handleItemChange = (itemId, field, value) => {
    setFormData((previous) => ({
      ...previous,
      items: previous.items.map((item) =>
        item.id === itemId
          ? { ...item, [field]: value }
          : item
      ),
    }));
  };

  // Add invoice item
  const addItem = () => {
    setFormData((previous) => ({
      ...previous,
      items: [
        ...previous.items,
        {
          id: nextItemId,
          item_name: "",
          description: "",
          quantity: "1",
          unit_price: "0",
        },
      ],
    }));

    setNextItemId((previous) => previous + 1);
  };

  // Remove invoice item
  const removeItem = (itemId) => {
    if (formData.items.length === 1) {
      setError("At least one invoice item is required.");
      return;
    }

    setFormData((previous) => ({
      ...previous,
      items: previous.items.filter(
        (item) => item.id !== itemId
      ),
    }));

    setError("");
  };

  // Calculate totals
  const subtotal = Number(
    formData.items.reduce(
      (total, item) =>
        total +
        Number(item.quantity || 0) *
        Number(item.unit_price || 0),
      0
    ).toFixed(2)
  );

  const taxAmount = Number(
    (subtotal * Number(formData.tax_rate || 0) / 100).toFixed(2)
  );

  const totalAmount = Number(
    (subtotal + taxAmount).toFixed(2)
  );

  const paymentReceived = Number(
    formData.payment_received || 0
  );

  const balanceDue = Number(
    (totalAmount - paymentReceived).toFixed(2)
  );

  const paymentStatus =
    paymentReceived >= totalAmount
      ? "Paid"
      : paymentReceived > 0
        ? "Partially Paid"
        : "Unpaid";

  // Download invoice PDF
  const downloadPdf = async () => {
    try {
      setDownloading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:5000/api/invoices/${id}/pdf`,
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
        throw new Error("Could not download invoice PDF");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `${invoice.invoice_number}.pdf`;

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

  // Save invoice edits
  const handleSave = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.customer_id) {
      setError("Please select a customer.");
      return;
    }

    if (!formData.bill_to_name.trim()) {
      setError("Bill To customer name is required.");
      return;
    }

    if (
      formData.due_date &&
      formData.due_date < formData.invoice_date
    ) {
      setError("Due date cannot be before invoice date.");
      return;
    }

    const tax = Number(formData.tax_rate);
    const received = Number(formData.payment_received);

    if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
      setError("Tax rate must be between 0 and 100.");
      return;
    }

    if (!Number.isFinite(received) || received < 0) {
      setError("Enter a valid payment received amount.");
      return;
    }

    if (received > totalAmount) {
      setError("Payment received cannot exceed invoice total.");
      return;
    }

    const invalidItem = formData.items.some((item) => {
      const quantity = Number(item.quantity);
      const price = Number(item.unit_price);

      return (
        !item.item_name.trim() ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        !Number.isFinite(price) ||
        price < 0
      );
    });

    if (invalidItem) {
      setError("Please enter valid details for every invoice item.");
      return;
    }

    try {
      setSaving(true);

      const token = localStorage.getItem("token");

      const payload = {
        customer_id: Number(formData.customer_id),
        quotation_id: invoice.quotation_id || null,

        invoice_date: formData.invoice_date,
        due_date: formData.due_date || null,

        tax_rate: tax,
        payment_received: received,
        payment_mode: formData.payment_mode || null,

        notes: formData.notes,

        bill_to_name: formData.bill_to_name.trim(),
        bill_to_company: formData.bill_to_company.trim(),
        bill_to_email: formData.bill_to_email.trim(),
        bill_to_phone: formData.bill_to_phone.trim(),
        bill_to_address: formData.bill_to_address.trim(),

        items: formData.items.map((item) => ({
          item_name: item.item_name.trim(),
          description: item.description.trim(),
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
        })),
      };

      const response = await fetch(
        `http://localhost:5000/api/invoices/${id}`,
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
          result.message || "Could not update invoice"
        );
      }

      const selectedCustomer = customers.find(
        (customer) =>
          String(customer.customer_id) === formData.customer_id
      );

      setInvoice((previous) => ({
        ...previous,
        ...payload,
        customer_name:
          selectedCustomer?.customer_name || previous.customer_name,
        company_name:
          selectedCustomer?.company_name || previous.company_name,
        subtotal: result.subtotal,
        tax_amount: result.tax_amount,
        total_amount: result.total_amount,
        balance_due: result.balance_due,
        items: payload.items.map((item, index) => ({
          ...item,
          item_id: index + 1,
        })),
      }));

      setSuccess("Invoice updated successfully.");
      setEditing(false);

    } catch (err) {
      setError(err.message || "Unable to update invoice");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="invoice-detail-message">
        Loading invoice...
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="invoice-detail-message">
        <p>{error || "Invoice not found."}</p>

        <button
          className="secondary-button"
          onClick={() => navigate("/invoices")}
        >
          <ArrowLeft size={16} />
          Back to Invoices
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
            WORKSPACE / INVOICES / {invoice.invoice_number}
          </p>

          <h1>
            {editing ? "Edit Invoice" : "Invoice Details"}
          </h1>

          <p className="page-subtitle">
            {invoice.invoice_number}
          </p>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate("/invoices")}
          >
            <ArrowLeft size={16} />
            Back
          </button>

          {!editing ? (
            <>
              <button
                type="button"
                className="secondary-button"
                onClick={downloadPdf}
                disabled={downloading}
              >
                <Download size={16} />
                {downloading ? "Downloading..." : "Download PDF"}
              </button>

              <button
                type="button"
                className="primary-button"
                onClick={() => {
                  setError("");
                  setSuccess("");
                  setEditing(true);
                }}
              >
                <Pencil size={16} />
                Edit Invoice
              </button>
            </>
          ) : (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setEditing(false);
                setError("");
              }}
            >
              <X size={16} />
              Cancel Edit
            </button>
          )}
        </div>
      </header>

      {success && (
        <div className="invoice-detail-success">
          {success}
        </div>
      )}

      {error && (
        <p className="dashboard-error">{error}</p>
      )}

      {editing ? (
        /* Edit Invoice */
        <form
          className="invoice-detail-form"
          onSubmit={handleSave}
        >
          <section className="invoice-detail-card">
            <div className="invoice-detail-heading">
              <Receipt size={20} />
              <div>
                <h2>Invoice Information</h2>
                <p>Update the invoice details.</p>
              </div>
            </div>

            <div className="invoice-detail-grid">
              <div className="invoice-detail-field">
                <label>Customer *</label>
                <select
                  className="invoice-detail-input"
                  value={formData.customer_id}
                  onChange={(e) =>
                    setFormData((previous) => ({
                      ...previous,
                      customer_id: e.target.value,
                    }))
                  }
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

              <div className="invoice-detail-field">
                <label>Invoice Date *</label>
                <input
                  className="invoice-detail-input"
                  type="date"
                  name="invoice_date"
                  value={formData.invoice_date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="invoice-detail-field">
                <label>Due Date</label>
                <input
                  className="invoice-detail-input"
                  type="date"
                  name="due_date"
                  min={formData.invoice_date}
                  value={formData.due_date}
                  onChange={handleChange}
                />
              </div>

              <div className="invoice-detail-field">
                <label>Tax Rate (%)</label>
                <input
                  className="invoice-detail-input"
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
          </section>

          {/* Editable Bill To */}
          <section className="invoice-detail-card">
            <div className="invoice-detail-heading">
              <Receipt size={20} />
              <div>
                <h2>Bill To</h2>
                <p>These details are saved specifically for this invoice.</p>
              </div>
            </div>

            <div className="invoice-detail-grid">
              <div className="invoice-detail-field">
                <label>Customer Name *</label>
                <input
                  className="invoice-detail-input"
                  name="bill_to_name"
                  value={formData.bill_to_name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="invoice-detail-field">
                <label>Company Name</label>
                <input
                  className="invoice-detail-input"
                  name="bill_to_company"
                  value={formData.bill_to_company}
                  onChange={handleChange}
                />
              </div>

              <div className="invoice-detail-field">
                <label>Email</label>
                <input
                  className="invoice-detail-input"
                  type="email"
                  name="bill_to_email"
                  value={formData.bill_to_email}
                  onChange={handleChange}
                />
              </div>

              <div className="invoice-detail-field">
                <label>Phone</label>
                <input
                  className="invoice-detail-input"
                  name="bill_to_phone"
                  value={formData.bill_to_phone}
                  onChange={handleChange}
                />
              </div>

              <div className="invoice-detail-field invoice-detail-address">
                <label>Billing Address</label>
                <textarea
                  className="invoice-detail-input invoice-detail-textarea"
                  name="bill_to_address"
                  rows="3"
                  value={formData.bill_to_address}
                  onChange={handleChange}
                />
              </div>
            </div>
          </section>

          {/* Editable Items */}
          <section className="invoice-detail-card">
            <div className="invoice-detail-heading">
              <Receipt size={20} />
              <div>
                <h2>Invoice Items</h2>
                <p>Edit, add or remove invoice items.</p>
              </div>
            </div>

            {formData.items.map((item) => (
              <div
                className="invoice-edit-item"
                key={item.id}
              >
                <div className="invoice-detail-field">
                  <label>Item Name *</label>
                  <input
                    className="invoice-detail-input"
                    value={item.item_name}
                    onChange={(e) =>
                      handleItemChange(
                        item.id,
                        "item_name",
                        e.target.value
                      )
                    }
                    required
                  />

                  <label>Description</label>
                  <input
                    className="invoice-detail-input"
                    value={item.description}
                    onChange={(e) =>
                      handleItemChange(
                        item.id,
                        "description",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="invoice-detail-field">
                  <label>Quantity *</label>
                  <input
                    className="invoice-detail-input"
                    type="number"
                    min="0.01"
                    step="any"
                    value={item.quantity}
                    onChange={(e) =>
                      handleItemChange(
                        item.id,
                        "quantity",
                        e.target.value
                      )
                    }
                    required
                  />
                </div>

                <div className="invoice-detail-field">
                  <label>Unit Price (₹) *</label>
                  <input
                    className="invoice-detail-input"
                    type="number"
                    min="0"
                    step="any"
                    value={item.unit_price}
                    onChange={(e) =>
                      handleItemChange(
                        item.id,
                        "unit_price",
                        e.target.value
                      )
                    }
                    required
                  />
                </div>

                <button
                  type="button"
                  className="invoice-edit-remove"
                  onClick={() => removeItem(item.id)}
                  title="Remove item"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}

            <button
              type="button"
              className="invoice-detail-add"
              onClick={addItem}
            >
              <Plus size={16} />
              Add Item
            </button>
          </section>

          {/* Payment and totals */}
          <section className="invoice-detail-card">
            <div className="invoice-detail-grid">
              <div className="invoice-detail-field">
                <label>Payment Received (₹)</label>
                <input
                  className="invoice-detail-input"
                  type="number"
                  min="0"
                  step="0.01"
                  name="payment_received"
                  value={formData.payment_received}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="invoice-detail-field">
                <label>Payment Mode</label>
                <select
                  className="invoice-detail-input"
                  name="payment_mode"
                  value={formData.payment_mode}
                  onChange={handleChange}
                >
                  <option value="">Select payment mode</option>
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div className="invoice-detail-field invoice-detail-address">
                <label>Notes</label>
                <textarea
                  className="invoice-detail-input invoice-detail-textarea"
                  name="notes"
                  rows="3"
                  value={formData.notes}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="invoice-detail-totals">
              <div>
                <span>Subtotal</span>
                <strong>{money(subtotal)}</strong>
              </div>

              <div>
                <span>Tax ({formData.tax_rate || 0}%)</span>
                <strong>{money(taxAmount)}</strong>
              </div>

              <div>
                <span>Total Amount</span>
                <strong>{money(totalAmount)}</strong>
              </div>

              <div>
                <span>Payment Received</span>
                <strong>{money(paymentReceived)}</strong>
              </div>

              <div className="invoice-detail-balance">
                <span>Balance Due</span>
                <strong>{money(balanceDue)}</strong>
              </div>
            </div>
          </section>

          <div className="invoice-detail-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setEditing(false)}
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
        /* View Invoice */
        <>
          <section className="invoice-detail-card">
            <div className="invoice-detail-top">
              <div>
                <span className="invoice-detail-label">
                  INVOICE NUMBER
                </span>
                <h2>{invoice.invoice_number}</h2>
              </div>

              <span
                className={`invoice-status-badge ${
                  invoice.status?.toLowerCase()
                }`}
              >
                {invoice.status}
              </span>
            </div>

            <div className="invoice-detail-grid">
              <div>
                <span className="invoice-detail-label">
                  INVOICE DATE
                </span>
                <strong>{displayDate(invoice.invoice_date)}</strong>
              </div>

              <div>
                <span className="invoice-detail-label">
                  DUE DATE
                </span>
                <strong>{displayDate(invoice.due_date)}</strong>
              </div>

              <div>
                <span className="invoice-detail-label">
                  CUSTOMER
                </span>
                <strong>{invoice.customer_name}</strong>
                <small>{invoice.company_name || "—"}</small>
              </div>

              <div>
                <span className="invoice-detail-label">
                  LINKED QUOTATION
                </span>
                <strong>
                  {invoice.quotation_id
                    ? `Quotation #${invoice.quotation_id}`
                    : "Standalone Invoice"}
                </strong>
              </div>

              <div>
                <span className="invoice-detail-label">
                  CREATED BY
                </span>
                <strong>{invoice.created_by_name || "—"}</strong>
              </div>
            </div>
          </section>

          <section className="invoice-detail-card">
            <div className="invoice-detail-heading">
              <Receipt size={20} />
              <div>
                <h2>Bill To</h2>
                <p>Billing information saved on this invoice.</p>
              </div>
            </div>

            <div className="invoice-bill-to">
              <strong>{invoice.bill_to_name}</strong>
              <span>{invoice.bill_to_company}</span>
              <span>{invoice.bill_to_email}</span>
              <span>{invoice.bill_to_phone}</span>
              <span>{invoice.bill_to_address}</span>
            </div>
          </section>

          <section className="invoice-detail-card">
            <div className="invoice-detail-heading">
              <Receipt size={20} />
              <div>
                <h2>Invoice Items</h2>
                <p>Products and services included in this invoice.</p>
              </div>
            </div>

            <div className="invoice-detail-table">
              <div className="invoice-detail-table-head">
                <span>ITEM</span>
                <span>QUANTITY</span>
                <span>UNIT PRICE</span>
                <span>AMOUNT</span>
              </div>

              {(invoice.items || []).map((item) => (
                <div
                  className="invoice-detail-table-row"
                  key={item.item_id}
                >
                  <div>
                    <strong>{item.item_name}</strong>
                    {item.description && (
                      <small>{item.description}</small>
                    )}
                  </div>

                  <span>{item.quantity}</span>
                  <span>{money(item.unit_price)}</span>
                  <strong>{money(item.amount)}</strong>
                </div>
              ))}
            </div>

            <div className="invoice-detail-totals">
              <div>
                <span>Subtotal</span>
                <strong>{money(invoice.subtotal)}</strong>
              </div>

              <div>
                <span>Tax ({invoice.tax_rate}%)</span>
                <strong>{money(invoice.tax_amount)}</strong>
              </div>

              <div>
                <span>Total Amount</span>
                <strong>{money(invoice.total_amount)}</strong>
              </div>

              <div>
                <span>Payment Received</span>
                <strong>{money(invoice.payment_received)}</strong>
              </div>

              <div className="invoice-detail-balance">
                <span>Balance Due</span>
                <strong>
                  {money(invoice.balance_due)}
                </strong>
              </div>
            </div>

            <div className="invoice-detail-payment-status">
              Payment Status:{" "}
              <strong>
                {Number(invoice.payment_received) >=
                Number(invoice.total_amount)
                  ? "Paid"
                  : Number(invoice.payment_received) > 0
                    ? "Partially Paid"
                    : "Unpaid"}
              </strong>
            </div>
          </section>

          {invoice.payment_mode && (
            <section className="invoice-detail-card">
              <h2>Payment Details</h2>
              <p className="invoice-detail-notes-text">
                Payment Mode: {invoice.payment_mode}
              </p>
            </section>
          )}

          {invoice.notes && (
            <section className="invoice-detail-card">
              <h2>Notes</h2>
              <p className="invoice-detail-notes-text">
                {invoice.notes}
              </p>
            </section>
          )}
        </>
      )}

      <footer className="dashboard-footer">
        <span>Quotation Management System</span>
        <span>Invoice details</span>
      </footer>
    </>
  );
}

export default InvoiceDetails;
