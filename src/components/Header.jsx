import { NavLink } from 'react-router-dom';
import { Package, FileSpreadsheet, ChevronRight } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { CATALOG_KEYS } from '../hooks/useCatalog';

export default function Header({ currentPageLabel }) {
  const queryClient = useQueryClient();
  const latestUpload = queryClient.getQueryData(CATALOG_KEYS.latestUpload);
  const rowCount = latestUpload?.rows?.length ?? 0;

  return (
    <>
      <header className="dk-topbar">
        <div className="dk-topbar-inner">
          <NavLink to="/" className="dk-brand">
            <span className="dk-brand-mark">DK</span>
            <span className="dk-brand-text">
              <span className="dk-brand-title">Developer Portal</span>
              <span className="dk-brand-sub">Product Catalog Workspace</span>
            </span>
          </NavLink>

          <nav className="dk-nav" aria-label="Primary">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `dk-nav-link ${isActive ? 'active' : ''}`}
            >
              <Package size={15} />
              <span>Product Catalog</span>
            </NavLink>
            <NavLink
              to="/uploaded-data"
              className={({ isActive }) => `dk-nav-link ${isActive ? 'active' : ''}`}
            >
              <FileSpreadsheet size={15} />
              <span>Uploaded Excel Data</span>
              {rowCount > 0 && <span className="dk-nav-badge">{rowCount}</span>}
            </NavLink>
          </nav>
        </div>
      </header>

      <div className="dk-subbar">
        <div className="dk-subbar-inner">
          <div className="dk-breadcrumb">
            <span>Organizations</span>
            <ChevronRight size={13} />
            <span>Catalog</span>
            <ChevronRight size={13} />
            <strong>{currentPageLabel}</strong>
          </div>

          <div className="dk-api-pill" title="Configured via VITE_API_BASE_URL">
            <span className="dk-api-dot ready" />
            <span>{import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'}</span>
          </div>
        </div>
      </div>
    </>
  );
}
