import type { ReactNode } from 'react';

interface DetailPanelProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Frame shared by the view, edit, and create panels so they line up. */
export function DetailPanel({ title, onClose, children }: DetailPanelProps) {
  return (
    <aside className="txn-detail" aria-label={title}>
      <div className="txn-detail-header">
        <h2>{title}</h2>
        <button type="button" className="button" onClick={onClose}>
          Close
        </button>
      </div>
      {children}
    </aside>
  );
}
