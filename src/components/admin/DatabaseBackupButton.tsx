import React from 'react';
import { Database, Download, RefreshCw } from 'lucide-react';

interface DatabaseBackupButtonProps {
  onClick: () => void;
  isLoading: boolean;
  shape?: 'pill' | 'rectangular';
  fullWidth?: boolean;
  compact?: boolean;
}

/**
 * Botón aislado de UI para disparar la generación y descarga
 * del respaldo JSON completo de la base de datos.
 * Exclusivo para administradores autorizados (13961491-7 y 15486597-7).
 */
export const DatabaseBackupButton: React.FC<DatabaseBackupButtonProps> = ({
  onClick,
  isLoading,
  shape = 'pill',
  fullWidth = false,
  compact = false,
}) => {
  const shapeClass = shape === 'rectangular' ? 'rounded-lg' : 'rounded-full';
  const widthClass = fullWidth ? 'w-full' : 'w-full sm:w-auto';
  const sizeClass = compact
    ? 'px-3 py-2.5 text-[11px] xl:text-xs gap-1.5 whitespace-nowrap'
    : 'px-4 py-2.5 text-xs gap-2';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isLoading}
      className={`inline-flex items-center justify-center ${sizeClass} font-bold font-condensed uppercase tracking-wider ${shapeClass} shadow-sm hover:shadow-md transition-all cursor-pointer bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white border border-emerald-500/70 disabled:opacity-60 disabled:cursor-not-allowed ${widthClass}`}
      title="Descargar respaldo completo de la Base de Datos en JSON (Exclusivo Administradores Autorizados)"
    >
      {isLoading ? (
        <>
          <RefreshCw className="w-4 h-4 text-white animate-spin shrink-0" />
          <span className="text-white font-extrabold truncate">Generando...</span>
        </>
      ) : (
        <>
          <Database className="w-4 h-4 text-white shrink-0" />
          <span className="text-white font-extrabold truncate">Respaldo BD (JSON)</span>
          <Download className="w-3.5 h-3.5 text-emerald-100 shrink-0" />
        </>
      )}
    </button>
  );
};
