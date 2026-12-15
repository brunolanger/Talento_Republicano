import React from 'react';
import { RecruiterMetrics } from '../../types/curriculum.types';
import { Users, GraduationCap, Briefcase, TrendingUp } from 'lucide-react';

interface RecruiterMetricsCardsProps {
  metrics: RecruiterMetrics;
}

export const RecruiterMetricsCards: React.FC<RecruiterMetricsCardsProps> = ({ metrics }) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Postulantes Totales */}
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

      {/* Con Postítulo */}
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

      {/* Con Experiencia */}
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

      {/* Promedio Experiencia */}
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
  );
};
