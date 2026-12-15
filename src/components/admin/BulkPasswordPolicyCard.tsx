import React, { useState, useEffect } from 'react';
import { ShieldCheck, Sparkles, RefreshCw, AlertCircle, Sliders } from 'lucide-react';
import {
  BulkPasswordPolicyConfig,
  MIN_BULK_PASSWORD_LENGTH,
  MAX_BULK_PASSWORD_LENGTH,
  validateBulkPasswordPolicy,
  generateSafePasswordForUser,
} from '../../utils/bulkPasswordGenerator';

interface BulkPasswordPolicyCardProps {
  policy: BulkPasswordPolicyConfig;
  onChange: (nextPolicy: BulkPasswordPolicyConfig) => void;
}

export const BulkPasswordPolicyCard: React.FC<BulkPasswordPolicyCardProps> = ({
  policy,
  onChange,
}) => {
  const [samplePassword, setSamplePassword] = useState<string>('');
  const policyError = validateBulkPasswordPolicy(policy);

  const regenerateSample = (cfg: BulkPasswordPolicyConfig) => {
    const err = validateBulkPasswordPolicy(cfg);
    if (err) {
      setSamplePassword('');
      return;
    }
    try {
      setSamplePassword(generateSafePasswordForUser(cfg, null));
    } catch {
      setSamplePassword('');
    }
  };

  useEffect(() => {
    regenerateSample(policy);
  }, [
    policy.length,
    policy.includeUppercase,
    policy.includeLowercase,
    policy.includeNumbers,
    policy.includeSpecialChars,
  ]);

  const handleLengthChange = (rawVal: number) => {
    const clamped = Math.max(
      MIN_BULK_PASSWORD_LENGTH,
      Math.min(MAX_BULK_PASSWORD_LENGTH, Number.isNaN(rawVal) ? MIN_BULK_PASSWORD_LENGTH : rawVal)
    );
    onChange({ ...policy, length: clamped });
  };

  const toggleOption = (
    key: 'includeUppercase' | 'includeLowercase' | 'includeNumbers' | 'includeSpecialChars'
  ) => {
    onChange({ ...policy, [key]: !policy[key] });
  };

  return (
    <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-republicano-navy text-white flex items-center justify-center shrink-0">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-black font-display text-republicano-navy uppercase tracking-wide">
              Política de Generación de Contraseñas
            </h2>
            <p className="text-[11px] text-republicano-gray">
              Cada usuario seleccionado recibirá una contraseña aleatoria única según estas reglas.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold font-condensed uppercase tracking-wider self-start sm:self-auto">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Sin partes de nombre, RUT ni correo</span>
        </div>
      </div>

      {policyError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{policyError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Largo de contraseña */}
        <div className="lg:col-span-4 bg-republicano-light/70 border border-slate-200 rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="bulk-password-length"
              className="text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy"
            >
              Largo Predeterminado
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="bulk-password-length"
                type="number"
                min={MIN_BULK_PASSWORD_LENGTH}
                max={MAX_BULK_PASSWORD_LENGTH}
                value={policy.length}
                onChange={e => handleLengthChange(Number.parseInt(e.target.value, 10))}
                className="w-16 px-2 py-1 text-center font-mono font-bold text-xs rounded-lg border border-slate-300 bg-white text-republicano-navy focus:outline-none focus:ring-2 focus:ring-republicano-navy"
              />
              <span className="text-[11px] text-slate-500 font-medium">caracteres</span>
            </div>
          </div>

          <input
            type="range"
            aria-label="Selector de largo de contraseña"
            min={MIN_BULK_PASSWORD_LENGTH}
            max={MAX_BULK_PASSWORD_LENGTH}
            value={policy.length}
            onChange={e => handleLengthChange(Number.parseInt(e.target.value, 10))}
            className="w-full accent-republicano-navy cursor-pointer"
          />

          <div className="flex justify-between text-[10px] font-mono text-slate-500">
            <span>Mín. {MIN_BULK_PASSWORD_LENGTH}</span>
            <span>Recomendado: 12</span>
            <span>Máx. {MAX_BULK_PASSWORD_LENGTH}</span>
          </div>
        </div>

        {/* Tipos de caracteres */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-2.5">
          {[
            {
              key: 'includeUppercase' as const,
              label: 'Mayúsculas',
              sample: 'A–Z',
              checked: policy.includeUppercase,
            },
            {
              key: 'includeLowercase' as const,
              label: 'Minúsculas',
              sample: 'a–z',
              checked: policy.includeLowercase,
            },
            {
              key: 'includeNumbers' as const,
              label: 'Números',
              sample: '0–9',
              checked: policy.includeNumbers,
            },
            {
              key: 'includeSpecialChars' as const,
              label: 'Especiales',
              sample: '!@#$%&*?',
              checked: policy.includeSpecialChars,
            },
          ].map(opt => (
            <label
              key={opt.key}
              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs cursor-pointer transition-all select-none ${
                opt.checked
                  ? 'bg-blue-50/70 border-republicano-blue text-republicano-navy font-bold shadow-2xs'
                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <input
                  type="checkbox"
                  checked={opt.checked}
                  onChange={() => toggleOption(opt.key)}
                  className="w-4 h-4 rounded accent-republicano-navy cursor-pointer shrink-0"
                />
                <span className="truncate">{opt.label}</span>
              </span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                {opt.sample}
              </span>
            </label>
          ))}
        </div>

        {/* Vista previa de ejemplo */}
        <div className="lg:col-span-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-600">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              Ejemplo
            </span>
            <button
              type="button"
              onClick={() => regenerateSample(policy)}
              disabled={Boolean(policyError)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-republicano-blue hover:text-republicano-navy disabled:opacity-40 cursor-pointer"
              title="Generar otro ejemplo"
            >
              <RefreshCw className="w-3 h-3" />
              Probar
            </button>
          </div>
          <div className="px-3 py-2 rounded-lg bg-white border border-slate-200 font-mono text-xs font-bold text-republicano-navy tracking-wider text-center truncate">
            {samplePassword || 'Configuración inválida'}
          </div>
        </div>
      </div>
    </div>
  );
};
