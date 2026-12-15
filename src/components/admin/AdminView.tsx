import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { AdminService, isProtectedUser, canModifyPersonalData, isPasswordAdmin, CreateAdminUserPayload } from '../../services/adminService';
import { DatabaseBackupService, isDatabaseBackupAdmin } from '../../services/databaseBackupService';
import { PRIVILEGED_ADMIN_RUTS_DISPLAY, isPrivilegedAdmin, isPopMailAdmin } from '../../utils/userSecurity';
import { CandidateTrackingService } from '../../services/candidateTrackingService';
import { downloadJsonFile } from '../../utils/fileDownload';
import { CompleteCandidateProfile, DatosPersonales } from '../../types/curriculum.types';
import { UserRole } from '../../types/auth.types';
import { CandidateDetailModal } from './CandidateDetailModal';
import { EditPersonalDataModal } from './EditPersonalDataModal';
import { PasswordManagerSection } from './PasswordManagerSection';
import { PopMailWorkspace } from './mail/PopMailWorkspace';
import { AdminHeaderBanner } from './AdminHeaderBanner';
import { CreateUserForm } from './CreateUserForm';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';
import { Alert } from '../common/Alert';
import { 
  Users, 
  Search, 
  Eye, 
  GraduationCap, 
  Briefcase, 
  FileSpreadsheet, 
  RefreshCw, 
  Trash2,
  ShieldAlert,
  AlertTriangle,
  Check,
  Pencil
} from 'lucide-react';

export const AdminView: React.FC = () => {
  const { user } = useAuth();
  const [candidates, setCandidates] = useState<CompleteCandidateProfile[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchAuthFilter, setSearchAuthFilter] = useState<'all' | 'autorizada' | 'no_autorizada'>('all');
  const [selectedCandidate, setSelectedCandidate] = useState<CompleteCandidateProfile | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);
  const [editingCandidate, setEditingCandidate] = useState<CompleteCandidateProfile | null>(null);
  const [isEditPersonalOpen, setIsEditPersonalOpen] = useState<boolean>(false);
  const [showPasswordManager, setShowPasswordManager] = useState<boolean>(false);
  const [showPopMail, setShowPopMail] = useState<boolean>(false);
  const [isGeneratingBackup, setIsGeneratingBackup] = useState<boolean>(false);
  const [candidateToDelete, setCandidateToDelete] = useState<CompleteCandidateProfile | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isCreatingUser, setIsCreatingUser] = useState<boolean>(false);
  const [isSubmittingNewUser, setIsSubmittingNewUser] = useState<boolean>(false);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [alertMessage, setAlertMessage] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    title?: string;
    message: string;
  } | null>(null);

  const handleOpenEditPersonal = (candidate: CompleteCandidateProfile) => {
    if (!canModifyPersonalData(candidate)) {
      setAlertMessage({
        type: 'warning',
        title: 'Acción Restringida',
        message: 'No es posible modificar los datos de este usuario.',
      });
      return;
    }
    setEditingCandidate(candidate);
    setIsEditPersonalOpen(true);
  };

  const handleSavePersonalData = async (
    candidate: CompleteCandidateProfile,
    updatedData: Partial<DatosPersonales>
  ) => {
    try {
      const updated = await AdminService.updateCandidatePersonalData(candidate, updatedData);
      setCandidates(prev =>
        prev.map(c => (c.user_id === candidate.user_id ? updated : c))
      );
      if (selectedCandidate && selectedCandidate.user_id === candidate.user_id) {
        setSelectedCandidate(updated);
      }
      setAlertMessage({
        type: 'success',
        title: 'Datos Personales Actualizados',
        message: `Los datos personales de ${updated.datosPersonales?.nombres || candidate.username} fueron actualizados exitosamente.`,
      });
    } catch (err: any) {
      console.error('Error al actualizar datos personales:', err);
      setAlertMessage({
        type: 'error',
        title: 'Error al actualizar',
        message: err.message || 'No se pudo actualizar los datos personales.',
      });
      throw err;
    }
  };

  const handleRoleChange = async (candidate: CompleteCandidateProfile, newRole: UserRole) => {
    if (isProtectedUser(candidate)) {
      setAlertMessage({
        type: 'warning',
        title: 'Usuario Protegido',
        message: 'El usuario blanger está protegido y no se puede modificar su rol.',
      });
      return;
    }

    try {
      setUpdatingRoleId(candidate.user_id);
      await AdminService.updateUserRole(candidate.user_id, newRole);
      setCandidates(prev =>
        prev.map(c => (c.user_id === candidate.user_id ? { ...c, rol: newRole } : c))
      );
      setAlertMessage({
        type: 'success',
        title: 'Rol Actualizado',
        message: `El usuario "${candidate.username}" ahora tiene el rol "${newRole}".`,
      });
    } catch (err: any) {
      setAlertMessage({
        type: 'error',
        title: 'Error al cambiar rol',
        message: err.message || 'No fue posible actualizar el rol del usuario.',
      });
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleToggleRole = async (candidate: CompleteCandidateProfile) => {
    if (isProtectedUser(candidate)) {
      setAlertMessage({
        type: 'warning',
        title: 'Usuario Protegido',
        message: 'El usuario blanger está protegido y no se puede modificar su rol.',
      });
      return;
    }

    // Alternar entre Usuario y Reclutador
    const nextRole: UserRole = candidate.rol === 'Reclutador' ? 'Usuario' : 'Reclutador';
    await handleRoleChange(candidate, nextRole);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await AdminService.getAllCandidates();
      setCandidates(data);
    } catch (err) {
      console.error('Error cargando candidatos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredCandidates = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();

    return candidates.filter(c => {
      if (searchAuthFilter === 'autorizada' && !c.datosPersonales?.autorizo) {
        return false;
      }
      if (searchAuthFilter === 'no_autorizada' && Boolean(c.datosPersonales?.autorizo)) {
        return false;
      }

      if (!term) return true;

      const usernameMatch = (c.username || '').toLowerCase().includes(term);
      const emailMatch = (c.user_email || '').toLowerCase().includes(term);

      const rutMatch = (c.datosPersonales?.rut || c.user_rut || '').toLowerCase().includes(term);
      const fullName = c.datosPersonales
        ? `${c.datosPersonales.nombres} ${c.datosPersonales.apellido_paterno} ${c.datosPersonales.apellido_materno || ''}`.toLowerCase()
        : '';
      const nameMatch = fullName.includes(term);

      return usernameMatch || emailMatch || rutMatch || nameMatch;
    });
  }, [candidates, searchTerm, searchAuthFilter]);

  const metrics = useMemo(() => {
    const total = candidates.length;
    const conFicha = candidates.filter(c => c.datosPersonales !== null).length;
    const autorizadas = candidates.filter(c => Boolean(c.datosPersonales?.autorizo)).length;
    const noAutorizadas = total - autorizadas;
    const totalPostitulos = candidates.reduce((acc, c) => acc + c.postitulos.length, 0);
    const totalExp = candidates.reduce((acc, c) => acc + c.experiencias.length, 0);
    return { total, conFicha, autorizadas, noAutorizadas, totalPostitulos, totalExp };
  }, [candidates]);

  const handleOpenDetail = (candidate: CompleteCandidateProfile) => {
    setSelectedCandidate(candidate);
    setIsDetailOpen(true);
    CandidateTrackingService.logCandidateClick(candidate, user).catch(err => {
      console.warn('Error al registrar visualización de ficha:', err);
    });
  };

  const handleRequestDelete = (candidate: CompleteCandidateProfile) => {
    if (isProtectedUser(candidate)) {
      setAlertMessage({
        type: 'error',
        title: 'Acción no permitida',
        message: 'El usuario "blanger" está protegido por el sistema y no puede ser eliminado.',
      });
      return;
    }
    setCandidateToDelete(candidate);
  };

  const handleCancelDelete = () => {
    if (isDeleting) return;
    setCandidateToDelete(null);
  };

  const handleConfirmDelete = async () => {
    if (!candidateToDelete) return;

    if (isProtectedUser(candidateToDelete)) {
      setAlertMessage({
        type: 'error',
        title: 'Acción no permitida',
        message: 'El usuario "blanger" está protegido por el sistema y no puede ser eliminado.',
      });
      setCandidateToDelete(null);
      return;
    }

    try {
      setIsDeleting(true);
      await AdminService.deleteCandidate(candidateToDelete);

      setCandidates(prev => prev.filter(c => c.user_id !== candidateToDelete.user_id));

      setAlertMessage({
        type: 'success',
        title: 'Cliente eliminado',
        message: `El cliente "${candidateToDelete.username}" y sus antecedentes curriculares fueron eliminados exitosamente.`,
      });
      setCandidateToDelete(null);
    } catch (err: any) {
      console.error('Error al eliminar cliente:', err);
      setAlertMessage({
        type: 'error',
        title: 'Error de eliminación',
        message: err.message || 'No se pudo eliminar el cliente. Por favor intente nuevamente.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreateUser = async (payload: CreateAdminUserPayload) => {
    setIsSubmittingNewUser(true);
    setAlertMessage(null);
    try {
      const created = await AdminService.createCandidate(payload, user);
      setCandidates(prev => [created, ...prev]);
      setIsCreatingUser(false);
      setAlertMessage({
        type: 'success',
        title: 'Nuevo Usuario Registrado',
        message: `Se ingresó exitosamente a ${payload.nombres} ${payload.apellido_paterno} (RUT: ${created.user_rut}). Contraseña inicial: ${payload.email.trim().toUpperCase()}`,
      });
    } finally {
      setIsSubmittingNewUser(false);
    }
  };

  const handleAdminUpdatePassword = async (candidate: CompleteCandidateProfile, newPass: string) => {
    try {
      await AdminService.adminResetUserPassword(
        candidate.user_id,
        candidate.datosPersonales?.rut || candidate.user_rut,
        newPass,
        user
      );
      const cleanNewPass = newPass.trim();
      setCandidates(prev =>
        prev.map(item =>
          item.user_id === candidate.user_id
            ? {
                ...item,
                current_password: cleanNewPass,
                datosPersonales: item.datosPersonales
                  ? { ...item.datosPersonales, password: cleanNewPass }
                  : null,
              }
            : item
        )
      );
      setAlertMessage({
        type: 'success',
        title: 'Contraseña Actualizada',
        message: `La contraseña de ${candidate.datosPersonales?.nombres || candidate.username} fue actualizada exitosamente.`,
      });
    } catch (err: any) {
      setAlertMessage({
        type: 'error',
        title: 'Error de Seguridad',
        message: err.message || 'No se pudo actualizar la contraseña.',
      });
      throw err;
    }
  };

  const handleDownloadDatabaseBackup = async () => {
    if (!isDatabaseBackupAdmin(user)) {
      setAlertMessage({
        type: 'error',
        title: 'Acceso Restringido',
        message: `El respaldo de la base de datos es exclusivo para administradores autorizados (${PRIVILEGED_ADMIN_RUTS_DISPLAY.join(', ')}).`,
      });
      return;
    }

    try {
      setIsGeneratingBackup(true);
      setAlertMessage(null);
      const { payload, jsonContent, filename } = await DatabaseBackupService.generateDatabaseBackup(user);
      downloadJsonFile(jsonContent, filename);

      const { counts, warnings } = payload.metadata;
      const summary = `Archivo "${filename}" descargado con ${counts.total_records} registros totales (${counts.perfiles_usuarios} usuarios, ${counts.datos_personales} fichas personales, ${counts.postitulos} postítulos, ${counts.experiencia_laboral} experiencias y ${counts.candidatos_clics_log} logs de clics).`;

      setAlertMessage({
        type: warnings.length > 0 ? 'warning' : 'success',
        title: 'Respaldo JSON Generado',
        message: warnings.length > 0 ? `${summary} Advertencia: ${warnings.join(' ')}` : summary,
      });
    } catch (err: any) {
      console.error('Error al generar respaldo JSON de la base de datos:', err);
      setAlertMessage({
        type: 'error',
        title: 'Error al Generar Respaldo',
        message: err?.message || 'No fue posible generar el archivo JSON de respaldo de la base de datos.',
      });
    } finally {
      setIsGeneratingBackup(false);
    }
  };

  if (showPopMail && isPopMailAdmin(user)) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <PopMailWorkspace
          currentAdminUser={user}
          onBack={() => setShowPopMail(false)}
        />
      </div>
    );
  }

  if (showPasswordManager) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        {alertMessage && (
          <Alert
            type={alertMessage.type}
            title={alertMessage.title}
            message={alertMessage.message}
            onClose={() => setAlertMessage(null)}
          />
        )}
        <PasswordManagerSection
          candidates={candidates}
          currentAdminUser={user}
          onBack={() => setShowPasswordManager(false)}
          onUpdatePassword={handleAdminUpdatePassword}
          onBulkCompleted={({ updated, failed }) => {
            setAlertMessage({
              type: failed > 0 ? 'warning' : 'success',
              title: 'Cambio Masivo de Contraseñas Finalizado',
              message:
                failed > 0
                  ? `Se actualizaron ${updated} contraseñas correctamente y ${failed} presentaron error.`
                  : `Se actualizaron exitosamente ${updated} contraseñas con claves seguras únicas.`,
            });
            loadData();
          }}
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Alerta de Estado */}
      {alertMessage && (
        <Alert
          type={alertMessage.type}
          title={alertMessage.title}
          message={alertMessage.message}
          onClose={() => setAlertMessage(null)}
        />
      )}

      {/* Encabezado */}
      <AdminHeaderBanner
        isPrivilegedBanner={isPrivilegedAdmin(user)}
        canDownloadBackup={isDatabaseBackupAdmin(user)}
        canManagePasswords={isPasswordAdmin(user)}
        canAccessPopMail={isPopMailAdmin(user)}
        isLoadingData={loading}
        isGeneratingBackup={isGeneratingBackup}
        onCreateUser={() => {
          setIsCreatingUser(true);
          setShowPasswordManager(false);
          setShowPopMail(false);
          setAlertMessage(null);
        }}
        onRefreshData={loadData}
        onOpenPopMail={() => {
          setShowPopMail(true);
          setShowPasswordManager(false);
          setIsCreatingUser(false);
          setAlertMessage(null);
        }}
        onDownloadBackup={handleDownloadDatabaseBackup}
        onOpenPasswordManager={() => {
          setShowPasswordManager(true);
          setShowPopMail(false);
          setIsCreatingUser(false);
          setAlertMessage(null);
        }}
      />

      {/* Formulario en el Frame Central para Ingresar Nuevo Usuario */}
      {isCreatingUser && (
        <CreateUserForm
          onSubmit={handleCreateUser}
          onCancel={() => setIsCreatingUser(false)}
          isSubmitting={isSubmittingNewUser}
        />
      )}

      {/* Tarjetas de Métricas Administrativas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold font-condensed text-slate-500 uppercase tracking-wider">Total Usuarios</span>
            <Users className="w-5 h-5 text-republicano-navy" />
          </div>
          <p className="text-3xl font-black font-display text-republicano-navy mt-2">{metrics.total}</p>
          <span className="text-[11px] text-slate-400 mt-1 block">Cuentas creadas</span>
        </div>

        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold font-condensed text-slate-500 uppercase tracking-wider">Fichas con RUN</span>
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-3xl font-black font-display text-emerald-700 mt-2">{metrics.conFicha}</p>
          <span className="text-[11px] text-slate-400 mt-1 block">Candidatos identificados</span>
        </div>

        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold font-condensed text-slate-500 uppercase tracking-wider">Total Postítulos</span>
            <GraduationCap className="w-5 h-5 text-republicano-blue" />
          </div>
          <p className="text-3xl font-black font-display text-republicano-blue mt-2">{metrics.totalPostitulos}</p>
          <span className="text-[11px] text-slate-400 mt-1 block">Acreditaciones registradas</span>
        </div>

        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold font-condensed text-slate-500 uppercase tracking-wider">Experiencias</span>
            <Briefcase className="w-5 h-5 text-republicano-red" />
          </div>
          <p className="text-3xl font-black font-display text-republicano-red mt-2">{metrics.totalExp}</p>
          <span className="text-[11px] text-slate-400 mt-1 block">Cargos declarados</span>
        </div>
      </div>

      {/* Barra de Búsqueda en Tiempo Real y Filtro de Autorización */}
      <div className="bg-white border border-republicano-border rounded-2xl p-4 shadow-sm space-y-3">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
            <Search className="w-5 h-5" />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Buscar por RUN (ej: 12345678-9), Nombre, Apellido, Usuario o Correo..."
            className="w-full pl-11 pr-4 py-3 bg-republicano-light border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white text-slate-900 transition-all font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchAuthFilter('all')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold font-condensed uppercase tracking-wider transition-all cursor-pointer ${
                searchAuthFilter === 'all'
                  ? 'bg-republicano-navy text-white border-republicano-navy shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span>Todas</span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${searchAuthFilter === 'all' ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
                {metrics.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSearchAuthFilter('autorizada')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold font-condensed uppercase tracking-wider transition-all cursor-pointer ${
                searchAuthFilter === 'autorizada'
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-200'
              }`}
            >
              <span>Ficha Autorizada para Búsqueda</span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${searchAuthFilter === 'autorizada' ? 'bg-black/15 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
                {metrics.autorizadas}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSearchAuthFilter('no_autorizada')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold font-condensed uppercase tracking-wider transition-all cursor-pointer ${
                searchAuthFilter === 'no_autorizada'
                  ? 'bg-slate-700 text-white border-slate-800 shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span>No Autorizada para Búsqueda</span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${searchAuthFilter === 'no_autorizada' ? 'bg-black/20 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
                {metrics.noAutorizadas}
              </span>
            </button>
          </div>

          {(searchTerm || searchAuthFilter !== 'all') && (
            <p className="text-xs text-slate-500 px-1">
              Mostrando <strong>{filteredCandidates.length}</strong> de {candidates.length} usuarios.
            </p>
          )}
        </div>
      </div>

      {/* Tabla de Usuarios */}
      <div className="bg-white border border-republicano-border rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center">
            <LoadingSpinner message="Cargando registro general de usuarios..." />
          </div>
        ) : filteredCandidates.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No se encontraron usuarios"
              description={
                searchTerm
                  ? `No hay coincidencias para el criterio de búsqueda "${searchTerm}".`
                  : 'No hay usuarios que coincidan con el filtro de autorización seleccionado.'
              }
              actionText="Limpiar Filtros"
              onAction={() => {
                setSearchTerm('');
                setSearchAuthFilter('all');
              }}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto text-left text-xs">
              <thead className="bg-republicano-light border-b border-slate-200 text-[11px] font-bold font-condensed text-republicano-navy uppercase tracking-wider">
                <tr>
                  <th scope="col" className="px-3 py-3.5 w-[20%]">Usuario / Correo</th>
                  <th scope="col" className="px-2.5 py-3.5 w-[10%]">Rol</th>
                  <th scope="col" className="px-2.5 py-3.5 w-[13%]">RUN</th>
                  <th scope="col" className="px-3 py-3.5 w-[24%]">Nombre Completo</th>
                  <th scope="col" className="px-3 py-3.5 text-right w-[33%]">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredCandidates.map(c => {
                  const dp = c.datosPersonales;
                  const fullName = dp
                    ? `${dp.nombres} ${dp.apellido_paterno} ${dp.apellido_materno || ''}`.trim()
                    : 'Sin datos personales';

                  return (
                    <tr key={c.user_id} className="hover:bg-blue-50/30 transition-colors">
                      {/* Usuario / Email */}
                      <td className="px-3 py-3 max-w-[200px]">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate" title={c.username}>{c.username}</div>
                            <div className="text-[11px] text-slate-400 truncate" title={c.user_email}>{c.user_email}</div>
                          </div>
                          {canModifyPersonalData(c) && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditPersonal(c)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-republicano-navy bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 transition-all cursor-pointer shrink-0 shadow-2xs"
                              title="Modificar Datos Personales del Candidato"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Rol y Autorización de Búsqueda */}
                      <td className="px-2.5 py-3 whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-start">
                          <Badge
                            variant={c.rol === 'Administrador' ? 'red' : c.rol === 'Reclutador' ? 'amber' : 'blue'}
                            size="sm"
                          >
                            {c.rol}
                          </Badge>
                          {dp?.autorizo ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200" title="Autorizado para búsquedas profesionales en Reclutamiento">
                              ✓ Búsqueda
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200" title="No autorizado para búsquedas (no visible en reclutamiento)">
                              No autorizada
                            </span>
                          )}
                        </div>
                      </td>

                      {/* RUN */}
                      <td className="px-2.5 py-3 whitespace-nowrap">
                        {(dp?.rut || c.user_rut) ? (
                          <span className="font-mono font-bold text-xs text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                            {dp?.rut || c.user_rut}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">No registrado</span>
                        )}
                      </td>

                      {/* Nombre Completo */}
                      <td className="px-3 py-3 max-w-[240px]">
                        <span
                          className={`block truncate ${dp ? 'font-semibold text-slate-900' : 'text-slate-400 italic'}`}
                          title={fullName}
                        >
                          {fullName}
                        </span>
                        {dp?.comuna && (
                          <span className="text-[11px] text-slate-400 block font-normal truncate" title={`${dp.comuna}, ${dp.region}`}>
                            {dp.comuna}, {dp.region}
                          </span>
                        )}
                      </td>

                      {/* Acciones */}
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Botón con icono check para modificar tipo de usuario (Usuario, Reclutador) */}
                          {!isProtectedUser(c) && (
                            <button
                              type="button"
                              onClick={() => handleToggleRole(c)}
                              disabled={updatingRoleId === c.user_id}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 font-bold font-condensed uppercase tracking-wider text-[11px] rounded-full transition-all shadow-xs cursor-pointer ${
                                c.rol === 'Reclutador'
                                    ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300'
                                    : 'bg-slate-100 hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-200 hover:border-amber-300'
                              } ${updatingRoleId === c.user_id ? 'opacity-50 cursor-wait' : ''}`}
                              title={
                                c.rol === 'Reclutador'
                                  ? 'Rol actual: Reclutador. Clic para cambiar a Usuario'
                                  : 'Rol actual: Usuario. Clic para cambiar a Reclutador'
                              }
                            >
                              <Check className={`w-3.5 h-3.5 shrink-0 ${c.rol === 'Reclutador' ? 'text-amber-700 font-black' : 'text-slate-400'}`} />
                              <span>{c.rol === 'Reclutador' ? 'Reclutador' : 'Hacer Reclutador'}</span>
                            </button>
                          )}

                          {/* Botón para Modificar Datos Personales del Candidato/Reclutador */}
                          {canModifyPersonalData(c) && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditPersonal(c)}
                              className="btn-republicano-secondary inline-flex items-center gap-1 px-2.5 py-1.5 font-bold font-condensed uppercase tracking-wider text-[11px] rounded-full transition-all cursor-pointer hover:border-republicano-navy hover:text-republicano-navy"
                              title="Modificar Datos Personales del Candidato"
                            >
                              <Pencil className="w-3.5 h-3.5 shrink-0 text-slate-600" />
                              <span>Modificar Datos</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOpenDetail(c)}
                            className="btn-republicano-secondary inline-flex items-center gap-1 px-2.5 py-1.5 font-bold font-condensed uppercase tracking-wider text-[11px] rounded-full transition-all cursor-pointer"
                            title="Ver Ficha Completa"
                          >
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                            <span>Ver Ficha</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRequestDelete(c)}
                            disabled={isProtectedUser(c)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 font-bold font-condensed uppercase tracking-wider text-[11px] rounded-full transition-all shadow-xs ${
                              isProtectedUser(c)
                                ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
                                : 'btn-republicano-red cursor-pointer hover:shadow-md'
                            }`}
                            title={
                              isProtectedUser(c)
                                ? 'Cuenta protegida: el usuario blanger no puede ser eliminado'
                                : `Eliminar datos completos de ${c.username}`
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Eliminar</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Ficha Completa */}
      <CandidateDetailModal
        candidate={selectedCandidate}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        onRequestDelete={handleRequestDelete}
        onEditPersonal={handleOpenEditPersonal}
      />

      {/* Modal Modificar Datos Personales */}
      <EditPersonalDataModal
        candidate={editingCandidate}
        isOpen={isEditPersonalOpen}
        onClose={() => {
          setIsEditPersonalOpen(false);
          setEditingCandidate(null);
        }}
        onSave={handleSavePersonalData}
      />

      {/* Modal Confirmación de Eliminación */}
      <Modal
        isOpen={!!candidateToDelete}
        onClose={handleCancelDelete}
        title="Confirmar Eliminación de Usuario y Datos Completos"
        maxWidth="md"
      >
        {candidateToDelete && (
          <div className="space-y-4">
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-rose-800 leading-relaxed">
                <p className="font-bold text-sm mb-1 text-rose-900">¿Está seguro de eliminar este usuario?</p>
                Esta acción eliminará de forma irreversible al usuario del sistema junto con <strong>todos sus antecedentes curriculares</strong> registrados (datos personales, {candidateToDelete.postitulos.length} postítulo(s) y {candidateToDelete.experiencias.length} experiencia(s) laboral(es)).
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-2">
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium">Usuario:</span>
                <span className="font-bold text-slate-900 text-sm">{candidateToDelete.username}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium">Correo:</span>
                <span className="font-semibold text-slate-800">{candidateToDelete.user_email || 'Sin correo registrado'}</span>
              </div>
              {candidateToDelete.datosPersonales?.rut && (
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">RUN:</span>
                  <span className="font-mono font-bold text-slate-900 bg-slate-200/60 px-2 py-0.5 rounded">{candidateToDelete.datosPersonales.rut}</span>
                </div>
              )}
              {candidateToDelete.datosPersonales && (
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Nombre Completo:</span>
                  <span className="font-semibold text-slate-800">
                    {`${candidateToDelete.datosPersonales.nombres} ${candidateToDelete.datosPersonales.apellido_paterno} ${candidateToDelete.datosPersonales.apellido_materno || ''}`.trim()}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center py-1 text-slate-600">
                <span>Registros curriculares:</span>
                <span className="font-semibold text-rose-700">
                  {candidateToDelete.postitulos.length} postítulo(s) • {candidateToDelete.experiencias.length} exp. laboral(es)
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleCancelDelete}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-bold font-condensed uppercase tracking-wider text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold font-condensed uppercase tracking-wider text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Eliminando...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Sí, Eliminar Datos Completos</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
