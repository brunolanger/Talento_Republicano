import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { CurriculumService } from '../../services/curriculumService';
import { DatosPersonales, Postitulo, ExperienciaLaboral } from '../../types/curriculum.types';
import { PersonalDataForm } from './PersonalDataForm';
import { PostitulosSection } from './PostitulosSection';
import { ExperienciasSection } from './ExperienciasSection';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { CheckCircle2, User, GraduationCap, Briefcase, Shield, ShieldCheck, EyeOff, Sparkles, Trash2 } from 'lucide-react';
import { SearchConsentModal } from './SearchConsentModal';
import { DeleteAccountModal } from './DeleteAccountModal';
import { PrintMinimalistCvButton } from './PrintMinimalistCvButton';
import { Alert } from '../common/Alert';
import { generateAndPrintMinimalistCvPdf } from '../../utils/minimalistCvPdf';

export const CandidatePortal: React.FC = () => {
  const { user, deleteAccount } = useAuth();
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState<boolean>(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState<boolean>(false);
  const [datosPersonales, setDatosPersonales] = useState<DatosPersonales | null>(null);
  const [postitulos, setPostitulos] = useState<Postitulo[]>([]);
  const [experiencias, setExperiencias] = useState<ExperienciaLaboral[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [savingPersonal, setSavingPersonal] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<'personal' | 'postitulos' | 'experiencias'>('personal');
  const [isSearchConsentOpen, setIsSearchConsentOpen] = useState<boolean>(false);
  const [savingConsent, setSavingConsent] = useState<boolean>(false);
  const [consentFeedback, setConsentFeedback] = useState<{ type: 'success' | 'info'; message: string } | null>(null);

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

  const handleConfirmDeleteAccount = async (password: string) => {
    setIsDeletingAccount(true);
    try {
      await deleteAccount(password);
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleSaveSearchConsent = async (autorizo: boolean, veracidad: boolean) => {
    if (!effectiveRut || !user) return;
    try {
      setSavingConsent(true);
      const updated = await CurriculumService.updateSearchAuthorization(user.id, effectiveRut, autorizo, veracidad);
      setDatosPersonales(prev => (prev ? { ...prev, autorizo: updated.autorizo, he_leido: updated.he_leido } : updated));
      setConsentFeedback({
        type: (autorizo && veracidad) ? 'success' : 'info',
        message: (autorizo && veracidad)
          ? '¡Ficha finalizada con éxito! Declaración de veracidad confirmada y perfil autorizado para el módulo de reclutamiento.'
          : 'Ficha finalizada. Sus antecedentes se mantendrán de forma privada y no se visualizarán en el módulo de reclutamiento.',
      });
    } finally {
      setSavingConsent(false);
    }
  };

  const handlePrintMinimalistCv = () => {
    try {
      generateAndPrintMinimalistCvPdf(
        datosPersonales,
        postitulos,
        experiencias,
        effectiveRut
      );
    } catch (err: any) {
      console.error('Error al imprimir currículum minimalista:', err);
      setConsentFeedback({
        type: 'info',
        message: err?.message || 'No fue posible abrir la vista de impresión del currículum.',
      });
    }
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

          {/* Botón Solicitud de Baja Definitiva: Eliminar mi Cuenta (en color rojo institucional) */}
          <div className="flex items-center justify-center shrink-0 self-center my-2 md:my-0">
            <button
              type="button"
              onClick={() => setIsDeleteAccountOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#ad0e24] hover:bg-[#8f0b1d] border-2 border-red-400/40 text-white text-xs sm:text-sm font-bold font-condensed uppercase tracking-wider shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all cursor-pointer group"
              title="Solicitar la baja definitiva y eliminación de todos los registros de la cuenta"
            >
              <Trash2 className="w-4 h-4 text-white group-hover:rotate-12 transition-transform" />
              <span>Eliminar mi Cuenta</span>
            </button>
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

      {/* Feedback de Autorización */}
      {consentFeedback && (
        <Alert
          type={consentFeedback.type}
          title={consentFeedback.type === 'success' ? 'Autorización Confirmada' : 'Ficha Guardada de Forma Privada'}
          message={consentFeedback.message}
          onClose={() => setConsentFeedback(null)}
        />
      )}

      {/* Banner de Estado de Autorización de Búsquedas */}
      {!datosPersonales?.he_leido ? (
        <div className="bg-amber-50 border border-amber-200 rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-2.5 rounded-2xl bg-amber-500 text-white shrink-0 shadow-xs">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-amber-950">
                Ficha Curricular pendiente de finalización
              </p>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                Para definir si sus antecedentes serán considerados en búsquedas y coincidencias del equipo de reclutamiento, complete el paso final de autorización.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsSearchConsentOpen(true)}
            className="btn-republicano-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-bold font-condensed uppercase tracking-wider text-xs text-white shadow-sm hover:shadow-md transition-all cursor-pointer shrink-0"
            style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
          >
            <ShieldCheck className="w-4 h-4 text-white" />
            <span>Finalizar Ficha Profesional</span>
          </button>
        </div>
      ) : (
        <div className={`rounded-3xl p-4 sm:p-5 px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border shadow-xs ${
          datosPersonales.autorizo
            ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
            : 'bg-slate-50 border-slate-200 text-slate-800'
        }`}>
          <div className="flex items-center gap-3">
            {datosPersonales.autorizo ? (
              <div className="p-2 rounded-xl bg-emerald-600 text-white shrink-0">
                <CheckCircle2 className="w-4 h-4 text-white" />
              </div>
            ) : (
              <div className="p-2 rounded-xl bg-slate-500 text-white shrink-0">
                <EyeOff className="w-4 h-4 text-white" />
              </div>
            )}
            <div>
              <p className="text-xs sm:text-sm font-bold">
                {datosPersonales.autorizo
                  ? 'Ficha Finalizada: Autorizado para Búsquedas de Reclutamiento'
                  : 'Ficha Finalizada: No visible en el módulo de Reclutamiento'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {datosPersonales.autorizo
                  ? 'Sus antecedentes son considerados en búsquedas y coincidencias internas.'
                  : 'De no consentir, no se visualiza en el módulo de reclutamiento.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsSearchConsentOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer self-start sm:self-auto shrink-0 shadow-2xs"
          >
            <Shield className="w-3.5 h-3.5 text-slate-600" />
            <span>Gestionar Autorización</span>
          </button>
        </div>
      )}

      {/* Selector de Pestañas Curriculares + Botón Imprimir CV Minimalista */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-republicano-border pb-2">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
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

        <PrintMinimalistCvButton
          onClick={handlePrintMinimalistCv}
          disabled={!datosPersonales?.nombres && postitulos.length === 0 && experiencias.length === 0}
        />
      </div>

      {/* Contenido de la sección activa */}
      <div>
        {activeSubTab === 'personal' && (
          <PersonalDataForm
            initialData={datosPersonales}
            defaultRut={user?.rut}
            defaultEmail={user?.email}
            onSave={handleSavePersonalData}
            onTermsRejected={() => {
              setDatosPersonales(prev =>
                prev ? { ...prev, autorizo: false, he_leido: false } : prev
              );
              setConsentFeedback({
                type: 'info',
                message:
                  'Has revocado los Términos y Condiciones de uso. Tus antecedentes fueron retirados automáticamente de las búsquedas de reclutamiento.',
              });
            }}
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
            onOpenFinalizarFicha={() => setIsSearchConsentOpen(true)}
            isFichaFinalizada={Boolean(datosPersonales?.he_leido)}
            autorizoBusqueda={Boolean(datosPersonales?.autorizo)}
          />
        )}
      </div>

      {/* Modal de Solicitud de Baja Definitiva */}
      <DeleteAccountModal
        isOpen={isDeleteAccountOpen}
        onClose={() => setIsDeleteAccountOpen(false)}
        rut={effectiveRut}
        onConfirmDelete={handleConfirmDeleteAccount}
        isDeleting={isDeletingAccount}
      />

      {/* Modal de Declaración de Veracidad y Autorización para Búsquedas */}
      <SearchConsentModal
        isOpen={isSearchConsentOpen}
        onClose={() => setIsSearchConsentOpen(false)}
        initialAutorizo={Boolean(datosPersonales?.autorizo)}
        initialVeracidad={Boolean(datosPersonales?.he_leido)}
        isFirstTime={!datosPersonales?.he_leido}
        onSaveConsent={handleSaveSearchConsent}
        isSaving={savingConsent}
      />
    </div>
  );
};
