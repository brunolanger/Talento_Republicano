import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { CurriculumService } from '../../services/curriculumService';
import { DatosPersonales, Postitulo, ExperienciaLaboral } from '../../types/curriculum.types';
import { PersonalDataForm } from './PersonalDataForm';
import { PostitulosSection } from './PostitulosSection';
import { ExperienciasSection } from './ExperienciasSection';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { CheckCircle2, User, GraduationCap, Briefcase, FileCheck } from 'lucide-react';

export const CandidatePortal: React.FC = () => {
  const { user } = useAuth();
  const [datosPersonales, setDatosPersonales] = useState<DatosPersonales | null>(null);
  const [postitulos, setPostitulos] = useState<Postitulo[]>([]);
  const [experiencias, setExperiencias] = useState<ExperienciaLaboral[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [savingPersonal, setSavingPersonal] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<'personal' | 'postitulos' | 'experiencias'>('personal');

  const loadData = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const dp = await CurriculumService.getDatosPersonales(user.id);
      setDatosPersonales(dp);

      if (dp?.rut) {
        const [pos, exp] = await Promise.all([
          CurriculumService.getPostitulos(dp.rut),
          CurriculumService.getExperiencias(dp.rut),
        ]);
        setPostitulos(pos);
        setExperiencias(exp);
      }
    } catch (err) {
      console.error('Error cargando antecedentes curriculares:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleSavePersonalData = async (data: Partial<DatosPersonales>) => {
    if (!user) return;
    setSavingPersonal(true);
    try {
      const saved = await CurriculumService.upsertDatosPersonales(user.id, data);
      setDatosPersonales(saved);
      // Recargar postitulos y experiencias vinculadas al nuevo/confirmado rut
      if (saved.rut) {
        const [pos, exp] = await Promise.all([
          CurriculumService.getPostitulos(saved.rut),
          CurriculumService.getExperiencias(saved.rut),
        ]);
        setPostitulos(pos);
        setExperiencias(exp);
      }
    } finally {
      setSavingPersonal(false);
    }
  };

  const handleSavePostitulo = async (item: Partial<Postitulo>) => {
    if (!datosPersonales?.rut) return;
    await CurriculumService.savePostitulo(datosPersonales.rut, item);
    const updated = await CurriculumService.getPostitulos(datosPersonales.rut);
    setPostitulos(updated);
  };

  const handleDeletePostitulo = async (id: string) => {
    await CurriculumService.deletePostitulo(id);
    if (datosPersonales?.rut) {
      const updated = await CurriculumService.getPostitulos(datosPersonales.rut);
      setPostitulos(updated);
    }
  };

  const handleSaveExperiencia = async (item: Partial<ExperienciaLaboral>) => {
    if (!datosPersonales?.rut) return;
    await CurriculumService.saveExperiencia(datosPersonales.rut, item);
    const updated = await CurriculumService.getExperiencias(datosPersonales.rut);
    setExperiencias(updated);
  };

  const handleDeleteExperiencia = async (id: string) => {
    await CurriculumService.deleteExperiencia(id);
    if (datosPersonales?.rut) {
      const updated = await CurriculumService.getExperiencias(datosPersonales.rut);
      setExperiencias(updated);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner message="Cargando tu ficha curricular..." size="lg" />
      </div>
    );
  }

  const hasRut = Boolean(datosPersonales?.rut);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Banner de Bienvenida y Estado del Currículum */}
      <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold tracking-wider uppercase mb-2">
              <FileCheck className="w-3.5 h-3.5 text-blue-200" /> Plataforma de Respaldo Curricular
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Bienvenido, {datosPersonales?.nombres || user?.username}
            </h1>
            <p className="text-blue-100 text-sm mt-1 max-w-xl">
              Mantén actualizados tus antecedentes personales, diplomados o postítulos y tu trayectoria laboral para procesos de selección y respaldo institucional.
            </p>
          </div>

          {/* Tarjetas de Resumen de Progreso */}
          <div className="grid grid-cols-3 gap-3 bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/10 text-center">
            <div className="p-2">
              <span className="block text-2xl font-black">
                {hasRut ? '1' : '0'}
              </span>
              <span className="text-[11px] text-blue-200 font-medium">RUN Asociado</span>
            </div>
            <div className="p-2 border-x border-white/10">
              <span className="block text-2xl font-black">
                {postitulos.length}
              </span>
              <span className="text-[11px] text-blue-200 font-medium">Postítulos</span>
            </div>
            <div className="p-2">
              <span className="block text-2xl font-black">
                {experiencias.length}
              </span>
              <span className="text-[11px] text-blue-200 font-medium">Experiencias</span>
            </div>
          </div>
        </div>
      </div>

      {/* Selector de Secciones Curriculares */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('personal')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${
            activeSubTab === 'personal'
              ? 'bg-blue-800 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <User className="w-4 h-4" />
          <span>1. Datos Personales</span>
          {hasRut && (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('postitulos')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${
            activeSubTab === 'postitulos'
              ? 'bg-blue-800 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>2. Postítulos ({postitulos.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('experiencias')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${
            activeSubTab === 'experiencias'
              ? 'bg-blue-800 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>3. Experiencia Laboral ({experiencias.length})</span>
        </button>
      </div>

      {/* Contenido de la sección activa */}
      <div>
        {activeSubTab === 'personal' && (
          <PersonalDataForm
            initialData={datosPersonales}
            onSave={handleSavePersonalData}
            isSaving={savingPersonal}
          />
        )}

        {activeSubTab === 'postitulos' && (
          <PostitulosSection
            rut={datosPersonales?.rut || null}
            postitulos={postitulos}
            onSavePostitulo={handleSavePostitulo}
            onDeletePostitulo={handleDeletePostitulo}
            isLoading={loading}
          />
        )}

        {activeSubTab === 'experiencias' && (
          <ExperienciasSection
            rut={datosPersonales?.rut || null}
            experiencias={experiencias}
            onSaveExperiencia={handleSaveExperiencia}
            onDeleteExperiencia={handleDeleteExperiencia}
            isLoading={loading}
          />
        )}
      </div>
    </div>
  );
};
