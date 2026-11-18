
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Receipt,
  Download,
  CheckCircle2,
} from "lucide-react";

import "./NewInvoice.css";

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

const emptyBillTo = {
  name: "",
  company: "",
  email: "",
  phone: "",
  address: "",
};

function NewInvoice() {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [quotationLoadError, setQuotationLoadError] = useState("");

  const [customerId, setCustomerId] = useState("");
  const [quotationId, setQuotationId] = useState("");

  const [invoiceDate, setInvoiceDate] = useState(getToday());
  const [dueDate, setDueDate] = useState("");

  const [billTo, setBillTo] = useState(emptyBillTo);

  const [items, setItems] = useState([
    {
      id: 1,
      item_name: "",
      description: "",
      quantity: "1",
      unit_price: "0",
    },
  ]);

  const [nextItemId, setNextItemId] = useState(2);
  const [taxRate, setTaxRate] = useState("0");

  const [paymentReceived, setPaymentReceived] = useState("0");
  const [paymentMode, setPaymentMode] = useState("");
  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const [error, setError] = useState("");
  const [createdInvoice, setCreatedInvoice] = useState(null);

  // Fetch customers and quotations
  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const [customerResponse, quotationResponse] =
          await Promise.all([
            fetch("http://localhost:5000/api/customers", {
              headers: {
                Authorization: `Bearer ${token}`,
              },
              signal: controller.signal,
            }),

            fetch("http://localhost:5000/api/quotations", {
              headers: {
                Authorization: `Bearer ${token}`,
              },
              signal: controller.signal,
            }),
          ]);

        if (
          customerResponse.status === 401 ||
          customerResponse.status === 403 ||
          quotationResponse.status === 401 ||
          quotationResponse.status === 403
        ) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login", { replace: true });
          return;
        }

        const customerResult = await customerResponse.json();
        const quotationResult = await quotationResponse.json();

        if (!customerResponse.ok || !customerResult.success) {
          throw new Error(
            customerResult.message || "Could not load customers"
          );
        }

        setCustomers(customerResult.data || []);

        if (quotationResponse.ok && quotationResult.success) {
          setQuotations(quotationResult.data || []);
        } else {
          setQuotationLoadError(
            quotationResult.message ||
            "Existing quotations could not be loaded"
          );
        }

      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load invoice details");
        }
      } finally {
        if (!controller.signal.aborted) {
          setCustomerLoading(false);
        }
      }
    };

    fetchData();

    return () => controller.abort();
  }, [navigate]);

  // Currency formatting
  const formatCurrency = (amount) => {
    return Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    });
  };

  // Select customer and prefill Bill To information
  const handleCustomerChange = (e) => {
    const id = e.target.value;

    setCustomerId(id);

    // Remove any previously linked quotation
    setQuotationId("");

    const customer = customers.find(
      (item) => String(item.customer_id) === id
    );

    if (!customer) {
      setBillTo(emptyBillTo);
      return;
    }

    setBillTo({
      name: customer.customer_name || "",
      company: customer.company_name || "",
      email: customer.email || "",
      phone: customer.phone || "",
      address: customer.address || "",
    });
  };

  // Edit Bill To information
  const handleBillToChange = (e) => {
    const { name, value } = e.target;

    setBillTo((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Import an existing quotation
  const handleQuotationChange = async (e) => {
    const id = e.target.value;

    setQuotationId(id);
    setError("");

    if (!id) return;

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:5000/api/quotations/${id}`,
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

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Could not load quotation"
        );
      }

      const quotation = result.data;

      // Import quotation items
      const importedItems = (quotation.items || []).map(
        (item, index) => ({
          id: index + 1,
          item_name: item.item_name || "",
          description: item.description || "",
          quantity: String(item.quantity),
          unit_price: String(item.unit_price),
        })
      );

      if (importedItems.length > 0) {
        setItems(importedItems);
        setNextItemId(importedItems.length + 1);
      }

      // Import quotation tax rate
      setTaxRate(String(quotation.tax_rate ?? 0));

    } catch (err) {
      setError(err.message || "Unable to import quotation");
      setQuotationId("");
    }
  };

  // Only show quotations belonging to selected customer
  const customerQuotations = quotations.filter(
    (quotation) =>
      String(quotation.customer_id) === String(customerId)
  );

  // Calculate totals
  const subtotal = Number(
    items.reduce((total, item) => {
      return (
        total +
        Number(item.quantity || 0) *
        Number(item.unit_price || 0)
      );
    }, 0).toFixed(2)
  );

  const taxAmount = Number(
    (subtotal * Number(taxRate || 0) / 100).toFixed(2)
  );

  const totalAmount = Number(
    (subtotal + taxAmount).toFixed(2)
  );

  const receivedAmount = Number(paymentReceived || 0);

  const balanceDue = Number(
    (totalAmount - receivedAmount).toFixed(2)
  );

  // Update item information
  const handleItemChange = (id, field, value) => {
    setItems((previousItems) =>
      previousItems.map((item) =>
        item.id === id
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  // Add another item
  const addItem = () => {
    setItems((previousItems) => [
      ...previousItems,
      {
        id: nextItemId,
        item_name: "",
        description: "",
        quantity: "1",
        unit_price: "0",
      },
    ]);

    setNextItemId((previous) => previous + 1);
  };

  // Remove item
  const removeItem = (id) => {
    if (items.length === 1) {
      setError("At least one invoice item is required.");
      return;
    }

    setItems((previousItems) =>
      previousItems.filter((item) => item.id !== id)
    );

    setError("");
  };

  // Create invoice
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!customerId) {
      setError("Please select a customer.");
      return;
    }

    if (!billTo.name.trim()) {
      setError("Bill To customer name is required.");
      return;
    }

    if (dueDate && dueDate < invoiceDate) {
      setError("Due date cannot be before the invoice date.");
      return;
    }

    const tax = Number(taxRate);

    if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
      setError("Tax rate must be between 0 and 100.");
      return;
    }

    const received = Number(paymentReceived);

    if (!Number.isFinite(received) || received < 0) {
      setError("Enter a valid payment received amount.");
      return;
    }

    if (received > totalAmount) {
      setError("Payment received cannot exceed the invoice total.");
      return;
    }

    const invalidItem = items.some((item) => {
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
      setError(
        "Please enter a valid item name, quantity and unit price for every row."
      );
      return;
    }

    try {
      setSaving(true);

      const token = localStorage.getItem("token");

      const invoiceData = {
        customer_id: Number(customerId),
        quotation_id: quotationId ? Number(quotationId) : null,

        invoice_date: invoiceDate,
        due_date: dueDate || null,

        tax_rate: tax,
        payment_received: received,
        payment_mode: paymentMode || null,

        notes: notes.trim(),

        bill_to_name: billTo.name.trim(),
        bill_to_company: billTo.company.trim(),
        bill_to_email: billTo.email.trim(),
        bill_to_phone: billTo.phone.trim(),
        bill_to_address: billTo.address.trim(),

        items: items.map((item) => ({
          item_name: item.item_name.trim(),
          description: item.description.trim(),
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
        })),
      };

      const response = await fetch(
        "http://localhost:5000/api/invoices",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(invoiceData),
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
          result.message || "Could not create invoice"
        );
      }

      setCreatedInvoice({
        invoice_id: result.invoice_id,
        invoice_number: result.invoice_number,
      });

    } catch (err) {
      setError(err.message || "Unable to create invoice");
    } finally {
      setSaving(false);
    }
  };

  // Download newly created invoice PDF
  const downloadCreatedPdf = async () => {
    if (!createdInvoice) return;

    try {
      setDownloadingPdf(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:5000/api/invoices/${createdInvoice.invoice_id}/pdf`,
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
      link.download = `${createdInvoice.invoice_number}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(fileUrl);

    } catch (err) {
      setError(err.message || "Invoice PDF download failed");
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Reset form for another invoice
  const resetForm = () => {
    setCustomerId("");
    setQuotationId("");

    setInvoiceDate(getToday());
    setDueDate("");

    setBillTo(emptyBillTo);

    setItems([
      {
        id: 1,
        item_name: "",
        description: "",
        quantity: "1",
        unit_price: "0",
      },
    ]);

    setNextItemId(2);
    setTaxRate("0");
    setPaymentReceived("0");
    setPaymentMode("");
    setNotes("");

    setError("");
    setCreatedInvoice(null);
  };

  return (
    <>
      {/* Page Header */}
      <header className="topbar">
        <div className="page-heading">
          <p className="breadcrumb">
            WORKSPACE / INVOICES / NEW
          </p>

          <h1>New Invoice</h1>

          <p className="page-subtitle">
            Create an invoice for your customer.
          </p>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate("/invoices")}
          >
            <ArrowLeft size={16} />
            Back to Invoices
          </button>
        </div>
      </header>

      {/* Error Message */}
      {error && (
        <p className="dashboard-error invoice-form-error">
          {error}
        </p>
      )}

      {/* Successful Creation */}
      {createdInvoice ? (
        <section className="invoice-created-card">
          <div className="invoice-created-icon">
            <CheckCircle2 size={32} />
          </div>

          <h2>Invoice Created Successfully!</h2>

          <p>Your invoice has been saved to the database.</p>

          <div className="invoice-created-number">
            {createdInvoice.invoice_number}
          </div>

          <div className="invoice-created-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate("/invoices")}
            >
              View All Invoices
            </button>

            <button
              type="button"
              className="primary-button"
              onClick={downloadCreatedPdf}
              disabled={downloadingPdf}
            >
              <Download size={17} />
              {downloadingPdf ? "Downloading..." : "Download PDF"}
            </button>

            <button
              type="button"
              className="invoice-create-another"
              onClick={resetForm}
            >
              Create Another Invoice
            </button>
          </div>
        </section>
      ) : (
        <form
          className="new-invoice-form"
          onSubmit={handleSubmit}
        >

          {/* Invoice Details */}
          <section className="invoice-form-card">
            <div className="invoice-form-heading">
              <div className="invoice-form-icon">
                <Receipt size={19} />
              </div>

              <div>
                <h2>Invoice Details</h2>
                <p>Select your customer and invoice dates.</p>
              </div>
            </div>

            <div className="invoice-form-grid">

              <div className="invoice-field">
                <label htmlFor="invoiceCustomer">
                  Customer *
                </label>

                <select
                  id="invoiceCustomer"
                  className="invoice-input"
                  value={customerId}
                  onChange={handleCustomerChange}
                  required
                  disabled={customerLoading}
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

                {customers.length === 0 && !customerLoading && (
                  <small className="invoice-field-hint">
                    Add a customer before creating an invoice.
                  </small>
                )}
              </div>

              <div className="invoice-field">
                <label htmlFor="quotationLink">
                  Link Existing Quotation (Optional)
                </label>

                <select
                  id="quotationLink"
                  className="invoice-input"
                  value={quotationId}
                  onChange={handleQuotationChange}
                  disabled={!customerId}
                >
                  <option value="">Standalone Invoice</option>

                  {customerQuotations.map((quotation) => (
                    <option
                      key={quotation.quotation_id}
                      value={quotation.quotation_id}
                    >
                      {quotation.quotation_number}
                    </option>
                  ))}
                </select>

                {quotationLoadError && (
                  <small className="invoice-field-hint">
                    {quotationLoadError}. Standalone invoices are still available.
                  </small>
                )}
              </div>

              <div className="invoice-field">
                <label htmlFor="invoiceDate">
                  Invoice Date *
                </label>

                <input
                  id="invoiceDate"
                  type="date"
                  className="invoice-input"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  required
                />
              </div>

              <div className="invoice-field">
                <label htmlFor="dueDate">
                  Due Date
                </label>

                <input
                  id="dueDate"
                  type="date"
                  className="invoice-input"
                  min={invoiceDate}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

            </div>
          </section>

          {/* Bill To */}
          <section className="invoice-form-card">
            <div className="invoice-form-heading">
              <div className="invoice-form-icon">
                <Receipt size={19} />
              </div>

              <div>
                <h2>Bill To</h2>
                <p>
                  Customer details are prefilled. You can edit them for this invoice.
                </p>
              </div>
            </div>

            <div className="invoice-form-grid">

              <div className="invoice-field">
                <label htmlFor="billName">
                  Customer Name *
                </label>

                <input
                  id="billName"
                  name="name"
                  type="text"
                  className="invoice-input"
                  placeholder="Customer name"
                  value={billTo.name}
                  onChange={handleBillToChange}
                  required
                />
              </div>

              <div className="invoice-field">
                <label htmlFor="billCompany">
                  Company Name
                </label>

                <input
                  id="billCompany"
                  name="company"
                  type="text"
                  className="invoice-input"
                  placeholder="Company name"
                  value={billTo.company}
                  onChange={handleBillToChange}
                />
              </div>

              <div className="invoice-field">
                <label htmlFor="billEmail">
                  Email Address
                </label>

                <input
                  id="billEmail"
                  name="email"
                  type="email"
                  className="invoice-input"
                  placeholder="Email address"
                  value={billTo.email}
                  onChange={handleBillToChange}
                />
              </div>

              <div className="invoice-field">
                <label htmlFor="billPhone">
                  Phone Number
                </label>

                <input
                  id="billPhone"
                  name="phone"
                  type="tel"
                  className="invoice-input"
                  placeholder="Phone number"
                  value={billTo.phone}
                  onChange={handleBillToChange}
                />
              </div>

              <div className="invoice-field invoice-address-field">
                <label htmlFor="billAddress">
                  Billing Address
                </label>

                <textarea
                  id="billAddress"
                  name="address"
                  className="invoice-input invoice-textarea"
                  placeholder="Billing address"
                  rows="3"
                  value={billTo.address}
                  onChange={handleBillToChange}
                />
              </div>

            </div>
          </section>

          {/* Invoice Items */}
          <section className="invoice-form-card">
            <div className="invoice-form-heading">
              <div className="invoice-form-icon">
                <Receipt size={19} />
              </div>

              <div>
                <h2>Invoice Items</h2>
                <p>
                  Add products or services included in this invoice.
                </p>
              </div>
            </div>

            {quotationId && (
              <p className="invoice-import-notice">
                Items and tax rate have been imported from the selected quotation.
                You can still edit them.
              </p>
            )}

            <div className="invoice-items-list">

              <div className="invoice-item-header">
                <span>ITEM DETAILS</span>
                <span>QUANTITY</span>
                <span>UNIT PRICE (₹)</span>
                <span>AMOUNT (₹)</span>
                <span></span>
              </div>

              {items.map((item) => {
                const amount =
                  Number(item.quantity || 0) *
                  Number(item.unit_price || 0);

                return (
                  <div
                    className="invoice-item-row"
                    key={item.id}
                  >
                    <div className="invoice-item-details">
                      <input
                        type="text"
                        className="invoice-input"
                        placeholder="Item or service name"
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

                      <input
                        type="text"
                        className="invoice-input invoice-item-description"
                        placeholder="Description (optional)"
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

                    <input
                      type="number"
                      className="invoice-input"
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

                    <input
                      type="number"
                      className="invoice-input"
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

                    <strong className="invoice-item-amount">
                      {formatCurrency(amount)}
                    </strong>

                    <button
                      type="button"
                      className="invoice-remove-item"
                      onClick={() => removeItem(item.id)}
                      title="Remove item"
                      aria-label="Remove item"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                );
              })}

            </div>

            <button
              type="button"
              className="invoice-add-item"
              onClick={addItem}
            >
              <Plus size={17} />
              Add Another Item
            </button>
          </section>

          {/* Notes and Summary */}
          <div className="invoice-bottom-grid">

            <section className="invoice-form-card">
              <div className="invoice-form-heading">
                <div>
                  <h2>Additional Notes</h2>
                  <p>Include payment terms or other information.</p>
                </div>
              </div>

              <textarea
                className="invoice-input invoice-notes"
                rows="5"
                placeholder="Enter invoice notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </section>

            <section className="invoice-form-card invoice-summary">
              <h2>Invoice Summary</h2>

              <div className="invoice-field">
                <label htmlFor="invoiceTax">
                  Tax Rate (%)
                </label>

                <input
                  id="invoiceTax"
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  className="invoice-input"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  required
                />
              </div>

              <div className="invoice-summary-line">
                <span>Subtotal</span>
                <strong>{formatCurrency(subtotal)}</strong>
              </div>

              <div className="invoice-summary-line">
                <span>Tax ({taxRate || 0}%)</span>
                <strong>{formatCurrency(taxAmount)}</strong>
              </div>

              <div className="invoice-summary-total">
                <span>Total Amount</span>
                <strong>{formatCurrency(totalAmount)}</strong>
              </div>

              <div className="invoice-payment-divider" />

              <h3>Payment Details</h3>

              <div className="invoice-field">
                <label htmlFor="paymentReceived">
                  Payment Received (₹)
                </label>

                <input
                  id="paymentReceived"
                  type="number"
                  min="0"
                  step="0.01"
                  max={totalAmount}
                  className="invoice-input"
                  value={paymentReceived}
                  onChange={(e) => setPaymentReceived(e.target.value)}
                  required
                />
              </div>

              <div className="invoice-field">
                <label htmlFor="paymentMode">
                  Payment Mode
                </label>

                <select
                  id="paymentMode"
                  className="invoice-input"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                >
                  <option value="">Select payment mode</option>
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div className="invoice-summary-line">
                <span>Payment Received</span>
                <strong>{formatCurrency(receivedAmount)}</strong>
              </div>

              <div className="invoice-balance">
                <span>Balance Due</span>
                <strong>{formatCurrency(balanceDue)}</strong>
              </div>

              <div className="invoice-payment-status">
                Payment Status:{" "}
                <strong>
                  {receivedAmount >= totalAmount
                    ? "Paid"
                    : receivedAmount > 0
                      ? "Partially Paid"
                      : "Unpaid"}
                </strong>
              </div>
            </section>

          </div>

          {/* Form Actions */}
          <div className="invoice-form-actions">

            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate("/invoices")}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="primary-button"
              disabled={saving || customerLoading || customers.length === 0}
            >
              <Save size={17} />
              {saving ? "Creating Invoice..." : "Create Invoice"}
            </button>

          </div>

        </form>
      )}

      <footer className="dashboard-footer">
        <span>Quotation Management System</span>
        <span>Invoice creation</span>
      </footer>
    </>
  );
}

export default NewInvoice;
