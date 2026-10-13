import React, { useState, useEffect, useMemo } from 'react';
import { AdminService, isProtectedUser } from '../../services/adminService';
import { CompleteCandidateProfile } from '../../types/curriculum.types';
import { CandidateDetailModal } from './CandidateDetailModal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';
import { Alert } from '../common/Alert';
import { 
  Users, 
  Search, 
  Eye, 
  ShieldCheck, 
  GraduationCap, 
  Briefcase, 
  FileSpreadsheet, 
  RefreshCw,
  Trash2,
  ShieldAlert,
  AlertTriangle
} from 'lucide-react';

export const AdminView: React.FC = () => {
  const [candidates, setCandidates] = useState<CompleteCandidateProfile[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCandidate, setSelectedCandidate] = useState<CompleteCandidateProfile | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);
  const [candidateToDelete, setCandidateToDelete] = useState<CompleteCandidateProfile | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [alertMessage, setAlertMessage] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    title?: string;
    message: string;
  } | null>(null);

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
    if (!searchTerm.trim()) return candidates;

    const term = searchTerm.toLowerCase().trim();
    return candidates.filter(c => {
      const usernameMatch = c.username.toLowerCase().includes(term);
      const emailMatch = c.user_email.toLowerCase().includes(term);
      
      const rutMatch = c.datosPersonales?.rut.toLowerCase().includes(term) ?? false;
      const fullName = c.datosPersonales
        ? `${c.datosPersonales.nombres} ${c.datosPersonales.apellido_paterno} ${c.datosPersonales.apellido_materno || ''}`.toLowerCase()
        : '';
      const nameMatch = fullName.includes(term);

      return usernameMatch || emailMatch || rutMatch || nameMatch;
    });
  }, [candidates, searchTerm]);

  const metrics = useMemo(() => {
    const total = candidates.length;
    const conFicha = candidates.filter(c => c.datosPersonales !== null).length;
    const totalPostitulos = candidates.reduce((acc, c) => acc + c.postitulos.length, 0);
    const totalExp = candidates.reduce((acc, c) => acc + c.experiencias.length, 0);
    return { total, conFicha, totalPostitulos, totalExp };
  }, [candidates]);

  const handleOpenDetail = (candidate: CompleteCandidateProfile) => {
    setSelectedCandidate(candidate);
    setIsDetailOpen(true);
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

        <button
          onClick={loadData}
          disabled={loading}
          className="btn-republicano-secondary inline-flex items-center gap-2 px-5 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full transition-colors self-start md:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualizar Datos</span>
        </button>
      </div>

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

      {/* Barra de Búsqueda en Tiempo Real */}
      <div className="bg-white border border-republicano-border rounded-2xl p-4 shadow-sm">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
            <Search className="w-5 h-5" />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Buscar por RUN (ej: 13961491-7), Nombre, Apellido, Usuario o Correo..."
            className="w-full pl-11 pr-4 py-3 bg-republicano-light border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white text-slate-900 transition-all font-medium"
          />
        </div>
        {searchTerm && (
          <p className="text-xs text-slate-500 mt-2 px-1">
            Mostrando <strong>{filteredCandidates.length}</strong> de {candidates.length} usuarios encontrados.
          </p>
        )}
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
              description={`No hay coincidencias para el criterio de búsqueda "${searchTerm}".`}
              actionText="Limpiar Búsqueda"
              onAction={() => setSearchTerm('')}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-republicano-light border-b border-slate-200 text-xs font-bold font-condensed text-republicano-navy uppercase tracking-wider">
                <tr>
                  <th scope="col" className="px-6 py-4">Usuario / Correo</th>
                  <th scope="col" className="px-6 py-4">Rol</th>
                  <th scope="col" className="px-6 py-4">RUN</th>
                  <th scope="col" className="px-6 py-4">Nombre Completo</th>
                  <th scope="col" className="px-6 py-4 text-center">Postítulos</th>
                  <th scope="col" className="px-6 py-4 text-center">Experiencias</th>
                  <th scope="col" className="px-6 py-4 text-right">Acciones</th>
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
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{c.username}</div>
                        <div className="text-xs text-slate-400">{c.user_email}</div>
                      </td>

                      {/* Rol */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge
                          variant={c.rol === 'Administrador' ? 'red' : c.rol === 'Reclutador' ? 'amber' : 'blue'}
                          size="sm"
                        >
                          {c.rol}
                        </Badge>
                      </td>

                      {/* RUN */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        {dp?.rut ? (
                          <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded">
                            {dp.rut}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 italic">No registrado</span>
                        )}
                      </td>

                      {/* Nombre Completo */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={dp ? 'font-semibold text-slate-900' : 'text-slate-400 italic'}>
                          {fullName}
                        </span>
                        {dp?.comuna && (
                          <span className="text-xs text-slate-400 block font-normal">
                            {dp.comuna}, {dp.region}
                          </span>
                        )}
                      </td>

                      {/* Postítulos */}
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold font-condensed ${
                          c.postitulos.length > 0
                            ? 'bg-blue-100 text-republicano-blue'
                            : 'bg-slate-100 text-slate-500'
                        }`}>
                          {c.postitulos.length}
                        </span>
                      </td>

                      {/* Experiencias */}
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold font-condensed ${
                          c.experiencias.length > 0
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-500'
                        }`}>
                          {c.experiencias.length} ({c.totalExperienciaAnos || 0}a)
                        </span>
                      </td>

                      {/* Acciones */}
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(c)}
                            className="btn-republicano-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full transition-all cursor-pointer"
                            title="Ver Ficha Completa"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver Ficha</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRequestDelete(c)}
                            disabled={isProtectedUser(c)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full transition-all shadow-xs ${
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
                            <Trash2 className="w-3.5 h-3.5" />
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
