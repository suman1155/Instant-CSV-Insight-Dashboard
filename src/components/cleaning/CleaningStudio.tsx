import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Info,
  RotateCcw,
  SkipForward,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type { CleaningIssue } from '../../types/dataset';
import { useDashboardStore } from '../../store/useDashboardStore';

export function CleaningStudio() {
  const {
    issues,
    undoStack,
    appliedCleaningCount,
    applyIssue,
    skipIssue,
    undoLastCleaning,
    resetToOriginalDataset,
  } = useDashboardStore();

  const [expandedPreviews, setExpandedPreviews] = useState<Record<string, boolean>>({});
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const togglePreview = (issueId: string) => {
    setExpandedPreviews((prev) => ({ ...prev, [issueId]: !prev[issueId] }));
  };

  const suggestedCount = issues.filter((i) => i.status === 'suggested').length;
  const appliedCount = issues.filter((i) => i.status === 'applied').length;
  const skippedCount = issues.filter((i) => i.status === 'skipped').length;

  const handleApplyClick = (issue: CleaningIssue) => {
    if (issue.isDestructive && confirmingId !== issue.issueId) {
      setConfirmingId(issue.issueId);
      return;
    }
    setConfirmingId(null);
    applyIssue(issue.issueId);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header & History Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Data Cleaning Studio
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Review detected quality issues, preview proposed changes, and apply or skip
            each operation. Your original CSV stays preserved.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={undoLastCleaning}
            disabled={undoStack.length === 0}
            className="btn-base btn-secondary btn-sm"
          >
            <Undo2 className="w-4 h-4" aria-hidden="true" />
            <span>Undo Last</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmingId(null);
              resetToOriginalDataset();
            }}
            disabled={appliedCleaningCount === 0}
            className="btn-base btn-secondary btn-sm"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Restore Original</span>
          </button>
        </div>
      </div>

      {/* Cleaning Summary Strip */}
      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 tabular-nums">
          <span>
            <strong className="font-mono-tabular text-[var(--text-primary)]">
              {suggestedCount}
            </strong>{' '}
            <span className="text-[var(--text-secondary)]">suggested</span>
          </span>
          <span aria-hidden="true" className="text-[var(--border-color)]">
            ·
          </span>
          <span>
            <strong className="font-mono-tabular text-[#16A34A]">{appliedCount}</strong>{' '}
            <span className="text-[var(--text-secondary)]">applied</span>
          </span>
          <span aria-hidden="true" className="text-[var(--border-color)]">
            ·
          </span>
          <span>
            <strong className="font-mono-tabular text-[var(--text-secondary)]">
              {skippedCount}
            </strong>{' '}
            <span className="text-[var(--text-secondary)]">skipped</span>
          </span>
        </div>

        <p className="text-xs text-[var(--text-secondary)]">
          Original dataset is immutable · All changes modify the working copy only
        </p>
      </div>

      {/* Empty / Clean State */}
      {issues.length === 0 ? (
        <div className="surface-card p-8 sm:p-12 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center mb-4">
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            No data-quality issues detected
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)] max-w-[42ch]">
            All rows appear consistently formatted with no blank rows, duplicates,
            trailing whitespace, or placeholder null strings.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {issues.map((issue) => {
            const isExpanded = Boolean(expandedPreviews[issue.issueId]);
            const isConfirming = confirmingId === issue.issueId;

            return (
              <article key={issue.issueId} className="surface-card p-5">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Status label (text + icon, never color alone) */}
                    <div className="flex flex-wrap items-center gap-3 text-xs font-medium mb-2">
                      {issue.status === 'applied' && (
                        <span className="inline-flex items-center gap-1.5 text-[#16A34A] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Applied
                        </span>
                      )}
                      {issue.status === 'skipped' && (
                        <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] font-semibold">
                          <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                          Skipped
                        </span>
                      )}
                      {issue.status === 'suggested' && issue.canAutoApply && (
                        <span className="inline-flex items-center gap-1.5 text-[#D97706] font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          Suggested
                        </span>
                      )}
                      {issue.status === 'suggested' && !issue.canAutoApply && (
                        <span className="inline-flex items-center gap-1.5 text-[#0284C7] font-semibold">
                          <Info className="w-3.5 h-3.5" aria-hidden="true" />
                          Review Notice
                        </span>
                      )}

                      <span aria-hidden="true" className="text-[var(--border-color)]">
                        ·
                      </span>
                      <span className="text-[var(--text-secondary)] tabular-nums">
                        {issue.affectedRowCount.toLocaleString()} row
                        {issue.affectedRowCount === 1 ? '' : 's'} affected
                        {issue.affectedCellCount !== issue.affectedRowCount &&
                          ` (${issue.affectedCellCount.toLocaleString()} cells)`}
                      </span>
                    </div>

                    <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                      {issue.title}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      {issue.description}
                    </p>
                    <p className="mt-2 text-sm text-[var(--text-primary)]">
                      <span className="font-semibold">Suggested operation: </span>
                      {issue.suggestedAction}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {issue.previewSamples.length > 0 && (
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => togglePreview(issue.issueId)}
                        className="btn-base btn-secondary btn-sm"
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" />
                        <span>{isExpanded ? 'Hide Preview' : 'Preview Changes'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    )}

                    {issue.canAutoApply && issue.status === 'suggested' && (
                      <>
                        {isConfirming ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleApplyClick(issue)}
                              className="btn-base btn-danger btn-sm"
                            >
                              Confirm Remove ({issue.affectedRowCount})
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmingId(null)}
                              className="btn-base btn-ghost btn-sm"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleApplyClick(issue)}
                            className="btn-base btn-primary btn-sm"
                          >
                            <Sparkles className="w-4 h-4" aria-hidden="true" />
                            <span>Apply</span>
                          </button>
                        )}

                        {!isConfirming && (
                          <button
                            type="button"
                            onClick={() => skipIssue(issue.issueId)}
                            className="btn-base btn-ghost btn-sm"
                          >
                            Skip
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Expandable Before/After Preview Table */}
                {isExpanded && issue.previewSamples.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-[var(--border-color)]">
                    <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                      Sample affected records (showing up to {issue.previewSamples.length})
                    </p>
                    <div className="overflow-x-auto border border-[var(--border-color)] rounded-lg">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[var(--surface-muted)] border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                            <th className="py-2 px-3 font-semibold whitespace-nowrap">
                              Row
                            </th>
                            {issue.previewSamples.some((s) => s.column) && (
                              <th className="py-2 px-3 font-semibold whitespace-nowrap">
                                Column
                              </th>
                            )}
                            <th className="py-2 px-3 font-semibold">Before</th>
                            <th className="py-2 px-3 font-semibold">After</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-color)]">
                          {issue.previewSamples.map((sample, sIdx) => (
                            <tr key={sIdx}>
                              <td className="py-2 px-3 font-mono-tabular text-[var(--text-secondary)]">
                                #{sample.rowNumber}
                              </td>
                              {issue.previewSamples.some((s) => s.column) && (
                                <td className="py-2 px-3 font-medium text-[var(--text-primary)] whitespace-nowrap">
                                  {sample.column ?? '—'}
                                </td>
                              )}
                              <td className="py-2 px-3 font-mono-tabular text-[#B91C1C] bg-[#FEF2F2]/40">
                                {sample.before}
                              </td>
                              <td className="py-2 px-3 font-mono-tabular text-[#15803D] bg-[#F0FDF4]/50">
                                {sample.after}
                                {sample.note && (
                                  <span className="ml-2 text-[var(--text-secondary)] font-sans">
                                    ({sample.note})
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
