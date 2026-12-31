import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, AlertCircle } from "lucide-react";
import ExcelUploadButton from "../components/ExcelUploadButton";
import { useSearchProducts } from "../hooks/useCatalog";
import { parseExcelFile } from "../utils/excelParser";

export default function ProductCatalogPage({ onNotify }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const navigate = useNavigate();

  const productCatalogMutation = useSearchProducts({});
  const debounceTimer = useRef(null);

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchQuery(value);

    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      if (value.trim()) {
        productCatalogMutation.mutate(value.trim());
      }
    }, 500);
  };

  const handleClearSearch = () => {
    clearTimeout(debounceTimer.current);
    setSearchQuery("");
  };

  const handleFileSelect = async (file) => {
    setUploadError("");
    setIsParsing(true);
    try {
      const parsed = await parseExcelFile(file);
      onNotify?.({
        type: "success",
        message: `Loaded "${parsed.fileName}" (${parsed.rows.length} rows).`,
      });
      navigate("/uploaded-data", { state: { uploadData: parsed } });
    } catch (err) {
      const msg = err?.message || "Failed to read Excel file.";
      setUploadError(msg);
      onNotify?.({ type: "error", message: msg });
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <section>
      <div className="dk-page-header">
        <h1 className="dk-page-title">Product Catalog</h1>
        <p className="dk-page-subtitle">
          Search existing catalog parts or upload an Excel spreadsheet to import and review product records.
        </p>
      </div>

      {/* Top-left Search Bar with Excel Upload Button directly beside it */}
      <div className="dk-toolbar">
        <div className="dk-toolbar-left">
          <div className="dk-search-wrap">
            <Search size={16} className="dk-search-icon" />
            <input
              type="text"
              className="dk-search-input"
              placeholder="Search part number, description, or manufacturer..."
              value={searchQuery}
              onChange={handleSearch}
              aria-label="Search products"
            />
            {searchQuery && (
              <button
                type="button"
                className="dk-search-clear"
                onClick={handleClearSearch}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <ExcelUploadButton onFileSelect={handleFileSelect} isUploading={isParsing} />
        </div>

        <div className="dk-toolbar-meta">0 products loaded</div>
      </div>

      {uploadError && (
        <div className="dk-banner dk-banner-error" role="alert">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <AlertCircle size={16} />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            className="dk-search-clear"
            onClick={() => setUploadError("")}
            style={{ position: "static" }}
            aria-label="Dismiss error"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Intentionally Empty Catalog State */}
      <div className="dk-card">
        <div className="dk-empty-state">
          <div className="dk-empty-icon">
            <Search size={28} />
          </div>
          <h2 className="dk-empty-title">Search with any key word to see the data</h2>
          <p className="dk-empty-desc">
            {searchQuery
              ? `No records matched "${searchQuery}". Upload an Excel sheet or search another keyword.`
              : "Start typing in the search box to see part details"}
          </p>
          <ExcelUploadButton
            onFileSelect={handleFileSelect}
            isUploading={isParsing}
            label="Upload Excel File"
          />
        </div>
      </div>
    </section>
  );
}
