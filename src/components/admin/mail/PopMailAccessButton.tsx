import React from 'react';
import { Mail } from 'lucide-react';

interface PopMailAccessButtonProps {
  onClick: () => void;
  compact?: boolean;
  fullWidth?: boolean;
}

/**
 * Botón aislado para abrir el Cliente de Correo POP3/SMTP.
 * Exclusivo para el administrador autorizado (13961491-7).
 */
export const PopMailAccessButton: React.FC<PopMailAccessButtonProps> = ({
  onClick,
  compact = false,
  fullWidth = true,
}) => {
  const sizeClass = compact
    ? 'px-3 py-2.5 text-[11px] xl:text-xs gap-1.5'
    : 'px-4 py-2.5 text-xs gap-2';
  const widthClass = fullWidth ? 'w-full' : 'w-full sm:w-auto';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center ${sizeClass} font-bold font-condensed uppercase tracking-wider rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer bg-republicano-cyan hover:bg-sky-700 active:bg-sky-800 text-white border border-sky-300/60 whitespace-nowrap ${widthClass}`}
      title="Abrir Cliente de Correo POP3/SMTP (Exclusivo 13961491-7)"
    >
      <Mail className="w-4 h-4 text-white shrink-0" />
      <span className="text-white font-extrabold truncate">Correo POP</span>
    </button>
  );
};
