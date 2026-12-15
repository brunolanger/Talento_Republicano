import React from 'react';
import {
  Search,
  ArrowUpDown,
  Users,
  Database,
  CheckSquare,
  Square,
  ShieldAlert,
  RotateCcw,
  FileCheck2,
} from 'lucide-react';
import type { UserRole } from '../../types/auth.types';
import {
  ALL_USER_ROLES,
  ALL_ACTIVITY_STATUSES,
  ALL_SEARCH_AUTHORIZATION_STATUSES,
  BulkPasswordFilterState,
  BulkPasswordSortConfig,
  BulkPasswordSortField,
  SearchAuthorizationFilterValue,
  UserDataActivityStatus,
} from '../../utils/bulkPasswordGenerator';

interface BulkPasswordFiltersBarProps {
  filters: BulkPasswordFilterState;
  sortConfig: BulkPasswordSortConfig;
  roleCounts: Readonly<Record<UserRole, number>>;
  statusCounts: Readonly<Record<UserDataActivityStatus, number>>;
  searchAuthCounts: Readonly<Record<SearchAuthorizationFilterValue, number>>;
  totalFilteredCount: number;
  selectedCount: number;
  excludeSelfAndProtected: boolean;
  onChangeFilters: (next: BulkPasswordFilterState) => void;
  onChangeSort: (next: BulkPasswordSortConfig) => void;
  onToggleExcludeSelfAndProtected: (value: boolean) => void;
  onSelectAllFiltered: () => void;
  onClearSelection: () => void;
  onResetFilters: () => void;
}

const ROLE_CHIP_STYLES: Readonly<Record<UserRole, { active: string; label: string }>> = {
  Usuario: {
    active: 'bg-blue-600 text-white border-blue-700',
    label: 'Usuario',
  },
  Reclutador: {
    active: 'bg-amber-500 text-slate-950 border-amber-600',
    label: 'Reclutador',
  },
  Administrador: {
    active: 'bg-republicano-red text-white border-republicano-red',
    label: 'Administrador',
  },
};

const STATUS_CHIP_META: Readonly<
  Record<UserDataActivityStatus, { active: string; label: string; description: string }>
> = {
  con_datos_nuevos: {
    active: 'bg-emerald-600 text-white border-emerald-700',
    label: 'Con datos nuevos',
    description: 'Postítulos, experiencia, ficha actualizada o autorización',
  },
  sin_datos_nuevos: {
    active: 'bg-amber-500 text-slate-950 border-amber-600',
    label: 'Sin datos nuevos',
    description: 'Registran ingreso o aceptación, sin datos curriculares nuevos',
  },
  nunca_ingresado: {
    active: 'bg-slate-700 text-white border-slate-800',
    label: 'Nunca ingresado',
    description: 'Sin ingresos ni datos nuevos registrados',
  },
};

const SEARCH_AUTH_CHIP_META: Readonly<
  Record<SearchAuthorizationFilterValue, { active: string; label: string; description: string }>
> = {
  autorizada: {
    active: 'bg-emerald-600 text-white border-emerald-700',
    label: 'Ficha Autorizada para Búsqueda',
    description: 'Fichas con autorización expresa para búsquedas en reclutamiento',
  },
  no_autorizada: {
    active: 'bg-slate-700 text-white border-slate-800',
    label: 'No Autorizada para Búsqueda',
    description: 'Fichas sin autorización para búsquedas en reclutamiento',
  },
};

const SORT_FIELD_OPTIONS: readonly { value: BulkPasswordSortField; label: string }[] = [
  { value: 'activity_status', label: 'Estado de datos / ingreso' },
  { value: 'search_authorization', label: 'Autorización para búsqueda' },
  { value: 'name', label: 'Nombre completo' },
  { value: 'rut', label: 'RUT (numérico)' },
  { value: 'email', label: 'Correo electrónico' },
  { value: 'role', label: 'Tipo de usuario (Rol)' },
  { value: 'antecedentes', label: 'Cantidad de antecedentes (CV)' },
  { value: 'logins', label: 'Número de ingresos' },
  { value: 'created_at', label: 'Fecha de creación' },
];

export const BulkPasswordFiltersBar: React.FC<BulkPasswordFiltersBarProps> = ({
  filters,
  sortConfig,
  roleCounts,
  statusCounts,
  searchAuthCounts,
  totalFilteredCount,
  selectedCount,
  excludeSelfAndProtected,
  onChangeFilters,
  onChangeSort,
  onToggleExcludeSelfAndProtected,
  onSelectAllFiltered,
  onClearSelection,
  onResetFilters,
}) => {
  const activeSearchAuth = filters.searchAuthorizationStatuses ?? ALL_SEARCH_AUTHORIZATION_STATUSES;

  const toggleRole = (role: UserRole) => {
    const exists = filters.roles.includes(role);
    const nextRoles = exists
      ? filters.roles.filter(r => r !== role)
      : [...filters.roles, role];
    onChangeFilters({ ...filters, roles: nextRoles });
  };

  const toggleStatus = (status: UserDataActivityStatus) => {
    const exists = filters.activityStatuses.includes(status);
    const nextStatuses = exists
      ? filters.activityStatuses.filter(s => s !== status)
      : [...filters.activityStatuses, status];
    onChangeFilters({ ...filters, activityStatuses: nextStatuses });
  };

  const toggleSearchAuth = (authVal: SearchAuthorizationFilterValue) => {
    const exists = activeSearchAuth.includes(authVal);
    const nextAuth = exists
      ? activeSearchAuth.filter(v => v !== authVal)
      : [...activeSearchAuth, authVal];
    onChangeFilters({ ...filters, searchAuthorizationStatuses: nextAuth });
  };

  return (
    <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-sm space-y-4">
      {/* Fila 1: Filtros de Grupos (Tipos de Usuario y Estado de Datos) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tipos de usuario */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy">
              <Users className="w-3.5 h-3.5 text-republicano-blue" />
              Tipos de Usuario (uno o varios)
            </span>
            <button
              type="button"
              onClick={() => onChangeFilters({ ...filters, roles: [...ALL_USER_ROLES] })}
              className="text-[11px] font-semibold text-republicano-blue hover:text-republicano-navy cursor-pointer"
            >
              Todos
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {ALL_USER_ROLES.map(role => {
              const isSelected = filters.roles.includes(role);
              const meta = ROLE_CHIP_STYLES[role];
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleRole(role)}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-bold font-condensed uppercase tracking-wider transition-all cursor-pointer ${
                    isSelected
                      ? `${meta.active} shadow-xs`
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{meta.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                      isSelected ? 'bg-black/15 text-current' : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {roleCounts[role] || 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Estado de datos / ingreso */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy">
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              Estado de Datos e Ingreso
            </span>
            <button
              type="button"
              onClick={() =>
                onChangeFilters({ ...filters, activityStatuses: [...ALL_ACTIVITY_STATUSES] })
              }
              className="text-[11px] font-semibold text-republicano-blue hover:text-republicano-navy cursor-pointer"
            >
              Todos
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {ALL_ACTIVITY_STATUSES.map(status => {
              const isSelected = filters.activityStatuses.includes(status);
              const meta = STATUS_CHIP_META[status];
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => toggleStatus(status)}
                  aria-pressed={isSelected}
                  title={meta.description}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-bold font-condensed uppercase tracking-wider transition-all cursor-pointer ${
                    isSelected
                      ? `${meta.active} shadow-xs`
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{meta.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                      isSelected ? 'bg-black/15 text-current' : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {statusCounts[status] || 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Fila 1B: Filtro de Ficha Autorizada / No Autorizada para Búsqueda */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy">
            <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
            Autorización de Ficha para Búsqueda
          </span>
          <button
            type="button"
            onClick={() =>
              onChangeFilters({
                ...filters,
                searchAuthorizationStatuses: [...ALL_SEARCH_AUTHORIZATION_STATUSES],
              })
            }
            className="text-[11px] font-semibold text-republicano-blue hover:text-republicano-navy cursor-pointer"
          >
            Todas
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {ALL_SEARCH_AUTHORIZATION_STATUSES.map(authVal => {
            const isSelected = activeSearchAuth.includes(authVal);
            const meta = SEARCH_AUTH_CHIP_META[authVal];
            return (
              <button
                key={authVal}
                type="button"
                onClick={() => toggleSearchAuth(authVal)}
                aria-pressed={isSelected}
                title={meta.description}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-bold font-condensed uppercase tracking-wider transition-all cursor-pointer ${
                  isSelected
                    ? `${meta.active} shadow-xs`
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{meta.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                    isSelected ? 'bg-black/15 text-current' : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {searchAuthCounts[authVal] || 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fila 2: Buscador + Ordenamiento */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
        <div className="md:col-span-6 relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={filters.searchTerm}
            onChange={e => onChangeFilters({ ...filters, searchTerm: e.target.value })}
            placeholder="Filtrar por RUT, nombre, apellido o correo..."
            className="w-full pl-10 pr-4 py-2.5 bg-republicano-light/70 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white text-slate-900 font-medium"
          />
        </div>

        <div className="md:col-span-4">
          <select
            aria-label="Ordenar lista por"
            value={sortConfig.field}
            onChange={e =>
              onChangeSort({
                ...sortConfig,
                field: e.target.value as BulkPasswordSortField,
              })
            }
            className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-republicano-navy focus:outline-none focus:ring-2 focus:ring-republicano-navy cursor-pointer"
          >
            {SORT_FIELD_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>
                Ordenar por: {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <button
            type="button"
            onClick={() =>
              onChangeSort({
                ...sortConfig,
                direction: sortConfig.direction === 'asc' ? 'desc' : 'asc',
              })
            }
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-republicano-navy hover:text-white text-republicano-navy text-xs font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer"
            title="Invertir sentido del ordenamiento"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{sortConfig.direction === 'asc' ? 'Ascendente' : 'Descendente'}</span>
          </button>
        </div>
      </div>

      {/* Fila 3: Controles de Selección de Grupo y Salvaguarda */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSelectAllFiltered}
            disabled={totalFilteredCount === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-republicano-navy hover:bg-republicano-blue text-white font-bold font-condensed uppercase tracking-wider text-[11px] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>Seleccionar filtrados ({totalFilteredCount})</span>
          </button>

          <button
            type="button"
            onClick={onClearSelection}
            disabled={selectedCount === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold font-condensed uppercase tracking-wider text-[11px] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" />
            <span>Limpiar selección ({selectedCount})</span>
          </button>

          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-republicano-navy hover:bg-slate-100 font-semibold text-[11px] transition-colors cursor-pointer"
            title="Restablecer filtros y orden"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restablecer filtros</span>
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-[11px] text-slate-700 font-medium cursor-pointer select-none">
          <input
            type="checkbox"
            checked={excludeSelfAndProtected}
            onChange={e => onToggleExcludeSelfAndProtected(e.target.checked)}
            className="w-4 h-4 rounded accent-republicano-navy cursor-pointer"
          />
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Proteger mi cuenta actual y cuenta protegida del sistema</span>
        </label>
      </div>
    </div>
  );
};
