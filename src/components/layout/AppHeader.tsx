import { BarChart3, Menu, Upload, X } from 'lucide-react';
import type { DashboardSection } from '../../types/dataset';
import { useDashboardStore } from '../../store/useDashboardStore';

interface AppHeaderProps {
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  onTriggerNewUpload: () => void;
  onLoadSample: () => void;
}

const NAV_ITEMS: { id: DashboardSection; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'cleaning', label: 'Cleaning' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'charts', label: 'Charts' },
  { id: 'explorer', label: 'Explorer' },
  { id: 'export', label: 'Export' },
];

export function AppHeader({
  mobileMenuOpen,
  onToggleMobileMenu,
  onTriggerNewUpload,
  onLoadSample,
}: AppHeaderProps) {
  const { hasDataset, activeSection, setActiveSection } = useDashboardStore();

  return (
    <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-sm border-b border-[var(--border-color)]">
      <div className="page-container flex items-center justify-between gap-4 sm:gap-8 py-3">
        {/* Zone 1: Single-element Brand Wordmark */}
        {hasDataset ? (
          <button
            type="button"
            onClick={() => setActiveSection('overview')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#4F46E5] text-white shrink-0">
              <BarChart3 className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0">
              Instant CSV Insight
            </span>
          </button>
        ) : (
          <div className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#4F46E5] text-white shrink-0">
              <BarChart3 className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0">
              Instant CSV Insight
            </span>
          </div>
        )}

        {/* Zone 2: Concise single-line navigation links */}
        {hasDataset ? (
          <nav
            aria-label="Dashboard sections"
            className="hidden lg:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#4F46E5] text-[#4F46E5] font-semibold'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        ) : (
          <div className="hidden md:flex items-center gap-6 text-sm text-[var(--text-secondary)]">
            <span className="whitespace-nowrap shrink-0">Client-side CSV analysis</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0">No formulas or SQL required</span>
          </div>
        )}

        {/* Zone 3: 1 primary action + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {hasDataset ? (
            <button
              type="button"
              onClick={onTriggerNewUpload}
              className="btn-base btn-primary btn-sm"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Upload CSV</span>
              <span className="sm:hidden">New</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onLoadSample}
              className="btn-base btn-primary btn-sm"
            >
              Try Sample Data
            </button>
          )}

          {hasDataset && (
            <button
              type="button"
              onClick={onToggleMobileMenu}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden btn-base btn-secondary btn-sm px-2.5"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Mobile collapsible navigation */}
      {hasDataset && mobileMenuOpen && (
        <nav
          aria-label="Mobile dashboard navigation"
          className="lg:hidden border-t border-[var(--border-color)] bg-white px-4 py-3"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    onToggleMobileMenu();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`btn-base btn-sm justify-start ${
                    isActive ? 'btn-primary' : 'btn-secondary'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
