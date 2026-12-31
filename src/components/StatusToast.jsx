import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function StatusToast({ toast, onClose }) {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';

  return (
    <div className={`dk-toast ${isSuccess ? 'success' : ''}`} role="status">
      {isSuccess ? <CheckCircle2 size={16} color="#2ecc71" /> : <AlertCircle size={16} color="#ff6b6b" />}
      <span>{toast.message}</span>
      <button
        type="button"
        onClick={onClose}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#cfd6de',
          cursor: 'pointer',
          padding: 2,
          display: 'inline-flex',
        }}
        aria-label="Dismiss notification"
      >
        <X size={14} />
      </button>
    </div>
  );
}
