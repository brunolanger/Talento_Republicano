import React, { useState } from 'react';
import { ExperienciaLaboral, RelacionLaboral } from '../../types/curriculum.types';
import { 
  RELACIONES_LABORALES, 
  AREAS_TRABAJO_COMUNES, 
  RUBROS_COMUNES, 
  REGIONES_CHILE 
} from '../../constants/catalogs';
import { 
  Briefcase, 
  Plus, 
  Pencil, 
  Trash2, 
  Calendar, 
  Building, 
  Users, 
  Clock,
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
  EyeOff
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { 
  formatExperienceDuration, 
  sortExperienciasDesc,
  getCurrentMonthYear,
  formatMonthYearInput,
  validateExperienceDateRange,
  isPresentDate
} from '../../utils/dateCalculator';

interface ExperienciasSectionProps {
  rut: string | null;
  experiencias: ExperienciaLaboral[];
  onSaveExperiencia: (item: Partial<ExperienciaLaboral>) => Promise<void>;
  onDeleteExperiencia: (id: string) => Promise<void>;
  isLoading: boolean;
  onOpenFinalizarFicha?: () => void;
  isFichaFinalizada?: boolean;
  autorizoBusqueda?: boolean;
}

export const ExperienciasSection: React.FC<ExperienciasSectionProps> = ({
  rut,
  experiencias,
  onSaveExperiencia,
  onDeleteExperiencia,
  isLoading,
  onOpenFinalizarFicha,
  isFichaFinalizada = false,
  autorizoBusqueda = false,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<ExperienciaLaboral> | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isCurrentJob, setIsCurrentJob] = useState<boolean>(false);

  const initialFormState: Partial<ExperienciaLaboral> = {
    exp_empresa: '',
    exp_cargo: '',
    exp_tipo_cargo: 'Especialista / Profesional',
    exp_descripcion: '',
    exp_area_trabajo: '',
    exp_personas_cargo: 0,
    exp_rel_laboral: 'Código del Trabajo',
    exp_inicio: '',
    exp_fin: '',
    exp_rubro: '',
    exp_pais: 'Chile',
    exp_region: 'Metropolitana de Santiago',
  };

  const [formData, setFormData] = useState<Partial<ExperienciaLaboral>>(initialFormState);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setIsCurrentJob(false);
    setFormData(initialFormState);
    setSubmitError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: ExperienciaLaboral) => {
    setEditingItem(item);
    const isCurrent = isPresentDate(item.exp_fin) || item.exp_fin === getCurrentMonthYear();
    setIsCurrentJob(isCurrent);
    setFormData({
      ...item,
      exp_descripcion: item.exp_descripcion || '',
      exp_fin: isCurrent ? getCurrentMonthYear() : (item.exp_fin || ''),
    });
    setSubmitError(null);
    setIsModalOpen(true);
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'exp_personas_cargo' ? Number(value) : value,
    }));
  };

  const handleDateInputChange = (field: 'exp_inicio' | 'exp_fin', rawValue: string) => {
    const formatted = formatMonthYearInput(rawValue);
    setFormData(prev => ({
      ...prev,
      [field]: formatted,
    }));
  };

  const handleCurrentJobToggle = (checked: boolean) => {
    setIsCurrentJob(checked);
    setFormData(prev => ({
      ...prev,
      exp_fin: checked ? getCurrentMonthYear() : '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rut) return;

    const validation = validateExperienceDateRange(
      formData.exp_inicio || '',
      formData.exp_fin || '',
      isCurrentJob
    );

    if (!validation.isValid) {
      setSubmitError(validation.error || 'Por favor revise las fechas ingresadas');
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmitError(null);
      await onSaveExperiencia({
        ...formData,
        exp_fin: isCurrentJob ? getCurrentMonthYear() : (formData.exp_fin || '').trim(),
        id: editingItem?.id,
        rut,
      });
      setIsModalOpen(false);
    } catch (err: any) {
      console.error('Error al guardar experiencia:', err);
      setSubmitError(err.message || 'Error al guardar la experiencia laboral en la base de datos');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await onDeleteExperiencia(id);
      setDeleteConfirmId(null);
    } catch (err) {
      console.error(err);
    }
  };

  const sortedExperiencias = sortExperienciasDesc(experiencias);

  if (!rut) {
    return (
      <div className="bg-white rounded-3xl border border-republicano-border p-8 text-center shadow-sm">
        <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-base font-bold font-display text-republicano-navy mb-1">
          Identificación Requerida
        </h3>
        <p className="text-xs text-republicano-gray max-w-md mx-auto">
          Para registrar su experiencia laboral, primero debe guardar sus <strong>Datos Personales y RUN</strong> en la sección 1.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-republicano-border shadow-sm p-6 sm:p-8 space-y-6">
      {/* Encabezado y Acción */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-republicano-red" />
            <h3 className="text-xl font-black font-display text-republicano-navy">
              3. Experiencia Laboral
            </h3>
            <span className="text-xs bg-red-50 text-republicano-red font-bold font-condensed tracking-wider uppercase px-2.5 py-0.5 rounded-full border border-red-100">
              {sortedExperiencias.length} Registradas
            </span>
          </div>
          <p className="text-xs text-republicano-gray mt-1">
            Cargos, responsabilidades, rubros y relaciones laborales desempeñadas.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="btn-republicano-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full shadow-md transition-all cursor-pointer"
          style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
        >
          <Plus className="w-4 h-4 text-white" />
          <span className="text-white">Agregar Experiencia</span>
        </button>
      </div>

      {/* Lista de Experiencias */}
      {sortedExperiencias.length === 0 ? (
        <EmptyState
          title="Aún no registra experiencia laboral"
          description="Agregue sus cargos en el sector público o privado para que los reclutadores evalúen su trayectoria."
          actionText="Agregar Primera Experiencia"
          onAction={handleOpenAdd}
          icon={<Briefcase className="w-8 h-8 text-republicano-navy" />}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedExperiencias.map(item => {
            const duration = formatExperienceDuration(item.exp_inicio, item.exp_fin);
            const isCurrent = item.exp_fin.toLowerCase() === 'presente' || item.exp_fin.toLowerCase() === 'actualidad';

            return (
              <div
                key={item.id}
                className="bg-slate-50 hover:bg-white border border-slate-200 hover:border-republicano-navy/30 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <Badge variant={isCurrent ? 'green' : 'gray'} size="sm">
                      {isCurrent ? 'Trabajo Actual' : item.exp_rel_laboral}
                    </Badge>
                    <span className="text-xs text-republicano-navy font-bold bg-republicano-light px-2.5 py-0.5 rounded-full border border-slate-200 flex items-center gap-1 font-condensed">
                      <Clock className="w-3 h-3 text-republicano-red" /> {duration}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-slate-900 leading-snug font-display">
                    {item.exp_cargo}
                  </h4>

                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mt-1">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>{item.exp_empresa}</span>
                  </div>

                  <div className="space-y-1.5 mt-3 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <span className="bg-republicano-light text-republicano-navy px-2 py-0.5 rounded font-semibold text-[11px]">
                        Área: {item.exp_area_trabajo}
                      </span>
                      <span className="bg-republicano-light text-republicano-navy px-2 py-0.5 rounded font-semibold text-[11px]">
                        Rubro: {item.exp_rubro}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-slate-500 pt-1">
                      <span className="flex items-center gap-1 font-medium text-[11px]">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {item.exp_inicio} - {item.exp_fin}
                      </span>

                      {item.exp_personas_cargo && item.exp_personas_cargo > 0 ? (
                        <span className="flex items-center gap-1 text-slate-600 font-medium text-[11px]">
                          <Users className="w-3 h-3 text-slate-400" /> {item.exp_personas_cargo} a cargo
                        </span>
                      ) : null}
                    </div>

                    {item.exp_descripcion && (
                      <p className="text-xs text-slate-600 mt-2.5 pt-2 border-t border-slate-200/60 leading-relaxed italic line-clamp-3">
                        "{item.exp_descripcion}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Acciones */}
                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-end gap-2">
                  <button
                    onClick={() => handleOpenEdit(item)}
                    className="p-1.5 text-slate-600 hover:text-republicano-navy hover:bg-republicano-light rounded-lg transition-colors text-xs font-bold font-condensed uppercase flex items-center gap-1"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    onClick={() => item.id && setDeleteConfirmId(item.id)}
                    className="p-1.5 text-slate-500 hover:text-republicano-red hover:bg-red-50 rounded-lg transition-colors text-xs font-bold font-condensed uppercase flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* BLOQUE DE CIERRE: FINALIZAR FICHA PROFESIONAL */}
      {onOpenFinalizarFicha && (
        <div className="bg-white border-2 border-dashed border-[#2b456d]/30 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs mt-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#2b456d] text-[11px] font-bold font-condensed uppercase tracking-wider border border-blue-100">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2b456d]" />
              <span>Paso Final: Autorización y Cierre</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-republicano-navy">
              {isFichaFinalizada
                ? 'Estado de Autorización de la Ficha Profesional'
                : 'Finalizar Ficha Profesional del Candidato'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isFichaFinalizada ? (
                autorizoBusqueda ? (
                  <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    Su ficha está finalizada y autorizada para búsquedas y coincidencias del equipo de reclutamiento.
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <EyeOff className="w-4 h-4 shrink-0 text-slate-500" />
                    Su ficha está finalizada de forma privada. De no consentir, no se visualizará en el módulo de reclutamiento.
                  </span>
                )
              ) : (
                'Al finalizar por primera vez su ficha profesional, podrá autorizar el uso de sus antecedentes para búsquedas profesionales. De no consentir, no se visualizará en el módulo de reclutamiento.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenFinalizarFicha}
            className="btn-republicano-primary inline-flex items-center gap-2 px-6 py-3 font-bold font-condensed uppercase tracking-wider text-xs rounded-full shadow-md hover:shadow-lg transition-all cursor-pointer shrink-0"
            style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
          >
            <CheckCircle2 className="w-4 h-4 text-white" />
            <span className="text-white">
              {isFichaFinalizada ? 'Modificar Autorización' : 'Finalizar Ficha Profesional'}
            </span>
          </button>
        </div>
      )}

      {/* MODAL AGREGAR / EDITAR */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Editar Experiencia Laboral' : 'Registrar Nueva Experiencia'}
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {submitError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Empresa u Organización <span className="text-republicano-red">*</span>
              </label>
              <input
                type="text"
                name="exp_empresa"
                value={formData.exp_empresa || ''}
                onChange={handleInputChange}
                placeholder="Ej: Ministerio de Hacienda"
                maxLength={100}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Cargo Desempeñado <span className="text-republicano-red">*</span>
              </label>
              <input
                type="text"
                name="exp_cargo"
                value={formData.exp_cargo || ''}
                onChange={handleInputChange}
                placeholder="Ej: Jefe de Proyectos TI"
                maxLength={100}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Área de Trabajo <span className="text-republicano-red">*</span>
              </label>
              <select
                name="exp_area_trabajo"
                value={formData.exp_area_trabajo || ''}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800 cursor-pointer"
                required
              >
                <option value="">Seleccione Area Trabajo</option>
                {formData.exp_area_trabajo &&
                  !AREAS_TRABAJO_COMUNES.includes(formData.exp_area_trabajo) && (
                    <option value={formData.exp_area_trabajo}>
                      {formData.exp_area_trabajo}
                    </option>
                  )}
                {AREAS_TRABAJO_COMUNES.map(a => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Rubro o Sector <span className="text-republicano-red">*</span>
              </label>
              <select
                name="exp_rubro"
                value={formData.exp_rubro || ''}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800 cursor-pointer"
                required
              >
                <option value="">Seleccione Sector Económico</option>
                {formData.exp_rubro &&
                  !RUBROS_COMUNES.includes(formData.exp_rubro) && (
                    <option value={formData.exp_rubro}>
                      {formData.exp_rubro}
                    </option>
                  )}
                {RUBROS_COMUNES.map(r => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Relación Laboral <span className="text-republicano-red">*</span>
              </label>
              <select
                name="exp_rel_laboral"
                value={formData.exp_rel_laboral || 'Código del Trabajo'}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                required
              >
                {RELACIONES_LABORALES.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Inicio (MM/AAAA) <span className="text-republicano-red">*</span>
              </label>
              <input
                type="text"
                name="exp_inicio"
                value={formData.exp_inicio || ''}
                onChange={(e) => handleDateInputChange('exp_inicio', e.target.value)}
                placeholder="Ej: 03/2025"
                maxLength={7}
                inputMode="numeric"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                required
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Formato numérico MM/AAAA</span>
            </div>

            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Fin (MM/AAAA) <span className="text-republicano-red">*</span>
              </label>
              <input
                type="text"
                name="exp_fin"
                value={formData.exp_fin || ''}
                onChange={(e) => handleDateInputChange('exp_fin', e.target.value)}
                placeholder={isCurrentJob ? getCurrentMonthYear() : "Ej: 11/2026"}
                maxLength={7}
                inputMode="numeric"
                disabled={isCurrentJob}
                className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy ${
                  isCurrentJob
                    ? 'bg-slate-100 text-slate-500 cursor-not-allowed font-medium'
                    : 'bg-republicano-light text-slate-800'
                }`}
                required={!isCurrentJob}
              />
              <label className="mt-2 flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isCurrentJob}
                  onChange={(e) => handleCurrentJobToggle(e.target.checked)}
                  className="w-4 h-4 text-republicano-navy rounded border-slate-300 focus:ring-republicano-navy cursor-pointer accent-[#2b456d]"
                />
                <span className="text-[11px] font-semibold text-republicano-navy">
                  Actualmente en este Trabajo
                </span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Personas a Cargo
              </label>
              <input
                type="number"
                name="exp_personas_cargo"
                value={formData.exp_personas_cargo ?? 0}
                onChange={handleInputChange}
                min={0}
                max={10000}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                País
              </label>
              <input
                type="text"
                name="exp_pais"
                value={formData.exp_pais || 'Chile'}
                onChange={handleInputChange}
                maxLength={20}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Región
              </label>
              <select
                name="exp_region"
                value={formData.exp_region || 'Metropolitana de Santiago'}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
              >
                {REGIONES_CHILE.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Breve descripción o detalle del cargo (máx. 400 caracteres) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy">
                Descripción o Detalle del Cargo <span className="text-slate-400 font-normal font-sans">(Máx. 400 caracteres)</span>
              </label>
              <span className={`text-[11px] font-bold font-condensed tracking-wider ${
                (formData.exp_descripcion?.length || 0) >= 400 
                  ? 'text-republicano-red' 
                  : (formData.exp_descripcion?.length || 0) >= 360 
                    ? 'text-amber-600' 
                    : 'text-slate-400'
              }`}>
                {(formData.exp_descripcion || '').length}/400
              </span>
            </div>
            <textarea
              name="exp_descripcion"
              value={formData.exp_descripcion || ''}
              onChange={handleInputChange}
              placeholder="Ej: Liderazgo de equipo multidisciplinario, diseño de estrategias comerciales y gestión de presupuestos..."
              maxLength={400}
              rows={3}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800 resize-none transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="btn-republicano-secondary px-4 py-2 font-semibold text-xs rounded-full cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-republicano-primary px-6 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full shadow-sm transition-all disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
            >
              <span className="text-white">{isSubmitting ? 'Guardando...' : editingItem ? 'Actualizar Experiencia' : 'Guardar Experiencia'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL DE CONFIRMACIÓN */}
      <Modal
        isOpen={Boolean(deleteConfirmId)}
        onClose={() => setDeleteConfirmId(null)}
        title="Confirmar Eliminación"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            ¿Está seguro de que desea eliminar este registro de experiencia laboral? Esta acción no se puede deshacer.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              onClick={() => setDeleteConfirmId(null)}
              className="btn-republicano-secondary px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
              className="btn-republicano-red px-5 py-2 text-white rounded-full text-xs font-bold font-condensed uppercase tracking-wider shadow-sm cursor-pointer"
              style={{ backgroundColor: '#ad0e24', color: '#ffffff' }}
            >
              Sí, Eliminar
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
