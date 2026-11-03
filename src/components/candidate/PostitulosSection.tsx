import React, { useState } from 'react';
import { Postitulo } from '../../types/curriculum.types';
import { 
  TIPOS_INSTITUCION, 
  TIPOS_POSTITULO, 
  ESTADOS_TITULACION,
} from '../../constants/catalogs';
import { 
  GraduationCap, 
  Plus, 
  Pencil, 
  Trash2, 
  Clock, 
  Building2, 
  Globe,
  AlertCircle 
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { AreaEstudioCombobox } from '../common/AreaEstudioCombobox';
import { sortPostitulosDesc } from '../../utils/dateCalculator';

interface PostitulosSectionProps {
  rut: string | null;
  postitulos: Postitulo[];
  onSavePostitulo: (item: Partial<Postitulo>) => Promise<void>;
  onDeletePostitulo: (id: string) => Promise<void>;
  isLoading: boolean;
}

export const PostitulosSection: React.FC<PostitulosSectionProps> = ({
  rut,
  postitulos,
  onSavePostitulo,
  onDeletePostitulo,
  isLoading,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<Postitulo> | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const initialFormState: Partial<Postitulo> = {
    pos_pais: 'Chile',
    pos_tipo_institucion: 'Universidad',
    pos_institucion: '',
    pos_titulo: '',
    pos_area_estudio: '',
    pos_tipo_postitulo: 'Título Profesional',
    pos_estado: 'Titulado',
    pos_anio: null,
    pos_horas: null,
  };

  const [formData, setFormData] = useState<Partial<Postitulo>>(initialFormState);

  const isAnioEnabled =
    (formData.pos_estado || 'Titulado') === 'Titulado' ||
    formData.pos_estado === 'Egresado';

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData(initialFormState);
    setSubmitError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: Postitulo) => {
    const estado = item.pos_estado || 'Titulado';
    setEditingItem(item);
    setFormData({
      ...item,
      pos_estado: estado,
      pos_anio: estado === 'Titulado' || estado === 'Egresado' ? (item.pos_anio ?? null) : null,
    });
    setSubmitError(null);
    setIsModalOpen(true);
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name === 'pos_estado') {
      const canHaveAnio = value === 'Titulado' || value === 'Egresado';
      setFormData(prev => ({
        ...prev,
        pos_estado: value,
        pos_anio: canHaveAnio ? prev.pos_anio : null,
      }));
      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]:
        name === 'pos_horas' || name === 'pos_anio'
          ? value
            ? Number(value)
            : null
          : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rut) return;

    if (!formData.pos_area_estudio || !formData.pos_area_estudio.trim()) {
      setSubmitError('Por favor seleccione o ingrese el Área de Estudio.');
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmitError(null);
      await onSavePostitulo({
        ...formData,
        pos_anio: isAnioEnabled ? (formData.pos_anio ?? null) : null,
        id: editingItem?.id,
        rut,
      });
      setIsModalOpen(false);
    } catch (err: any) {
      console.error('Error al guardar título o postítulo:', err);
      setSubmitError(err.message || 'Error al guardar el registro en la base de datos');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await onDeletePostitulo(id);
      setDeleteConfirmId(null);
    } catch (err) {
      console.error(err);
    }
  };

  const sortedPostitulos = sortPostitulosDesc(postitulos);

  if (!rut) {
    return (
      <div className="bg-white rounded-3xl border border-republicano-border p-8 text-center shadow-sm">
        <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-base font-bold font-display text-republicano-navy mb-1">
          Identificación Requerida
        </h3>
        <p className="text-xs text-republicano-gray max-w-md mx-auto">
          Para registrar sus títulos y postítulos, primero debe completar y guardar sus <strong>Datos Personales y RUN</strong> en la sección anterior.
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
            <GraduationCap className="w-5 h-5 text-republicano-red" />
            <h3 className="text-xl font-black font-display text-republicano-navy">
              2. Títulos y Postítulos
            </h3>
            <span className="text-xs bg-red-50 text-republicano-red font-bold font-condensed tracking-wider uppercase px-2.5 py-0.5 rounded-full border border-red-100">
              {sortedPostitulos.length} Registrados
            </span>
          </div>
          <p className="text-xs text-republicano-gray mt-1">
            Títulos profesionales, técnicos, magíster, doctorados, diplomados y cursos de especialización acreditables.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="btn-republicano-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full shadow-md transition-all cursor-pointer"
          style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
        >
          <Plus className="w-4 h-4 text-white" />
          <span className="text-white">Agregar Título o Postítulo</span>
        </button>
      </div>

      {/* Lista de Títulos y Postítulos */}
      {sortedPostitulos.length === 0 ? (
        <EmptyState
          title="Aún no registra títulos ni postítulos"
          description="Agregue sus títulos profesionales, técnicos, diplomados o estudios de posgrado para potenciar su perfil."
          actionText="Agregar Primer Registro"
          onAction={handleOpenAdd}
          icon={<GraduationCap className="w-8 h-8 text-republicano-navy" />}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedPostitulos.map(item => (
            <div
              key={item.id}
              className="bg-slate-50 hover:bg-white border border-slate-200 hover:border-republicano-navy/30 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all relative flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge variant="blue" size="sm">
                      {item.pos_tipo_postitulo || 'Título / Postítulo'}
                    </Badge>
                    <Badge
                      variant={
                        (item.pos_estado || 'Titulado') === 'Titulado'
                          ? 'green'
                          : item.pos_estado === 'Egresado'
                            ? 'amber'
                            : 'gray'
                      }
                      size="sm"
                    >
                      {item.pos_estado || 'Titulado'}
                      {item.pos_anio && (item.pos_estado || 'Titulado') !== 'En Curso'
                        ? ` (${item.pos_anio})`
                        : ''}
                    </Badge>
                  </div>
                  <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                    <Globe className="w-3 h-3" /> {item.pos_pais}
                  </span>
                </div>

                <h4 className="text-base font-bold text-slate-900 leading-snug mb-1 font-display">
                  {item.pos_titulo}
                </h4>

                <div className="space-y-1 mt-2 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5 font-medium text-slate-700">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>{item.pos_institucion}</span>
                    {item.pos_tipo_institucion && (
                      <span className="text-slate-400">({item.pos_tipo_institucion})</span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <span className="bg-republicano-light text-republicano-navy px-2 py-0.5 rounded font-semibold text-[11px]">
                      Área: {item.pos_area_estudio}
                    </span>
                    {item.pos_horas && (
                      <span className="flex items-center gap-1 text-slate-500 font-medium text-[11px]">
                        <Clock className="w-3 h-3 text-slate-400" /> {item.pos_horas} hrs pedagógicas
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Botones de Acción */}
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
          ))}
        </div>
      )}

      {/* MODAL AGREGAR / EDITAR */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Editar Título o Postítulo' : 'Registrar Nuevo Título o Postítulo'}
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {submitError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{submitError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
              Nombre del Título o Certificación <span className="text-republicano-red">*</span>
            </label>
            <input
              type="text"
              name="pos_titulo"
              value={formData.pos_titulo || ''}
              onChange={handleInputChange}
              placeholder="Ej: Ingeniería Comercial / Magíster en Derecho Administrativo"
              maxLength={150}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Tipo de Titulación <span className="text-republicano-red">*</span>
              </label>
              <select
                name="pos_tipo_postitulo"
                value={formData.pos_tipo_postitulo || 'Título Profesional'}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800 cursor-pointer"
                required
              >
                {TIPOS_POSTITULO.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Área de Estudio <span className="text-republicano-red">*</span>
              </label>
              <AreaEstudioCombobox
                value={formData.pos_area_estudio || ''}
                onChange={(newArea) => setFormData(prev => ({ ...prev, pos_area_estudio: newArea }))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Estado <span className="text-republicano-red">*</span>
              </label>
              <select
                name="pos_estado"
                value={formData.pos_estado || 'Titulado'}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800 cursor-pointer"
                required
              >
                {ESTADOS_TITULACION.map(e => (
                  <option key={e} value={e}>{e}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Año de Titulación o Egreso
              </label>
              <input
                type="number"
                name="pos_anio"
                value={isAnioEnabled ? (formData.pos_anio ?? '') : ''}
                onChange={handleInputChange}
                disabled={!isAnioEnabled}
                placeholder={isAnioEnabled ? 'Ej: 2022' : 'No aplica (En Curso)'}
                min={1950}
                max={new Date().getFullYear()}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 transition-colors ${
                  isAnioEnabled
                    ? 'border-slate-200 bg-republicano-light focus:ring-republicano-navy text-slate-800'
                    : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
              Institución Educativa <span className="text-republicano-red">*</span>
            </label>
            <input
              type="text"
              name="pos_institucion"
              value={formData.pos_institucion || ''}
              onChange={handleInputChange}
              placeholder="Ej: Pontificia Universidad Católica de Chile"
              maxLength={150}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Tipo Institución
              </label>
              <select
                name="pos_tipo_institucion"
                value={formData.pos_tipo_institucion || 'Universidad'}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800 cursor-pointer"
              >
                {TIPOS_INSTITUCION.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                País <span className="text-republicano-red">*</span>
              </label>
              <input
                type="text"
                name="pos_pais"
                value={formData.pos_pais || 'Chile'}
                onChange={handleInputChange}
                maxLength={60}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                Horas Cronológicas
              </label>
              <input
                type="number"
                name="pos_horas"
                value={formData.pos_horas ?? ''}
                onChange={handleInputChange}
                placeholder="Ej: 120"
                min={1}
                max={5000}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
              />
            </div>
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
              <span className="text-white">{isSubmitting ? 'Guardando...' : editingItem ? 'Actualizar Registro' : 'Guardar Postítulo'}</span>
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
            ¿Está seguro de que desea eliminar este registro de título o postítulo? Esta acción es irreversible.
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

