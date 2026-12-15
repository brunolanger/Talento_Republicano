import React from 'react';
import { ShieldCheck, UserPlus, RefreshCw, Key } from 'lucide-react';
import { DatabaseBackupButton } from './DatabaseBackupButton';
import { PopMailAccessButton } from './mail/PopMailAccessButton';

interface AdminHeaderBannerProps {
  isPrivilegedBanner: boolean;
  canDownloadBackup: boolean;
  canManagePasswords: boolean;
  canAccessPopMail: boolean;
  isLoadingData: boolean;
  isGeneratingBackup: boolean;
  onCreateUser: () => void;
  onRefreshData: () => void;
  onOpenPopMail: () => void;
  onDownloadBackup: () => void;
  onOpenPasswordManager: () => void;
}

/**
 * Banner superior del módulo de administración.
 * - Para administradores autorizados (13961491-7 y 15486597-7):
 *   diseño compacto en gradientes institucionales, sin título ni subtítulo,
 *   con botones rectangulares ordenados horizontalmente y ajustados proporcionalmente.
 * - Para 13961491-7: incorpora además el botón exclusivo de Correo POP entre
 *   Actualizar Datos y Respaldo BD (JSON), ajustando la grilla a 5 columnas iguales.
 * - Para otros administradores: encabezado clásico con título y subtítulo.
 */
export const AdminHeaderBanner: React.FC<AdminHeaderBannerProps> = ({
  isPrivilegedBanner,
  canDownloadBackup,
  canManagePasswords,
  canAccessPopMail,
  isLoadingData,
  isGeneratingBackup,
  onCreateUser,
  onRefreshData,
  onOpenPopMail,
  onDownloadBackup,
  onOpenPasswordManager,
}) => {
  if (isPrivilegedBanner) {
    const isFiveButtonLayout = canAccessPopMail;
    const gridColsClass = isFiveButtonLayout
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3';
    const buttonSizeClass = isFiveButtonLayout
      ? 'px-3 py-2.5 text-[11px] xl:text-xs gap-1.5 whitespace-nowrap'
      : 'px-4 py-2.5 text-xs gap-2';

    return (
      <section
        aria-label="Módulo de Administración General"
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-republicano-navy via-republicano-blue to-republicano-dark p-5 sm:p-6 shadow-md border border-republicano-blue/40"
      >
        {/* Capas decorativas de gradiente institucional */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full bg-republicano-cyan/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-10 h-52 w-52 rounded-full bg-republicano-red/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-republicano-red via-republicano-cyan to-republicano-blue"
        />

        <div className="relative z-10 flex flex-col gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/15 text-white text-xs font-bold font-condensed tracking-wider uppercase border border-white/25 backdrop-blur-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
              <span>Módulo de Administración General</span>
            </div>
          </div>

          <div className={`grid ${gridColsClass}`}>
            <button
              type="button"
              onClick={onCreateUser}
              className={`inline-flex items-center justify-center ${buttonSizeClass} font-bold font-condensed uppercase tracking-wider rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white border border-orange-400/50 w-full`}
            >
              <UserPlus className="w-4 h-4 text-white shrink-0" />
              <span className="text-white font-extrabold truncate">Ingresar Nuevo Usuario</span>
            </button>

            <button
              type="button"
              onClick={onRefreshData}
              disabled={isLoadingData}
              className={`inline-flex items-center justify-center ${buttonSizeClass} font-bold font-condensed uppercase tracking-wider rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer bg-white/95 hover:bg-white active:bg-republicano-light text-republicano-navy border border-white/60 disabled:opacity-60 disabled:cursor-not-allowed w-full`}
            >
              <RefreshCw className={`w-4 h-4 text-republicano-navy shrink-0 ${isLoadingData ? 'animate-spin' : ''}`} />
              <span className="font-extrabold truncate">Actualizar Datos</span>
            </button>

            {canAccessPopMail && (
              <PopMailAccessButton
                onClick={onOpenPopMail}
                compact={isFiveButtonLayout}
                fullWidth
              />
            )}

            {canDownloadBackup && (
              <DatabaseBackupButton
                onClick={onDownloadBackup}
                isLoading={isGeneratingBackup}
                shape="rectangular"
                fullWidth
                compact={isFiveButtonLayout}
              />
            )}

            {canManagePasswords && (
              <button
                type="button"
                onClick={onOpenPasswordManager}
                className={`inline-flex items-center justify-center ${buttonSizeClass} font-bold font-condensed uppercase tracking-wider rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer bg-amber-400 hover:bg-amber-500 active:bg-amber-600 text-slate-950 border border-amber-300/80 w-full`}
                title="Administrar Contraseñas (Exclusivo Administradores Autorizados)"
              >
                <Key className="w-4 h-4 text-slate-950 shrink-0" />
                <span className="text-slate-950 font-extrabold truncate">Administrar Contraseñas</span>
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="bg-white border border-republicano-border rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-republicano-red text-xs font-bold font-condensed tracking-wider uppercase mb-2 border border-red-100">
          <ShieldCheck className="w-3.5 h-3.5" /> Módulo de Administración General
        </div>
        <h1 className="text-2xl sm:text-3xl font-black font-display text-republicano-navy tracking-tight">
          Gestión Central de Usuarios y Fichas Curriculares
        </h1>
        <p className="text-xs text-republicano-gray mt-1">
          Supervisión integral de usuarios, validación de RUNs y consulta de antecedentes consolidados.
        </p>
      </div>

      <div className="flex flex-col items-stretch sm:items-end gap-2.5 self-start md:self-auto">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onCreateUser}
            className="inline-flex items-center gap-2 px-5 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full shadow-sm hover:shadow-md transition-all cursor-pointer bg-orange-600 hover:bg-orange-700 text-white"
          >
            <UserPlus className="w-4 h-4 text-white" />
            <span className="text-white">Ingresar Nuevo Usuario</span>
          </button>

          <button
            type="button"
            onClick={onRefreshData}
            disabled={isLoadingData}
            className="btn-republicano-secondary inline-flex items-center gap-2 px-5 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin' : ''}`} />
            <span>Actualizar Datos</span>
          </button>
        </div>

        {(canManagePasswords || canDownloadBackup) && (
          <div className="flex flex-wrap items-center justify-end gap-3 w-full sm:w-auto">
            {canDownloadBackup && (
              <DatabaseBackupButton
                onClick={onDownloadBackup}
                isLoading={isGeneratingBackup}
              />
            )}

            {canManagePasswords && (
              <button
                type="button"
                onClick={onOpenPasswordManager}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full shadow-sm hover:shadow-md transition-all cursor-pointer bg-amber-500 hover:bg-amber-600 text-slate-900 border border-amber-500 w-full sm:w-auto"
                title="Administrar Contraseñas (Exclusivo Administradores Autorizados)"
              >
                <Key className="w-4 h-4 text-slate-900" />
                <span className="text-slate-900 font-extrabold">Administrar Contraseñas</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
