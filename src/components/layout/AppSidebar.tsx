import {
  BarChart2,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  RotateCcw,
  Sparkles,
  Table2,
  Undo2,
} from 'lucide-react';
import type { DashboardSection } from '../../types/dataset';
import { useDashboardStore } from '../../store/useDashboardStore';

interface AppSidebarProps {
  filteredCount: number;
}

const SIDEBAR_LINKS: {
  id: DashboardSection;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Dataset Overview', icon: LayoutDashboard },
  { id: 'cleaning', label: 'Data Cleaning Studio', icon: Sparkles },
  { id: 'analytics', label: 'Summary Analytics', icon: BarChart2 },
  { id: 'charts', label: 'Visualization Studio', icon: BarChart2 },
  { id: 'explorer', label: 'Data Explorer', icon: Table2 },
  { id: 'export', label: 'Export Center', icon: Download },
];

export function AppSidebar({ filteredCount }: AppSidebarProps) {
  const {
    fileName,
    fileSize,
    workingRows,
    originalRows,
    columns,
    issues,
    undoStack,
    appliedCleaningCount,
    activeSection,
    setActiveSection,
    undoLastCleaning,
    resetToOriginalDataset,
  } = useDashboardStore();

  const pendingIssues = issues.filter((i) => i.status === 'suggested').length;
  const formattedSize =
    fileSize >= 1024 * 1024
      ? `${(fileSize / (1024 * 1024)).toFixed(2)} MB`
      : `${Math.max(1, Math.round(fileSize / 1024))} KB`;

  return (
    <aside
      aria-label="Workspace sidebar"
      className="hidden xl:flex flex-col w-[22%] max-w-[17rem] min-w-[15rem] shrink-0 gap-5"
    >
      {/* Active File Summary */}
      <div className="surface-card p-4">
        <div className="flex items-start gap-2.5">
          <FileSpreadsheet
            className="w-5 h-5 text-[#4F46E5] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Active dataset
            </p>
            <p
              title={fileName}
              className="text-sm font-semibold text-[var(--text-primary)] truncate mt-0.5"
            >
              {fileName}
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1 tabular-nums">
              {formattedSize} · {columns.length} cols · {workingRows.length.toLocaleString()} rows
            </p>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[var(--border-color)] flex flex-col gap-1.5 text-xs text-[var(--text-secondary)] tabular-nums">
          <div className="flex items-center justify-between">
            <span>Original rows</span>
            <span className="font-mono-tabular text-[var(--text-primary)]">
              {originalRows.length.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Matching filter</span>
            <span className="font-mono-tabular text-[var(--text-primary)]">
              {filteredCount.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Cleaning steps applied</span>
            <span className="font-mono-tabular text-[var(--text-primary)]">
              {appliedCleaningCount}
            </span>
          </div>
        </div>
      </div>

      {/* Section Navigation */}
      <nav aria-label="Workspace sections" className="surface-card p-2 flex flex-col gap-1">
        {SIDEBAR_LINKS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0 truncate">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'cleaning' && pendingIssues > 0 && (
                <span className="font-mono-tabular text-xs font-semibold text-[#D97706] shrink-0">
                  {pendingIssues}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Session Recovery Controls */}
      <div className="surface-card p-4 flex flex-col gap-2">
        <p className="text-xs font-semibold text-[var(--text-secondary)] mb-1">
          Dataset History
        </p>
        <button
          type="button"
          onClick={undoLastCleaning}
          disabled={undoStack.length === 0}
          className="btn-base btn-secondary btn-sm w-full justify-start"
        >
          <Undo2 className="w-4 h-4" aria-hidden="true" />
          <span>Undo Last Clean</span>
        </button>
        <button
          type="button"
          onClick={resetToOriginalDataset}
          disabled={appliedCleaningCount === 0}
          className="btn-base btn-ghost btn-sm w-full justify-start"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Restore Original CSV</span>
        </button>
      </div>
    </aside>
  );
}
