import React, { useState, useMemo } from 'react';
import { CompleteCandidateProfile } from '../../types/curriculum.types';
import { UserProfile } from '../../types/auth.types';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';
import { BulkPasswordResetSection } from './BulkPasswordResetSection';
import { isBulkPasswordAdmin } from '../../utils/userSecurity';
import {
  DEFAULT_BULK_PASSWORD_POLICY,
  extractPersonalExclusionFromCandidate,
  generateSafePasswordForUser,
} from '../../utils/bulkPasswordGenerator';
import { 
  Key, 
  Search, 
  ArrowLeft, 
  Lock, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  Mail,
  Sparkles,
  Users,
  UserCheck,
  Copy,
  Check
} from 'lucide-react';

interface PasswordManagerSectionProps {
  candidates: CompleteCandidateProfile[];
  currentAdminUser: UserProfile | null;
  onBack: () => void;
  onUpdatePassword: (candidate: CompleteCandidateProfile, newPassword: string) => Promise<void>;
  onBulkCompleted?: (summary: { updated: number; failed: number }) => void;
}

export const PasswordManagerSection: React.FC<PasswordManagerSectionProps> = ({
  candidates,
  currentAdminUser,
  onBack,
  onUpdatePassword,
  onBulkCompleted,
}) => {
  const canUseBulkPasswordTool = isBulkPasswordAdmin(currentAdminUser);
  const [activeMode, setActiveMode] = useState<'individual' | 'bulk'>('individual');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 30;

  // Estado del modal de cambio de contraseña
  const [selectedCandidate, setSelectedCandidate] = useState<CompleteCandidateProfile | null>(null);
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [copiedCurrentPassword, setCopiedCurrentPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Filtrado de usuarios en tiempo real
  const filteredCandidates = useMemo(() => {
    if (!searchTerm.trim()) return candidates;

    const term = searchTerm.toLowerCase().trim();
    return candidates.filter(c => {
      const dp = c.datosPersonales;
      const rut = (dp?.rut || c.user_rut || '').toLowerCase();
      const email = (c.user_email || dp?.email || '').toLowerCase();
      const username = (c.username || '').toLowerCase();
      const fullName = dp
        ? `${dp.nombres} ${dp.apellido_paterno} ${dp.apellido_materno || ''}`.toLowerCase()
        : '';
      const rol = (c.rol || '').toLowerCase();

      return (
        rut.includes(term) ||
        email.includes(term) ||
        username.includes(term) ||
        fullName.includes(term) ||
        rol.includes(term)
      );
    });
  }, [candidates, searchTerm]);

  // Paginación
  const totalPages = Math.ceil(filteredCandidates.length / itemsPerPage) || 1;
  const paginatedCandidates = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredCandidates.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredCandidates, currentPage]);

  const handleOpenModal = (candidate: CompleteCandidateProfile) => {
    setSelectedCandidate(candidate);
    setNewPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setCopiedCurrentPassword(false);
    setModalError(null);
  };

  const handleCopyCurrentPassword = async (passwordValue: string) => {
    if (!passwordValue) return;
    try {
      await navigator.clipboard.writeText(passwordValue);
      setCopiedCurrentPassword(true);
      setTimeout(() => setCopiedCurrentPassword(false), 2000);
    } catch {
      // Fallback silencioso si el portapapeles no está disponible
    }
  };

  const handleCloseModal = () => {
    if (isSubmitting) return;
    setSelectedCandidate(null);
    setNewPassword('');
    setConfirmPassword('');
    setModalError(null);
  };

  const handleGenerateRandomPassword = () => {
    const personalInfo = extractPersonalExclusionFromCandidate(selectedCandidate);
    const result = generateSafePasswordForUser(DEFAULT_BULK_PASSWORD_POLICY, personalInfo);
    setNewPassword(result);
    setConfirmPassword(result);
    setShowPassword(true);
    setModalError(null);
  };

  const handleSetEmailAsPassword = () => {
    if (!selectedCandidate) return;
    const email = selectedCandidate.user_email || selectedCandidate.datosPersonales?.email || '';
    if (!email) return;
    const upperEmail = email.trim().toUpperCase();
    setNewPassword(upperEmail);
    setConfirmPassword(upperEmail);
    setShowPassword(true);
    setModalError(null);
  };

  const handleSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidate) return;

    setModalError(null);

    const cleanPass = newPassword.trim();
    const cleanConfirm = confirmPassword.trim();

    if (!cleanPass || !cleanConfirm) {
      setModalError('Debe ingresar y confirmar la nueva contraseña.');
      return;
    }

    if (cleanPass !== cleanConfirm) {
      setModalError('Las contraseñas ingresadas no coinciden.');
      return;
    }

    if (cleanPass.length < 4) {
      setModalError('La contraseña debe tener al menos 4 caracteres.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onUpdatePassword(selectedCandidate, cleanPass);
      handleCloseModal();
    } catch (err: any) {
      setModalError(err.message || 'Error al actualizar la contraseña.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado de la Sección de Administración de Contraseñas */}
      <div className="bg-white border border-republicano-border rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold font-condensed tracking-wider uppercase mb-2 border border-amber-200">
              <Key className="w-3.5 h-3.5 text-amber-600" /> Módulo de Seguridad y Contraseñas
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-display text-republicano-navy tracking-tight flex items-center gap-2.5">
              Administración Central de Contraseñas
            </h1>
            <p className="text-xs text-republicano-gray mt-1">
              {canUseBulkPasswordTool
                ? 'Restablecimiento individual o cambio masivo por grupos con generación criptográfica libre de datos personales.'
                : 'Gestión y restablecimiento directo de contraseñas de acceso para todos los usuarios.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="btn-republicano-secondary inline-flex items-center gap-2 px-5 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-lg transition-all cursor-pointer self-start md:self-auto hover:border-republicano-navy"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a Gestión Central</span>
          </button>
        </div>

        {/* Selector de Modo: Individual vs Masivo (exclusivo Administrador 13961491-7) */}
        {canUseBulkPasswordTool && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveMode('individual')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border font-bold font-condensed uppercase tracking-wider text-xs transition-all cursor-pointer ${
                activeMode === 'individual'
                  ? 'bg-republicano-navy text-white border-republicano-navy shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Cambio Individual de Contraseña</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMode('bulk')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border font-bold font-condensed uppercase tracking-wider text-xs transition-all cursor-pointer ${
                activeMode === 'bulk'
                  ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50 hover:border-amber-200'
              }`}
              title="Herramienta exclusiva para el administrador 13961491-7"
            >
              <Users className="w-4 h-4" />
              <span>Cambio Masivo por Grupos</span>
            </button>
          </div>
        )}
      </div>

      {activeMode === 'bulk' && canUseBulkPasswordTool ? (
        <BulkPasswordResetSection
          candidates={candidates}
          currentAdminUser={currentAdminUser}
          onBulkCompleted={onBulkCompleted}
        />
      ) : (
      <>
      {/* Barra de Búsqueda y Filtro */}
      <div className="bg-white border border-republicano-border rounded-2xl p-4 shadow-sm">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
            <Search className="w-5 h-5" />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={e => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Buscar por RUT, Nombre, Apellido, Correo o Tipo de Usuario..."
            className="w-full pl-11 pr-4 py-3 bg-republicano-light border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white text-slate-900 transition-all font-medium"
          />
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500 mt-2 px-1">
          <span>
            Mostrando <strong>{filteredCandidates.length}</strong> usuarios encontrados.
          </span>
          {totalPages > 1 && (
            <span>
              Página <strong>{currentPage}</strong> de {totalPages}
            </span>
          )}
        </div>
      </div>

      {/* Tabla con Botón Modificar a la Izquierda de cada RUT */}
      <div className="bg-white border border-republicano-border rounded-2xl shadow-sm overflow-hidden">
        {filteredCandidates.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No se encontraron usuarios"
              description={`No hay coincidencias para el criterio de búsqueda "${searchTerm}".`}
              actionText="Limpiar Búsqueda"
              onAction={() => setSearchTerm('')}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto text-left text-xs">
              <thead className="bg-republicano-light border-b border-slate-200 text-[11px] font-bold font-condensed text-republicano-navy uppercase tracking-wider">
                <tr>
                  <th scope="col" className="px-3 py-3.5 text-center w-[12%]">Modificar</th>
                  <th scope="col" className="px-3 py-3.5 w-[16%]">RUT</th>
                  <th scope="col" className="px-3 py-3.5 w-[32%]">Nombre</th>
                  <th scope="col" className="px-3 py-3.5 w-[25%]">Correo Electrónico</th>
                  <th scope="col" className="px-3 py-3.5 text-center w-[15%]">Tipo de Usuario</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {paginatedCandidates.map(c => {
                  const dp = c.datosPersonales;
                  const rut = dp?.rut || c.user_rut || 'Sin RUT';
                  const nombre = dp
                    ? `${dp.nombres} ${dp.apellido_paterno} ${dp.apellido_materno || ''}`.trim()
                    : c.username || 'Sin nombre';
                  const email = c.user_email || dp?.email || 'Sin correo';

                  return (
                    <tr key={c.user_id} className="hover:bg-amber-50/20 transition-colors">
                      {/* Botón Modificar al lado izquierdo de cada RUT */}
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenModal(c)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 font-bold font-condensed uppercase tracking-wider text-[11px] rounded-full transition-all cursor-pointer shadow-2xs hover:shadow-sm border border-amber-500"
                          style={{ backgroundColor: '#f59e0b', color: '#1e293b' }}
                          title={`Modificar contraseña de ${nombre}`}
                        >
                          <Key className="w-3.5 h-3.5 text-slate-900" />
                          <span className="text-slate-900">Modificar</span>
                        </button>
                      </td>

                      {/* RUT */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="font-mono font-bold text-xs text-slate-800 bg-slate-100 px-2.5 py-1 rounded">
                          {rut}
                        </span>
                      </td>

                      {/* Nombre */}
                      <td className="px-3 py-3 max-w-[280px]">
                        <span className="font-semibold text-slate-900 block truncate" title={nombre}>
                          {nombre}
                        </span>
                        {c.username && c.username !== nombre && (
                          <span className="text-[10px] text-slate-400 block truncate">
                            Usuario: {c.username}
                          </span>
                        )}
                      </td>

                      {/* Correo Electrónico */}
                      <td className="px-3 py-3 max-w-[240px]">
                        <span className="text-slate-700 font-mono text-xs block truncate" title={email}>
                          {email}
                        </span>
                      </td>

                      {/* Tipo de Usuario */}
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <Badge
                          variant={c.rol === 'Administrador' ? 'red' : c.rol === 'Reclutador' ? 'amber' : 'blue'}
                          size="sm"
                        >
                          {c.rol}
                        </Badge>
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
              className="btn-republicano-secondary px-4 py-1.5 rounded-full font-bold font-condensed uppercase tracking-wider disabled:opacity-40 cursor-pointer"
            >
              Anterior
            </button>
            <span className="text-slate-500 font-medium">
              Página <strong>{currentPage}</strong> de {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="btn-republicano-secondary px-4 py-1.5 rounded-full font-bold font-condensed uppercase tracking-wider disabled:opacity-40 cursor-pointer"
            >
              Siguiente
            </button>
          </div>
        )}
      </div>

      {/* Modal para Modificar la Contraseña de un Usuario */}
      <Modal
        isOpen={Boolean(selectedCandidate)}
        onClose={handleCloseModal}
        title="Modificar Contraseña de Usuario"
        maxWidth="md"
      >
        {selectedCandidate && (
          <form onSubmit={handleSubmitPassword} className="space-y-4">
            {modalError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{modalError}</span>
              </div>
            )}

            {/* Ficha Resumen del Usuario */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold bg-white px-2.5 py-0.5 rounded border border-slate-200 text-slate-800">
                  {selectedCandidate.datosPersonales?.rut || selectedCandidate.user_rut || 'Sin RUT'}
                </span>
                <Badge
                  variant={selectedCandidate.rol === 'Administrador' ? 'red' : selectedCandidate.rol === 'Reclutador' ? 'amber' : 'blue'}
                  size="sm"
                >
                  {selectedCandidate.rol}
                </Badge>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold font-condensed tracking-wider">Nombre</span>
                <span className="font-bold text-slate-800 text-sm block">
                  {selectedCandidate.datosPersonales
                    ? `${selectedCandidate.datosPersonales.nombres} ${selectedCandidate.datosPersonales.apellido_paterno} ${selectedCandidate.datosPersonales.apellido_materno || ''}`.trim()
                    : selectedCandidate.username}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold font-condensed tracking-wider">Correo Electrónico</span>
                <span className="font-mono text-slate-600 block">
                  {selectedCandidate.user_email || selectedCandidate.datosPersonales?.email || 'Sin correo'}
                </span>
              </div>

              <div className="pt-1 border-t border-slate-200/70">
                <span className="text-slate-400 block text-[10px] uppercase font-bold font-condensed tracking-wider">
                  Contraseña Actual
                </span>
                {(() => {
                  const currentPass =
                    selectedCandidate.current_password ||
                    selectedCandidate.datosPersonales?.password ||
                    '';
                  return currentPass ? (
                    <div className="mt-1 flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                      <span className="font-mono font-bold text-republicano-navy text-xs break-all">
                        {currentPass}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyCurrentPassword(currentPass)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold font-condensed uppercase tracking-wider text-slate-600 hover:text-republicano-navy hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                        title="Copiar contraseña actual"
                      >
                        {copiedCurrentPassword ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700">Copiada</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <span className="font-mono text-slate-400 italic text-xs block mt-0.5">
                      No registrada
                    </span>
                  );
                })()}
              </div>
            </div>

            {/* Atajos Rápidos */}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleGenerateRandomPassword}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 rounded-full text-[11px] font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Generar Clave Aleatoria</span>
              </button>

              <button
                type="button"
                onClick={handleSetEmailAsPassword}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 rounded-full text-[11px] font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5 text-slate-500" />
                <span>Usar Correo en Mayúsculas</span>
              </button>
            </div>

            {/* Campo Nueva Contraseña */}
            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Nueva Contraseña <span className="text-republicano-red">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Ingrese la nueva contraseña"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-900"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Campo Confirmar Nueva Contraseña */}
            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Confirmar Nueva Contraseña <span className="text-republicano-red">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Reingrese la nueva contraseña"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-900"
                  required
                />
              </div>
            </div>

            {/* Botones de Acción del Modal */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={isSubmitting}
                className="btn-republicano-secondary px-5 py-2 font-semibold text-xs rounded-full cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-republicano-primary px-6 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full shadow-sm hover:shadow-md transition-all disabled:opacity-50 cursor-pointer inline-flex items-center gap-2"
                style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
              >
                <Lock className="w-3.5 h-3.5 text-white" />
                <span className="text-white">
                  {isSubmitting ? 'Guardando...' : 'Guardar Contraseña'}
                </span>
              </button>
            </div>
          </form>
        )}
      </Modal>
      </>
      )}
    </div>
  );
};
