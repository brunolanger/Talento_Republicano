import React, { useState, useEffect, useMemo } from 'react';
import { AdminService } from '../../services/adminService';
import { CompleteCandidateProfile } from '../../types/curriculum.types';
import { CandidateDetailModal } from './CandidateDetailModal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { 
  Users, 
  Search, 
  Eye, 
  ShieldCheck, 
  GraduationCap, 
  Briefcase, 
  FileSpreadsheet, 
  RefreshCw 
} from 'lucide-react';

export const AdminView: React.FC = () => {
  const [candidates, setCandidates] = useState<CompleteCandidateProfile[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCandidate, setSelectedCandidate] = useState<CompleteCandidateProfile | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);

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

  return (
    <div className="max-w-7xl mx-auto space-y-6">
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
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-republicano-light hover:bg-slate-200 text-republicano-navy font-bold font-condensed uppercase tracking-wider text-xs rounded-full transition-colors self-start md:self-auto border border-slate-200"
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
                        <button
                          onClick={() => handleOpenDetail(c)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-republicano-light hover:bg-republicano-navy hover:text-white text-republicano-navy font-bold font-condensed uppercase tracking-wider text-xs rounded-full transition-all"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver Ficha</span>
                        </button>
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
      />
    </div>
  );
};
