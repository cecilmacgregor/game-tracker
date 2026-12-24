import { useId, useState, type ReactNode } from 'react';
import { ChevronDownIcon, ChevronUpIcon } from './Icons';

interface CollapsibleTableSectionProps {
  sectionLabel: string;
  showLabel: string;
  hideLabel: string;
  isEmpty: boolean;
  emptyMessage: ReactNode;
  defaultExpanded?: boolean;
  children: (captionId: string) => ReactNode;
}

export function CollapsibleTableSection({
  sectionLabel,
  showLabel,
  hideLabel,
  isEmpty,
  emptyMessage,
  defaultExpanded = false,
  children,
}: CollapsibleTableSectionProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const captionId = useId();
  const panelId = useId();

  return (
    <section aria-label={sectionLabel}>
      <button
        type="button"
        className="history-toggle"
        aria-expanded={expanded}
        aria-controls={expanded ? panelId : undefined}
        onClick={() => setExpanded((prev) => !prev)}
      >
        {expanded ? (
          <ChevronUpIcon className="icon icon-sm" />
        ) : (
          <ChevronDownIcon className="icon icon-sm" />
        )}
        <span>{expanded ? hideLabel : showLabel}</span>
      </button>

      {expanded && (
        isEmpty ? (
          <div id={panelId} className="table-wrapper">
            <p className="stats-empty">{emptyMessage}</p>
          </div>
        ) : (
          <div
            id={panelId}
            className="table-wrapper"
            tabIndex={0}
            role="region"
            aria-labelledby={captionId}
          >
            {children(captionId)}
          </div>
        )
      )}
    </section>
  );
}
