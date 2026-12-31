import { useRef } from 'react';
import { FileSpreadsheet, Loader2 } from 'lucide-react';

export default function ExcelUploadButton({ onFileSelect, isUploading = false, label = 'Upload Excel' }) {
  const inputRef = useRef(null);

  const handleClick = () => {
    if (isUploading) return;
    inputRef.current?.click();
  };

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    onFileSelect(file);
    // Reset input so re-selecting the same file triggers onChange
    event.target.value = '';
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
        onChange={handleChange}
        style={{ display: 'none' }}
        aria-label="Upload Excel file"
      />
      <button
        type="button"
        className="dk-btn dk-btn-primary"
        onClick={handleClick}
        disabled={isUploading}
      >
        {isUploading ? (
          <>
            <Loader2 size={16} className="dk-spin" />
            <span>Uploading...</span>
          </>
        ) : (
          <>
            <FileSpreadsheet size={16} />
            <span>{label}</span>
          </>
        )}
      </button>
    </>
  );
}
