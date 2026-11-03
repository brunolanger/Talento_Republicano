import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { CurriculumService } from '../../services/curriculumService';
import { DatosPersonales, Postitulo, ExperienciaLaboral } from '../../types/curriculum.types';
import { PersonalDataForm } from './PersonalDataForm';
import { PostitulosSection } from './PostitulosSection';
import { ExperienciasSection } from './ExperienciasSection';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { CheckCircle2, User, GraduationCap, Briefcase, Shield } from 'lucide-react';

export const CandidatePortal: React.FC = () => {
  const { user } = useAuth();
  const [datosPersonales, setDatosPersonales] = useState<DatosPersonales | null>(null);
  const [postitulos, setPostitulos] = useState<Postitulo[]>([]);
  const [experiencias, setExperiencias] = useState<ExperienciaLaboral[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [savingPersonal, setSavingPersonal] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<'personal' | 'postitulos' | 'experiencias'>('personal');

  const effectiveRut = datosPersonales?.rut || user?.rut || null;

  const loadData = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const dp = await CurriculumService.getDatosPersonales(user.id, user.rut);
      setDatosPersonales(dp);

      const candidateRut = dp?.rut || user.rut;
      if (candidateRut) {
        const [pos, exp] = await Promise.all([
          CurriculumService.getPostitulos(candidateRut),
          CurriculumService.getExperiencias(candidateRut),
        ]);
        setPostitulos(pos);
        setExperiencias(exp);
      } else {
        setPostitulos([]);
        setExperiencias([]);
      }
    } catch (err) {
      console.error('Error cargando antecedentes curriculares:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id, user?.rut]);

  const handleSavePersonalData = async (data: Partial<DatosPersonales>) => {
    if (!user) return;
    setSavingPersonal(true);
    try {
      const saved = await CurriculumService.upsertDatosPersonales(user.id, data, user.rut);
      setDatosPersonales(saved);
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
    if (!effectiveRut) return;
    await CurriculumService.savePostitulo(effectiveRut, item);
    const updated = await CurriculumService.getPostitulos(effectiveRut);
    setPostitulos(updated);
  };

  const handleDeletePostitulo = async (id: string) => {
    if (!effectiveRut) return;
    await CurriculumService.deletePostitulo(id, effectiveRut);
    const updated = await CurriculumService.getPostitulos(effectiveRut);
    setPostitulos(updated);
  };

  const handleSaveExperiencia = async (item: Partial<ExperienciaLaboral>) => {
    if (!effectiveRut) return;
    await CurriculumService.saveExperiencia(effectiveRut, item);
    const updated = await CurriculumService.getExperiencias(effectiveRut);
    setExperiencias(updated);
  };

  const handleDeleteExperiencia = async (id: string) => {
    if (!effectiveRut) return;
    await CurriculumService.deleteExperiencia(id, effectiveRut);
    const updated = await CurriculumService.getExperiencias(effectiveRut);
    setExperiencias(updated);
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner message="Cargando tu ficha curricular..." size="lg" />
      </div>
    );
  }

  const hasRut = Boolean(effectiveRut);
  const displayFullName = datosPersonales?.nombres
    ? `${datosPersonales.nombres} ${datosPersonales.apellido_paterno || ''}`.trim()
    : user?.username;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Hero Banner en el color azul exacto del logo (#2b456d) */}
      <div 
        className="rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden border-b-4 border-[#ad0e24]"
        style={{ backgroundColor: '#2b456d' }}
      >
        {/* Isotipo estrella oficial como marca de agua en blanco */}
        <img 
          src="./isotipo.svg" 
          alt="" 
          className="absolute -right-8 -bottom-8 w-60 h-60 opacity-15 pointer-events-none select-none brightness-200"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-bold font-condensed tracking-wider uppercase mb-3 text-white border border-white/20">
              <Shield className="w-3.5 h-3.5 text-white" />
              <span>Ficha Personal Exclusiva {effectiveRut ? `• RUT: ${effectiveRut}` : ''}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black font-display tracking-tight text-white drop-shadow-sm">
              Bienvenido, {displayFullName}
            </h1>
            <p className="text-blue-100 text-sm mt-2 max-w-xl font-normal leading-relaxed">
              Aquí puedes consultar y actualizar de forma privada únicamente tus antecedentes personales, certificaciones académicas y trayectoria laboral.
            </p>
          </div>

          {/* Tarjetas de Resumen de Progreso */}
          <div className="grid grid-cols-2 gap-3 bg-black/20 backdrop-blur-md p-4 rounded-2xl border border-white/20 text-center min-w-[220px]">
            <div className="p-2 border-r border-white/20">
              <span className="block text-3xl font-black font-display text-white">
                {postitulos.length}
              </span>
              <span className="text-[11px] font-condensed font-bold uppercase tracking-wider text-blue-200">
                Títulos y Postítulos
              </span>
            </div>
            <div className="p-2">
              <span className="block text-3xl font-black font-display text-white">
                {experiencias.length}
              </span>
              <span className="text-[11px] font-condensed font-bold uppercase tracking-wider text-blue-200">
                Experiencias
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Selector de Pestañas Curriculares */}
      <div className="flex items-center gap-2 border-b border-republicano-border pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('personal')}
          className={`btn-republicano-tab flex items-center gap-2 px-5 py-2.5 rounded-full font-bold font-condensed uppercase tracking-wider text-sm whitespace-nowrap transition-all cursor-pointer ${
            activeSubTab === 'personal'
              ? 'text-white shadow-md'
              : 'text-slate-600 bg-white/80 hover:shadow-sm'
          }`}
          style={activeSubTab === 'personal' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
        >
          <User className="w-4 h-4" />
          <span>1. Datos Personales</span>
          {hasRut && (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('postitulos')}
          className={`btn-republicano-tab flex items-center gap-2 px-5 py-2.5 rounded-full font-bold font-condensed uppercase tracking-wider text-sm whitespace-nowrap transition-all cursor-pointer ${
            activeSubTab === 'postitulos'
              ? 'text-white shadow-md'
              : 'text-slate-600 bg-white/80 hover:shadow-sm'
          }`}
          style={activeSubTab === 'postitulos' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
        >
          <GraduationCap className="w-4 h-4" />
          <span>2. Títulos y Postítulos ({postitulos.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('experiencias')}
          className={`btn-republicano-tab flex items-center gap-2 px-5 py-2.5 rounded-full font-bold font-condensed uppercase tracking-wider text-sm whitespace-nowrap transition-all cursor-pointer ${
            activeSubTab === 'experiencias'
              ? 'text-white shadow-md'
              : 'text-slate-600 bg-white/80 hover:shadow-sm'
          }`}
          style={activeSubTab === 'experiencias' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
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
            defaultRut={user?.rut}
            defaultEmail={user?.email}
            onSave={handleSavePersonalData}
            isSaving={savingPersonal}
          />
        )}

        {activeSubTab === 'postitulos' && (
          <PostitulosSection
            rut={effectiveRut}
            postitulos={postitulos}
            onSavePostitulo={handleSavePostitulo}
            onDeletePostitulo={handleDeletePostitulo}
            isLoading={loading}
          />
        )}

        {activeSubTab === 'experiencias' && (
          <ExperienciasSection
            rut={effectiveRut}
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
