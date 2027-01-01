import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { clearUploadedExcel } from "../utils/excelParser";

const CART_STORAGE_KEY = "cartItems";
const BACKORDER_THRESHOLD = 5;

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCartToStorage(items) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.warn("Could not save cart to localStorage:", err);
  }
}

export default function CartPage({ onNotify }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [cartItems, setCartItems] = useState(
    () => location.state?.cartItems || loadCartFromStorage()
  );
  const [orderPlaced, setOrderPlaced] = useState(null);

  const updateCart = (nextItems) => {
    setCartItems(nextItems);
    saveCartToStorage(nextItems);
  };

  const handleIncrement = (id) => {
    updateCart(
      cartItems.map((item) =>
        item.id === id ? { ...item, quantity: item.quantity + 1 } : item
      )
    );
  };

  const handleDecrement = (id) => {
    updateCart(
      cartItems.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(1, item.quantity - 1) }
          : item
      )
    );
  };

  const handleRemove = (id) => {
    updateCart(cartItems.filter((item) => item.id !== id));
    onNotify?.({ type: "success", message: "Item removed from cart." });
  };

  const handleClearCart = () => {
    updateCart([]);
    onNotify?.({ type: "success", message: "Cart cleared." });
  };

  const totalQuantity = useMemo(
    () => cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    [cartItems]
  );

  const backOrderCount = useMemo(
    () => cartItems.filter((item) => item.quantity < BACKORDER_THRESHOLD).length,
    [cartItems]
  );

  const handlePlaceOrder = () => {
    const summary = {
      itemCount: cartItems.length,
      totalQuantity,
    };

    // Clear uploaded Excel data and cart items from localStorage
    clearUploadedExcel();
    localStorage.removeItem(CART_STORAGE_KEY);
    setCartItems([]);
    setOrderPlaced(summary);
  };

  const handleCloseDialog = () => {
    setOrderPlaced(null);
    navigate("/", { replace: true });
  };

  const orderDialog = orderPlaced && (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-success-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        backgroundColor: "rgba(26, 31, 36, 0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        className="dk-card"
        style={{
          width: "100%",
          maxWidth: 420,
          padding: "28px 24px",
          textAlign: "center",
          boxShadow: "0 12px 32px rgba(16, 24, 40, 0.2)",
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            backgroundColor: "var(--dk-success-bg)",
            border: "1px solid #badbcc",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
          }}
        >
          <CheckCircle2 size={28} color="#157347" />
        </div>
        <h2
          id="order-success-title"
          style={{ margin: "0 0 8px", fontSize: 19, fontWeight: 700, color: "var(--dk-text)" }}
        >
          Order Placed Successfully
        </h2>
        <p
          style={{
            margin: "0 0 22px",
            fontSize: 13.5,
            lineHeight: 1.5,
            color: "var(--dk-text-muted)",
          }}
        >
          Your order for <strong>{orderPlaced.itemCount}</strong> item
          {orderPlaced.itemCount > 1 ? "s" : ""} (total qty:{" "}
          <strong>{orderPlaced.totalQuantity.toLocaleString()}</strong>) has been placed.
          The uploaded Excel data has been cleared from local storage.
        </p>
        <button
          type="button"
          className="dk-btn dk-btn-primary"
          onClick={handleCloseDialog}
          style={{ width: "100%" }}
        >
          Back to Product Catalog
        </button>
      </div>
    </div>
  );

  if (cartItems.length === 0 && !orderPlaced) {
    return (
      <section>
        <div className="dk-page-header">
          <h1 className="dk-page-title">Cart</h1>
          <p className="dk-page-subtitle">Review selected parts and adjust order quantities.</p>
        </div>

        <div className="dk-card">
          <div className="dk-empty-state">
            <div className="dk-empty-icon">
              <ShoppingCart size={26} />
            </div>
            <h2 className="dk-empty-title">Your cart is empty</h2>
            <p className="dk-empty-desc">
              Select rows from the Uploaded Excel Data page and click Add to Cart to review them here.
            </p>
            <button
              type="button"
              className="dk-btn dk-btn-primary"
              onClick={() => navigate("/uploaded-data")}
            >
              <ArrowLeft size={15} />
              <span>Go to Uploaded Excel Data</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div
        className="dk-page-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <h1 className="dk-page-title">Cart</h1>
          <p className="dk-page-subtitle">
            Adjust item quantities below. Items with quantity less than {BACKORDER_THRESHOLD} are marked as{" "}
            <strong>Back Order</strong>.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="dk-btn dk-btn-secondary"
            onClick={() => navigate("/uploaded-data")}
          >
            <ArrowLeft size={15} />
            <span>Back to Excel Data</span>
          </button>
          <button type="button" className="dk-btn dk-btn-secondary" onClick={handleClearCart}>
            <Trash2 size={15} />
            <span>Clear Cart</span>
          </button>
          <button type="button" className="dk-btn dk-btn-primary" onClick={handlePlaceOrder}>
            <CheckCircle2 size={16} />
            <span>Place Order</span>
          </button>
        </div>
      </div>

      <div className="dk-meta-strip">
        <div className="dk-meta-card">
          <div className="dk-meta-label">Unique Items</div>
          <div className="dk-meta-value mono">{cartItems.length}</div>
        </div>
        <div className="dk-meta-card">
          <div className="dk-meta-label">Total Quantity</div>
          <div className="dk-meta-value mono">{totalQuantity.toLocaleString()}</div>
        </div>
        <div className="dk-meta-card">
          <div className="dk-meta-label">Back Order Items</div>
          <div
            className="dk-meta-value mono"
            style={{ color: backOrderCount > 0 ? "#b45309" : "var(--dk-success)" }}
          >
            {backOrderCount}
          </div>
        </div>
      </div>

      <div className="dk-card">
        <div className="dk-table-wrap">
          <table className="dk-table">
            <thead>
              <tr>
                <th className="dk-row-index">#</th>
                <th style={{ cursor: "default" }}>Part Code</th>
                <th style={{ cursor: "default" }}>Part Name</th>
                <th style={{ cursor: "default" }}>Status</th>
                <th style={{ cursor: "default", textAlign: "center" }}>Quantity</th>
                <th style={{ cursor: "default", textAlign: "center", width: 80 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {cartItems.map((item, idx) => {
                const isBackOrder = item.quantity < BACKORDER_THRESHOLD;
                return (
                  <tr key={item.id}>
                    <td className="dk-row-index">{idx + 1}</td>
                    <td style={{ fontFamily: "var(--font-mono)", fontWeight: 500 }}>
                      {item.partCode || "—"}
                    </td>
                    <td>{item.partName || "—"}</td>
                    <td>
                      {isBackOrder ? (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            fontSize: 12,
                            fontWeight: 600,
                            color: "#92400e",
                            backgroundColor: "#fef3c7",
                            border: "1px solid #fcd34d",
                            padding: "3px 8px",
                            borderRadius: 999,
                            whiteSpace: "nowrap",
                          }}
                        >
                          <AlertTriangle size={12} />
                          Back Order
                        </span>
                      ) : (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            fontSize: 12,
                            fontWeight: 600,
                            color: "var(--dk-success)",
                            backgroundColor: "var(--dk-success-bg)",
                            border: "1px solid #badbcc",
                            padding: "3px 8px",
                            borderRadius: 999,
                            whiteSpace: "nowrap",
                          }}
                        >
                          In Stock
                        </span>
                      )}
                    </td>
                    <td>
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 8,
                          width: "100%",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleDecrement(item.id)}
                          disabled={item.quantity <= 1}
                          aria-label={`Decrease quantity for ${item.partCode || item.partName}`}
                          style={{
                            width: 30,
                            height: 30,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            border: "1px solid var(--dk-border)",
                            borderRadius: 4,
                            background: "#fff",
                            cursor: item.quantity <= 1 ? "not-allowed" : "pointer",
                            opacity: item.quantity <= 1 ? 0.45 : 1,
                          }}
                        >
                          <Minus size={14} />
                        </button>
                        <span
                          style={{
                            minWidth: 34,
                            textAlign: "center",
                            fontFamily: "var(--font-mono)",
                            fontWeight: 600,
                            fontSize: 13.5,
                          }}
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleIncrement(item.id)}
                          aria-label={`Increase quantity for ${item.partCode || item.partName}`}
                          style={{
                            width: 30,
                            height: 30,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            border: "1px solid var(--dk-border)",
                            borderRadius: 4,
                            background: "#fff",
                            cursor: "pointer",
                          }}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        aria-label={`Remove ${item.partCode || item.partName}`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          padding: 6,
                          border: "1px solid transparent",
                          borderRadius: 4,
                          background: "transparent",
                          color: "var(--dk-text-muted)",
                          cursor: "pointer",
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {orderDialog}
    </section>
  );
}
