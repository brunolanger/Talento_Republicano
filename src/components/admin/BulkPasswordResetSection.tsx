import React, { useState, useEffect, useMemo } from 'react';
import {
  KeyRound,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { CompleteCandidateProfile } from '../../types/curriculum.types';
import { UserProfile, UserRole } from '../../types/auth.types';
import { CandidateTrackingService } from '../../services/candidateTrackingService';
import { AdminService, isProtectedUser } from '../../services/adminService';
import {
  ALL_USER_ROLES,
  ALL_ACTIVITY_STATUSES,
  ALL_SEARCH_AUTHORIZATION_STATUSES,
  DEFAULT_BULK_PASSWORD_POLICY,
  BulkPasswordPolicyConfig,
  BulkPasswordFilterState,
  BulkPasswordSortConfig,
  BulkPasswordSortField,
  BulkPasswordResetResultItem,
  SearchAuthorizationFilterValue,
  UserDataActivityStatus,
  UserLoginStats,
  enrichCandidatesForBulkPassword,
  filterAndSortBulkCandidates,
  validateBulkPasswordPolicy,
} from '../../utils/bulkPasswordGenerator';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { BulkPasswordPolicyCard } from './BulkPasswordPolicyCard';
import { BulkPasswordFiltersBar } from './BulkPasswordFiltersBar';
import { BulkPasswordResultsModal } from './BulkPasswordResultsModal';

interface BulkPasswordResetSectionProps {
  candidates: CompleteCandidateProfile[];
  currentAdminUser: UserProfile | null;
  onBulkCompleted?: (summary: { updated: number; failed: number }) => void;
}

const ITEMS_PER_PAGE = 30;

const INITIAL_FILTERS: BulkPasswordFilterState = {
  roles: [...ALL_USER_ROLES],
  activityStatuses: [...ALL_ACTIVITY_STATUSES],
  searchAuthorizationStatuses: [...ALL_SEARCH_AUTHORIZATION_STATUSES],
  searchTerm: '',
};

const INITIAL_SORT: BulkPasswordSortConfig = {
  field: 'activity_status',
  direction: 'asc',
};

export const BulkPasswordResetSection: React.FC<BulkPasswordResetSectionProps> = ({
  candidates,
  currentAdminUser,
  onBulkCompleted,
}) => {
  const [policy, setPolicy] = useState<BulkPasswordPolicyConfig>({ ...DEFAULT_BULK_PASSWORD_POLICY });
  const [filters, setFilters] = useState<BulkPasswordFilterState>(INITIAL_FILTERS);
  const [sortConfig, setSortConfig] = useState<BulkPasswordSortConfig>(INITIAL_SORT);
  const [excludeSelfAndProtected, setExcludeSelfAndProtected] = useState<boolean>(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [loginStatsByRut, setLoginStatsByRut] = useState<Map<string, UserLoginStats>>(() => new Map());
  const [loadingAudit, setLoadingAudit] = useState<boolean>(true);
  const [auditError, setAuditError] = useState<string | null>(null);

  // Estado del modal de confirmación / ejecución / resultados
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalPhase, setModalPhase] = useState<'confirm' | 'running' | 'results'>('confirm');
  const [progress, setProgress] = useState<{ processed: number; total: number }>({
    processed: 0,
    total: 0,
  });
  const [results, setResults] = useState<BulkPasswordResetResultItem[]>([]);

  useEffect(() => {
    let mounted = true;
    async function loadLoginStats() {
      try {
        setLoadingAudit(true);
        setAuditError(null);
        const stats = await CandidateTrackingService.getLoginStatsByRut();
        if (mounted) {
          setLoginStatsByRut(stats);
        }
      } catch (err: any) {
        if (mounted) {
          setAuditError(
            err?.message ||
              'No se pudieron cargar los registros históricos de ingreso; se clasificará usando los antecedentes curriculares.'
          );
        }
      } finally {
        if (mounted) {
          setLoadingAudit(false);
        }
      }
    }
    loadLoginStats();
    return () => {
      mounted = false;
    };
  }, [candidates]);

  const enrichedAll = useMemo(
    () => enrichCandidatesForBulkPassword(candidates, loginStatsByRut),
    [candidates, loginStatsByRut]
  );

  const isLockedRow = (candidate: CompleteCandidateProfile): boolean => {
    if (!excludeSelfAndProtected) return false;
    const isSelf =
      Boolean(currentAdminUser?.id && candidate.user_id === currentAdminUser.id) ||
      Boolean(
        currentAdminUser?.rut &&
          (candidate.datosPersonales?.rut || candidate.user_rut || '').toUpperCase() ===
            currentAdminUser.rut.toUpperCase()
      );
    return isSelf || isProtectedUser(candidate);
  };

  // Conteos globales para chips
  const roleCounts = useMemo(() => {
    const counts: Record<UserRole, number> = { Usuario: 0, Reclutador: 0, Administrador: 0 };
    enrichedAll.forEach(item => {
      counts[item.normalizedRole] += 1;
    });
    return counts;
  }, [enrichedAll]);

  const statusCounts = useMemo(() => {
    const counts: Record<UserDataActivityStatus, number> = {
      con_datos_nuevos: 0,
      sin_datos_nuevos: 0,
      nunca_ingresado: 0,
    };
    enrichedAll.forEach(item => {
      counts[item.activity.status] += 1;
    });
    return counts;
  }, [enrichedAll]);

  const searchAuthCounts = useMemo(() => {
    const counts: Record<SearchAuthorizationFilterValue, number> = {
      autorizada: 0,
      no_autorizada: 0,
    };
    enrichedAll.forEach(item => {
      counts[item.searchAuthorizationStatus] += 1;
    });
    return counts;
  }, [enrichedAll]);

  const filteredAndSorted = useMemo(
    () => filterAndSortBulkCandidates(enrichedAll, filters, sortConfig),
    [enrichedAll, filters, sortConfig]
  );

  const selectableFiltered = useMemo(
    () => filteredAndSorted.filter(item => !isLockedRow(item.candidate)),
    [filteredAndSorted, excludeSelfAndProtected, currentAdminUser]
  );

  const totalPages = Math.ceil(filteredAndSorted.length / ITEMS_PER_PAGE) || 1;
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredAndSorted.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredAndSorted, currentPage]);

  // Limpiar selecciones que queden protegidas al activar el candado
  useEffect(() => {
    if (!excludeSelfAndProtected) return;
    setSelectedIds(prev => {
      let changed = false;
      const next = new Set<string>();
      for (const id of prev) {
        const match = enrichedAll.find(e => e.candidate.user_id === id);
        if (match && !isLockedRow(match.candidate)) {
          next.add(id);
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [excludeSelfAndProtected, enrichedAll, currentAdminUser]);

  const selectedTargets = useMemo(
    () => enrichedAll.filter(item => selectedIds.has(item.candidate.user_id)),
    [enrichedAll, selectedIds]
  );

  const policyError = validateBulkPasswordPolicy(policy);

  const handleToggleRow = (userId: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      selectableFiltered.forEach(item => next.add(item.candidate.user_id));
      return next;
    });
  };

  const handleClearSelection = () => {
    setSelectedIds(new Set());
  };

  const handleTogglePageSelection = () => {
    const pageSelectable = paginatedRows.filter(item => !isLockedRow(item.candidate));
    const allSelectedOnPage =
      pageSelectable.length > 0 &&
      pageSelectable.every(item => selectedIds.has(item.candidate.user_id));

    setSelectedIds(prev => {
      const next = new Set(prev);
      if (allSelectedOnPage) {
        pageSelectable.forEach(item => next.delete(item.candidate.user_id));
      } else {
        pageSelectable.forEach(item => next.add(item.candidate.user_id));
      }
      return next;
    });
  };

  const handleColumnSort = (field: BulkPasswordSortField) => {
    setSortConfig(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
    setCurrentPage(1);
  };

  const renderSortIcon = (field: BulkPasswordSortField) => {
    if (sortConfig.field !== field) {
      return <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />;
    }
    return sortConfig.direction === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-republicano-red shrink-0" />
    ) : (
      <ArrowDown className="w-3 h-3 text-republicano-red shrink-0" />
    );
  };

  const handleOpenConfirm = () => {
    if (selectedTargets.length === 0 || policyError) return;
    setResults([]);
    setProgress({ processed: 0, total: selectedTargets.length });
    setModalPhase('confirm');
    setModalOpen(true);
  };

  const handleExecuteBulkReset = async () => {
    setModalPhase('running');
    setProgress({ processed: 0, total: selectedTargets.length });

    try {
      const batchResults = await AdminService.adminBulkResetUserPasswords(
        selectedTargets,
        policy,
        currentAdminUser,
        (processed, total) => setProgress({ processed, total })
      );
      setResults(batchResults);
      setModalPhase('results');
      const updated = batchResults.filter(r => r.success).length;
      const failed = batchResults.length - updated;
      if (onBulkCompleted) {
        onBulkCompleted({ updated, failed });
      }
    } catch (err: any) {
      setResults([
        {
          userId: 'bulk-error',
          rut: '-',
          nombre: 'Error general de ejecución',
          email: '-',
          rol: 'Administrador',
          activityStatusLabel: '-',
          generatedPassword: '',
          success: false,
          errorMessage: err?.message || 'No fue posible ejecutar el cambio masivo.',
        },
      ]);
      setModalPhase('results');
    }
  };

  const pageSelectableCount = paginatedRows.filter(item => !isLockedRow(item.candidate)).length;
  const isAllPageSelected =
    pageSelectableCount > 0 &&
    paginatedRows
      .filter(item => !isLockedRow(item.candidate))
      .every(item => selectedIds.has(item.candidate.user_id));

  const getActivityBadgeClasses = (status: UserDataActivityStatus): string => {
    switch (status) {
      case 'con_datos_nuevos':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'sin_datos_nuevos':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'nunca_ingresado':
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Configuración de Política de Contraseñas */}
      <BulkPasswordPolicyCard policy={policy} onChange={setPolicy} />

      {/* 2. Filtros de Grupos, Estado de Datos, Búsqueda y Ordenamiento */}
      <BulkPasswordFiltersBar
        filters={filters}
        sortConfig={sortConfig}
        roleCounts={roleCounts}
        statusCounts={statusCounts}
        searchAuthCounts={searchAuthCounts}
        totalFilteredCount={selectableFiltered.length}
        selectedCount={selectedTargets.length}
        excludeSelfAndProtected={excludeSelfAndProtected}
        onChangeFilters={next => {
          setFilters(next);
          setCurrentPage(1);
        }}
        onChangeSort={next => {
          setSortConfig(next);
          setCurrentPage(1);
        }}
        onToggleExcludeSelfAndProtected={setExcludeSelfAndProtected}
        onSelectAllFiltered={handleSelectAllFiltered}
        onClearSelection={handleClearSelection}
        onResetFilters={() => {
          setFilters(INITIAL_FILTERS);
          setSortConfig(INITIAL_SORT);
          setCurrentPage(1);
        }}
      />

      {auditError && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{auditError}</span>
        </div>
      )}

      {/* 3. Barra de Acción Masiva */}
      <div className="bg-gradient-to-r from-republicano-navy via-republicano-blue to-republicano-dark rounded-2xl p-4 sm:p-5 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="text-xs font-bold font-condensed uppercase tracking-wider text-amber-300">
            Resumen de Grupo Seleccionado
          </div>
          <p className="text-sm font-bold">
            {selectedTargets.length}{' '}
            {selectedTargets.length === 1 ? 'usuario seleccionado' : 'usuarios seleccionados'} de{' '}
            {filteredAndSorted.length} mostrados
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenConfirm}
          disabled={selectedTargets.length === 0 || Boolean(policyError)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-500 active:bg-amber-600 text-slate-950 font-extrabold font-condensed uppercase tracking-wider text-xs shadow-sm hover:shadow-md transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <KeyRound className="w-4 h-4 text-slate-950" />
          <span>Generar y Aplicar Claves Masivas ({selectedTargets.length})</span>
        </button>
      </div>

      {/* 4. Tabla Filtrada y Ordenable */}
      <div className="bg-white border border-republicano-border rounded-2xl shadow-sm overflow-hidden">
        {loadingAudit ? (
          <div className="py-12 flex justify-center">
            <LoadingSpinner message="Analizando historial de ingresos y datos nuevos de usuarios..." />
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="Sin usuarios para los filtros activos"
              description="Ajusta los tipos de usuario, el estado de datos/ingreso o el término de búsqueda."
              actionText="Restablecer Filtros"
              onAction={() => {
                setFilters(INITIAL_FILTERS);
                setSortConfig(INITIAL_SORT);
                setCurrentPage(1);
              }}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto text-left text-xs">
              <thead className="bg-republicano-light border-b border-slate-200 text-[11px] font-bold font-condensed text-republicano-navy uppercase tracking-wider">
                <tr>
                  <th scope="col" className="px-3 py-3.5 text-center w-[5%]">
                    <input
                      type="checkbox"
                      aria-label="Seleccionar usuarios de esta página"
                      checked={isAllPageSelected}
                      disabled={pageSelectableCount === 0}
                      onChange={handleTogglePageSelection}
                      className="w-4 h-4 rounded accent-republicano-navy cursor-pointer"
                    />
                  </th>
                  <th scope="col" className="px-3 py-3.5 w-[13%]">
                    <button
                      type="button"
                      onClick={() => handleColumnSort('rut')}
                      className="inline-flex items-center gap-1 hover:text-republicano-red cursor-pointer uppercase"
                    >
                      <span>RUT</span>
                      {renderSortIcon('rut')}
                    </button>
                  </th>
                  <th scope="col" className="px-3 py-3.5 w-[24%]">
                    <button
                      type="button"
                      onClick={() => handleColumnSort('name')}
                      className="inline-flex items-center gap-1 hover:text-republicano-red cursor-pointer uppercase"
                    >
                      <span>Nombre</span>
                      {renderSortIcon('name')}
                    </button>
                  </th>
                  <th scope="col" className="px-3 py-3.5 w-[20%]">
                    <button
                      type="button"
                      onClick={() => handleColumnSort('email')}
                      className="inline-flex items-center gap-1 hover:text-republicano-red cursor-pointer uppercase"
                    >
                      <span>Correo</span>
                      {renderSortIcon('email')}
                    </button>
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-center w-[12%]">
                    <button
                      type="button"
                      onClick={() => handleColumnSort('role')}
                      className="inline-flex items-center gap-1 hover:text-republicano-red cursor-pointer uppercase"
                    >
                      <span>Tipo</span>
                      {renderSortIcon('role')}
                    </button>
                  </th>
                  <th scope="col" className="px-3 py-3.5 w-[26%]">
                    <button
                      type="button"
                      onClick={() => handleColumnSort('activity_status')}
                      className="inline-flex items-center gap-1 hover:text-republicano-red cursor-pointer uppercase"
                    >
                      <span>Estado de Datos / Ingreso</span>
                      {renderSortIcon('activity_status')}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {paginatedRows.map(item => {
                  const locked = isLockedRow(item.candidate);
                  const checked = selectedIds.has(item.candidate.user_id);

                  return (
                    <tr
                      key={item.candidate.user_id}
                      className={`transition-colors ${
                        checked ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                      } ${locked ? 'opacity-65' : ''}`}
                    >
                      <td className="px-3 py-3 text-center">
                        {locked ? (
                          <span
                            title="Cuenta protegida o sesión activa (desmarca la protección en la barra superior para incluirla)"
                            className="inline-flex items-center justify-center text-amber-600"
                          >
                            <ShieldCheck className="w-4 h-4" />
                          </span>
                        ) : (
                          <input
                            type="checkbox"
                            aria-label={`Seleccionar a ${item.displayName}`}
                            checked={checked}
                            onChange={() => handleToggleRow(item.candidate.user_id)}
                            className="w-4 h-4 rounded accent-republicano-navy cursor-pointer"
                          />
                        )}
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="font-mono font-bold text-xs text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                          {item.displayRut}
                        </span>
                      </td>

                      <td className="px-3 py-3 max-w-[230px]">
                        <span
                          className="font-semibold text-slate-900 block truncate"
                          title={item.displayName}
                        >
                          {item.displayName}
                        </span>
                        {item.candidate.username && item.candidate.username !== item.displayName && (
                          <span className="text-[10px] text-slate-400 block truncate">
                            Usuario: {item.candidate.username}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3 max-w-[200px]">
                        <span
                          className="font-mono text-slate-600 block truncate"
                          title={item.displayEmail}
                        >
                          {item.displayEmail}
                        </span>
                      </td>

                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <div className="flex flex-col items-center gap-1">
                          <Badge
                            variant={
                              item.normalizedRole === 'Administrador'
                                ? 'red'
                                : item.normalizedRole === 'Reclutador'
                                  ? 'amber'
                                  : 'blue'
                            }
                            size="sm"
                          >
                            {item.normalizedRole}
                          </Badge>
                          {item.isAuthorizedForSearch ? (
                            <span
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200"
                              title="Ficha autorizada para búsqueda en reclutamiento"
                            >
                              ✓ Búsqueda
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200"
                              title="Ficha no autorizada para búsqueda en reclutamiento"
                            >
                              No autorizada
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold font-condensed uppercase tracking-wider ${getActivityBadgeClasses(
                            item.activity.status
                          )}`}
                        >
                          {item.activity.statusLabel}
                        </span>
                        <span
                          className="block text-[10px] text-slate-500 mt-0.5 truncate max-w-[240px]"
                          title={item.activity.detailSummary}
                        >
                          {item.activity.detailSummary}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginador */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="btn-republicano-secondary px-4 py-1.5 rounded-lg font-bold font-condensed uppercase tracking-wider disabled:opacity-40 cursor-pointer"
            >
              Anterior
            </button>
            <span className="text-slate-500 font-medium">
              Página <strong>{currentPage}</strong> de {totalPages} ({filteredAndSorted.length}{' '}
              usuarios)
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="btn-republicano-secondary px-4 py-1.5 rounded-lg font-bold font-condensed uppercase tracking-wider disabled:opacity-40 cursor-pointer"
            >
              Siguiente
            </button>
          </div>
        )}
      </div>

      {/* Modal de Confirmación, Progreso y Exportación */}
      <BulkPasswordResultsModal
        isOpen={modalOpen}
        phase={modalPhase}
        selectedTargets={selectedTargets}
        policy={policy}
        progress={progress}
        results={results}
        onClose={() => setModalOpen(false)}
        onConfirmExecute={handleExecuteBulkReset}
      />
    </div>
  );
};
