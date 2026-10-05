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
        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-republicano-light text-republicano-navy flex items-center justify-center flex-shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold font-condensed text-slate-400 uppercase tracking-wider block">
              Postulantes Totales
            </span>
            <span className="text-3xl font-black font-display text-republicano-navy block mt-0.5">
              {metrics.totalPostulantes}
            </span>
          </div>
        </div>

        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-republicano-blue flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold font-condensed text-slate-400 uppercase tracking-wider block">
              Con Postítulo
            </span>
            <span className="text-3xl font-black font-display text-republicano-blue block mt-0.5">
              {metrics.postulantesConPostitulo}
            </span>
          </div>
        </div>

        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold font-condensed text-slate-400 uppercase tracking-wider block">
              Con Experiencia
            </span>
            <span className="text-3xl font-black font-display text-amber-800 block mt-0.5">
              {metrics.postulantesConExperiencia}
            </span>
          </div>
        </div>

        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-republicano-red flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold font-condensed text-slate-400 uppercase tracking-wider block">
              Promedio Experiencia
            </span>
            <span className="text-3xl font-black font-display text-republicano-red block mt-0.5">
              {metrics.promedioAnosExperiencia} años
            </span>
          </div>
        </div>
      </div>

      {/* Distribuciones Destacadas (Áreas de Estudio & Rubros) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top Áreas de Estudio */}
        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="w-4 h-4 text-republicano-navy" />
            <h4 className="text-xs font-bold font-condensed text-republicano-navy uppercase tracking-wider">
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
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-republicano-navy border border-blue-100 text-xs font-bold font-condensed tracking-wider uppercase"
                >
                  <span>{item.area}</span>
                  <span className="bg-republicano-navy text-white px-2 py-0.2 rounded-full text-[10px] font-black">
                    {item.count}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Top Rubros Laborales */}
        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <PieChart className="w-4 h-4 text-republicano-red" />
            <h4 className="text-xs font-bold font-condensed text-republicano-navy uppercase tracking-wider">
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
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-republicano-red border border-red-100 text-xs font-bold font-condensed tracking-wider uppercase"
                >
                  <span>{item.rubro}</span>
                  <span className="bg-republicano-red text-white px-2 py-0.2 rounded-full text-[10px] font-black">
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
