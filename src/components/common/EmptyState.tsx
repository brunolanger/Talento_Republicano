import React from 'react';
import { FolderOpen } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionText,
  onAction,
  icon,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl text-center">
      <div className="p-3 bg-white rounded-full text-slate-400 shadow-sm mb-3">
        {icon || <FolderOpen className="w-8 h-8 text-slate-400" />}
      </div>
      <h3 className="text-base font-semibold text-slate-800 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 max-w-sm mb-4">{description}</p>
      {actionText && onAction && (
        <button
          onClick={onAction}
          className="btn-republicano-primary inline-flex items-center px-4 py-2 text-xs font-bold font-condensed uppercase tracking-wider rounded-full shadow-sm transition-all cursor-pointer"
          style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
        >
          <span className="text-white">{actionText}</span>
        </button>
      )}
    </div>
  );
};
