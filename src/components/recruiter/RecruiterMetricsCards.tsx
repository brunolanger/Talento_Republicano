import React from 'react';
import { RecruiterMetrics } from '../../types/curriculum.types';
import { Users, GraduationCap, Briefcase, TrendingUp, Layers, PieChart } from 'lucide-react';

interface RecruiterMetricsCardsProps {
  metrics: RecruiterMetrics;
}

export const RecruiterMetricsCards: React.FC<RecruiterMetricsCardsProps> = ({ metrics }) => {
  return (
    <div className="space-y-4">
      {/* 4 Tarjetas Métricas Principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-800 flex items-center justify-center flex-shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Postulantes Totales
            </span>
            <span className="text-2xl font-black text-slate-900 block mt-0.5">
              {metrics.totalPostulantes}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Con Postítulo
            </span>
            <span className="text-2xl font-black text-purple-800 block mt-0.5">
              {metrics.postulantesConPostitulo}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Con Experiencia
            </span>
            <span className="text-2xl font-black text-amber-800 block mt-0.5">
              {metrics.postulantesConExperiencia}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Promedio Experiencia
            </span>
            <span className="text-2xl font-black text-emerald-800 block mt-0.5">
              {metrics.promedioAnosExperiencia} años
            </span>
          </div>
        </div>
      </div>

      {/* Distribuciones Destacadas (Áreas de Estudio & Rubros) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top Áreas de Estudio */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="w-4 h-4 text-purple-700" />
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Áreas de Estudio más Frecuentes
            </h4>
          </div>
          {metrics.topAreasEstudio.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Sin datos de áreas aún.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {metrics.topAreasEstudio.map(item => (
                <span
                  key={item.area}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-purple-50 text-purple-900 border border-purple-100 text-xs font-semibold"
                >
                  <span>{item.area}</span>
                  <span className="bg-purple-200 text-purple-900 px-1.5 py-0.2 rounded-full text-[10px] font-black">
                    {item.count}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Top Rubros Laborales */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <PieChart className="w-4 h-4 text-amber-700" />
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Rubros con Mayor Presencia
            </h4>
          </div>
          {metrics.topRubros.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Sin datos de rubros aún.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {metrics.topRubros.map(item => (
                <span
                  key={item.rubro}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 text-amber-900 border border-amber-100 text-xs font-semibold"
                >
                  <span>{item.rubro}</span>
                  <span className="bg-amber-200 text-amber-900 px-1.5 py-0.2 rounded-full text-[10px] font-black">
                    {item.count}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
