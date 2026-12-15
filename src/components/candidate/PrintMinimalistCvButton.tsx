import React from 'react';
import { Printer } from 'lucide-react';

interface PrintMinimalistCvButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

/**
 * Botón aislado de UI para imprimir el currículum vitae desde "Mi Ficha"
 * en formato minimalista y neutral (sin imágenes ni referencias institucionales).
 */
export const PrintMinimalistCvButton: React.FC<PrintMinimalistCvButtonProps> = ({
  onClick,
  disabled = false,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-bold font-condensed uppercase tracking-wider text-sm bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white shadow-sm hover:shadow-md transition-all cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
      title={
        disabled
          ? 'Complete primero sus Datos Personales para imprimir su CV'
          : 'Imprimir currículum en formato minimalista'
      }
    >
      <Printer className="w-4 h-4 text-white shrink-0" />
      <span>Imprimir CV</span>
    </button>
  );
};
