import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Header from "./components/Header";
import StatusToast from "./components/StatusToast";
import ProductCatalogPage from "./pages/ProductCatalogPage";
import UploadedDataPage from "./pages/UploadedDataPage";
import CartPage from "./pages/CartPage";

export default function App() {
  const location = useLocation();
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const currentPageLabel = location.pathname === "/uploaded-data" ? "Uploaded Excel Data" : "Product Catalog";

  return (
    <div className="dk-app">
      <Header currentPageLabel={currentPageLabel} />
      <main className="dk-main">
        <Routes>
          <Route path="/" element={<ProductCatalogPage onNotify={setToast} />} />
          <Route path="/uploaded-data" element={<UploadedDataPage onNotify={setToast} />} />
          <Route path="/cart" element={<CartPage onNotify={setToast} />} />
        </Routes>
      </main>
      <StatusToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
