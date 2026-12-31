import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpDown, FileSpreadsheet, Search, Trash2, X } from "lucide-react";
import ExcelUploadButton from "../components/ExcelUploadButton";
import { clearUploadedExcel, loadUploadedExcel, parseExcelFile } from "../utils/excelParser";

const COLUMNS = [
  { key: "partCode", label: "Part Code" },
  { key: "partName", label: "Part Name" },
  { key: "quantity", label: "Quantity" },
];

export default function UploadedDataPage({ onNotify }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [uploadData, setUploadData] = useState(() => location.state?.uploadData || loadUploadedExcel() || null);
  const [filterText, setFilterText] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [isParsing, setIsParsing] = useState(false);

  const handleFileSelect = async (file) => {
    setIsParsing(true);
    try {
      const parsed = await parseExcelFile(file);
      setUploadData(parsed);
      setFilterText("");
      setSortConfig({ key: null, direction: "asc" });
      onNotify?.({
        type: "success",
        message: `Loaded "${parsed.fileName}" (${parsed.rows.length} rows).`,
      });
    } catch (err) {
      onNotify?.({
        type: "error",
        message: err?.message || "Failed to read Excel file.",
      });
    } finally {
      setIsParsing(false);
    }
  };

  const filteredAndSortedRows = useMemo(() => {
    const rows = uploadData?.rows || [];
    const q = filterText.trim().toLowerCase();

    let result = q
      ? rows.filter((row) =>
          COLUMNS.some(({ key }) =>
            String(row[key] ?? "")
              .toLowerCase()
              .includes(q),
          ),
        )
      : [...rows];

    if (sortConfig.key) {
      result.sort((a, b) => {
        const valA = a[sortConfig.key] ?? "";
        const valB = b[sortConfig.key] ?? "";

        if (sortConfig.key === "quantity") {
          const numA = Number(String(valA).replace(/,/g, ""));
          const numB = Number(String(valB).replace(/,/g, ""));
          if (Number.isFinite(numA) && Number.isFinite(numB) && valA !== "" && valB !== "") {
            return sortConfig.direction === "asc" ? numA - numB : numB - numA;
          }
        }

        return sortConfig.direction === "asc"
          ? String(valA).localeCompare(String(valB))
          : String(valB).localeCompare(String(valA));
      });
    }

    return result;
  }, [uploadData, filterText, sortConfig]);

  const totalQuantity = useMemo(() => {
    return (uploadData?.rows || []).reduce((sum, row) => {
      const num = Number(String(row.quantity ?? "").replace(/,/g, ""));
      return Number.isFinite(num) ? sum + num : sum;
    }, 0);
  }, [uploadData]);

  const handleSort = (key) => {
    setSortConfig((prev) =>
      prev.key === key ? { key, direction: prev.direction === "asc" ? "desc" : "asc" } : { key, direction: "asc" },
    );
  };

  const handleClear = () => {
    clearUploadedExcel();
    setUploadData(null);
    navigate("/", { replace: true });
  };

  if (!uploadData) {
    return (
      <section>
        <div className="dk-page-header">
          <h1 className="dk-page-title">Uploaded Excel Data</h1>
          <p className="dk-page-subtitle">
            Parsed Part Code, Part Name, and Quantity records appear here after uploading an Excel file.
          </p>
        </div>

        <div className="dk-card">
          <div className="dk-empty-state">
            <div className="dk-empty-icon">
              <FileSpreadsheet size={26} />
            </div>
            <h2 className="dk-empty-title">No uploaded Excel data yet</h2>
            <p className="dk-empty-desc">
              Upload an Excel spreadsheet (.xlsx, .xls, or .csv) to extract Part Code, Part Name, and Quantity directly
              in the browser.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
              <ExcelUploadButton onFileSelect={handleFileSelect} isUploading={isParsing} />
              <button type="button" className="dk-btn dk-btn-secondary" onClick={() => navigate("/")}>
                <ArrowLeft size={15} />
                <span>Back to Catalog</span>
              </button>
            </div>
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
          <h1 className="dk-page-title">Uploaded Excel Data</h1>
          <p className="dk-page-subtitle">
            Showing Part Code, Part Name, and Quantity extracted from <strong>{uploadData.fileName}</strong>
            {uploadData.sheetName ? ` (Sheet: ${uploadData.sheetName})` : ""}.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="dk-btn dk-btn-secondary" onClick={() => navigate("/")}>
            <ArrowLeft size={15} />
            <span>Back to Catalog</span>
          </button>
          <button type="button" className="dk-btn dk-btn-secondary" onClick={handleClear}>
            <Trash2 size={15} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div className="dk-meta-strip">
        <div className="dk-meta-card">
          <div className="dk-meta-label">Source File</div>
          <div className="dk-meta-value" title={uploadData.fileName}>
            {uploadData.fileName}
          </div>
        </div>
        <div className="dk-meta-card">
          <div className="dk-meta-label">Total Rows</div>
          <div className="dk-meta-value mono">{uploadData.rows.length}</div>
        </div>
        <div className="dk-meta-card">
          <div className="dk-meta-label">Total Quantity</div>
          <div className="dk-meta-value mono">{totalQuantity.toLocaleString()}</div>
        </div>
        <div className="dk-meta-card">
          <div className="dk-meta-label">Uploaded At</div>
          <div className="dk-meta-value">
            {uploadData.uploadedAt ? new Date(uploadData.uploadedAt).toLocaleString() : "—"}
          </div>
        </div>
      </div>

      <div className="dk-toolbar">
        <div className="dk-toolbar-left">
          <div className="dk-search-wrap">
            <Search size={16} className="dk-search-icon" />
            <input
              type="text"
              className="dk-search-input"
              placeholder="Filter by part code, part name, or quantity..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              aria-label="Filter imported rows"
            />
            {filterText && (
              <button
                type="button"
                className="dk-search-clear"
                onClick={() => setFilterText("")}
                aria-label="Clear filter"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <ExcelUploadButton onFileSelect={handleFileSelect} isUploading={isParsing} label="Replace Excel" />
        </div>

        <div className="dk-toolbar-meta">
          Showing {filteredAndSortedRows.length} of {uploadData.rows.length} rows
        </div>
      </div>

      <div className="dk-card">
        <div className="dk-table-wrap">
          <table className="dk-table">
            <thead>
              <tr>
                <th className="dk-row-index">#</th>
                {COLUMNS.map(({ key, label }) => (
                  <th key={key} onClick={() => handleSort(key)}>
                    <span className="dk-th-inner">
                      <span>{label}</span>
                      <ArrowUpDown size={12} color="#8c96a2" />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedRows.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", padding: 36, color: "var(--dk-text-muted)" }}>
                    No rows match your filter "{filterText}".
                  </td>
                </tr>
              ) : (
                filteredAndSortedRows.map((row, idx) => (
                  <tr key={idx}>
                    <td className="dk-row-index">{idx + 1}</td>
                    <td style={{ fontFamily: "var(--font-mono)", fontWeight: 500 }}>{row.partCode || "—"}</td>
                    <td>{row.partName || "—"}</td>
                    <td
                      style={{ fontFamily: "var(--font-mono)", fontWeight: 600, color: row.quantity < 5 ? "red" : "" }}
                    >
                      {row.quantity !== "" ? row.quantity : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
