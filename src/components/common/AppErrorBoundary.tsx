import React from 'react';
import { AlertTriangle, RefreshCw, Trash2 } from 'lucide-react';

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Barrera global de errores de React.
 * Evita pantallas en blanco silenciosas ante excepciones de renderizado o estado local corrupto,
 * permitiendo diagnosticar el fallo y restablecer la sesión local en un clic.
 */
export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error inesperado al renderizar la aplicación.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[AppErrorBoundary] Error capturado:', error, info);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleClearAndReload = (): void => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      // Ignorar si el almacenamiento está restringido
    }
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-republicano-light text-slate-800">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-republicano-border p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 mx-auto flex items-center justify-center">
            <AlertTriangle className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-black font-display text-republicano-navy">
              Ocurrió un problema al cargar la vista
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Esto suele ocurrir por caché desactualizada o datos temporales de una sesión anterior.
            </p>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px] text-rose-700 break-words">
              {this.state.errorMessage}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleClearAndReload}
              className="btn-republicano-primary w-full py-3 px-4 rounded-xl font-bold font-condensed uppercase tracking-wider text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Limpiar Sesión Local y Recargar</span>
            </button>

            <button
              type="button"
              onClick={this.handleReload}
              className="btn-republicano-secondary w-full py-2.5 px-4 rounded-xl font-bold font-condensed uppercase tracking-wider text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Solo Recargar Página</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
