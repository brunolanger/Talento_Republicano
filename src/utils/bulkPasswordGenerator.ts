import type { CompleteCandidateProfile } from '../types/curriculum.types';
import type { UserRole } from '../types/auth.types';

function normalizeUserRole(rawRol?: string | null): UserRole {
  const normalized = (rawRol || '').trim().toLowerCase();
  if (normalized === 'administrador') return 'Administrador';
  if (normalized === 'reclutador') return 'Reclutador';
  return 'Usuario';
}

export interface BulkPasswordPolicyConfig {
  length: number;
  includeUppercase: boolean;
  includeLowercase: boolean;
  includeNumbers: boolean;
  includeSpecialChars: boolean;
}

export interface PersonalExclusionInput {
  rut?: string | null;
  nombres?: string | null;
  apellidoPaterno?: string | null;
  apellidoMaterno?: string | null;
  username?: string | null;
  email?: string | null;
  emailSecondary?: string | null;
}

export type UserDataActivityStatus =
  | 'con_datos_nuevos'
  | 'sin_datos_nuevos'
  | 'nunca_ingresado';

export type SearchAuthorizationFilterValue = 'autorizada' | 'no_autorizada';

export interface UserLoginStats {
  loginCount: number;
  lastLoginAt: string | null;
}

export interface BulkCandidateActivityMetadata {
  status: UserDataActivityStatus;
  statusLabel: string;
  detailSummary: string;
  postitulosCount: number;
  experienciasCount: number;
  totalAntecedentes: number;
  loginCount: number;
  lastLoginAt: string | null;
  hasUpdatedPersonalData: boolean;
  hasAcceptedTerms: boolean;
  hasAuthorization: boolean;
}

export interface EnrichedBulkPasswordCandidate {
  candidate: CompleteCandidateProfile;
  normalizedRole: UserRole;
  displayRut: string;
  numericRut: number;
  displayName: string;
  displayEmail: string;
  isAuthorizedForSearch: boolean;
  searchAuthorizationStatus: SearchAuthorizationFilterValue;
  activity: BulkCandidateActivityMetadata;
  latestActivityTimestamp: number;
}

export interface BulkPasswordFilterState {
  roles: readonly UserRole[];
  activityStatuses: readonly UserDataActivityStatus[];
  searchAuthorizationStatuses?: readonly SearchAuthorizationFilterValue[];
  searchTerm: string;
}

export type BulkPasswordSortField =
  | 'name'
  | 'rut'
  | 'email'
  | 'role'
  | 'search_authorization'
  | 'activity_status'
  | 'antecedentes'
  | 'logins'
  | 'created_at';

export type SortDirection = 'asc' | 'desc';

export interface BulkPasswordSortConfig {
  field: BulkPasswordSortField;
  direction: SortDirection;
}

export interface BulkPasswordResetResultItem {
  userId: string;
  rut: string;
  nombre: string;
  email: string;
  rol: UserRole;
  activityStatusLabel: string;
  generatedPassword: string;
  success: boolean;
  errorMessage?: string;
}

export const MIN_BULK_PASSWORD_LENGTH = 8;
export const MAX_BULK_PASSWORD_LENGTH = 24;
export const DEFAULT_BULK_PASSWORD_LENGTH = 12;

export const DEFAULT_BULK_PASSWORD_POLICY: Readonly<BulkPasswordPolicyConfig> = Object.freeze({
  length: DEFAULT_BULK_PASSWORD_LENGTH,
  includeUppercase: true,
  includeLowercase: true,
  includeNumbers: true,
  includeSpecialChars: true,
});

export const PASSWORD_CHARSETS = Object.freeze({
  uppercase: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
  lowercase: 'abcdefghijkmnopqrstuvwxyz',
  numbers: '23456789',
  special: '!@#$%&*+-=?_',
});

export const ALL_USER_ROLES: readonly UserRole[] = Object.freeze([
  'Usuario',
  'Reclutador',
  'Administrador',
]);

export const ALL_ACTIVITY_STATUSES: readonly UserDataActivityStatus[] = Object.freeze([
  'con_datos_nuevos',
  'sin_datos_nuevos',
  'nunca_ingresado',
]);

export const ALL_SEARCH_AUTHORIZATION_STATUSES: readonly SearchAuthorizationFilterValue[] =
  Object.freeze(['autorizada', 'no_autorizada']);

const ACTIVITY_STATUS_LABELS: Readonly<Record<UserDataActivityStatus, string>> = Object.freeze({
  con_datos_nuevos: 'Con datos nuevos',
  sin_datos_nuevos: 'Sin datos nuevos',
  nunca_ingresado: 'Nunca ingresado',
});

const ACTIVITY_STATUS_SORT_RANK: Readonly<Record<UserDataActivityStatus, number>> = Object.freeze({
  con_datos_nuevos: 1,
  sin_datos_nuevos: 2,
  nunca_ingresado: 3,
});

const ROLE_SORT_RANK: Readonly<Record<UserRole, number>> = Object.freeze({
  Administrador: 1,
  Reclutador: 2,
  Usuario: 3,
});

const MIN_FORBIDDEN_FRAGMENT_LENGTH = 3;
const UPDATED_AFTER_CREATED_THRESHOLD_MS = 60_000;
const MAX_GENERATION_ATTEMPTS = 250;

/**
 * Normaliza un texto eliminando diacríticos y pasando a minúsculas para comparaciones seguras.
 */
function normalizeComparableText(value?: string | null): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Genera un entero aleatorio seguro en [0, maxExclusive) sin sesgo de módulo.
 */
function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;

  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const maxUint32 = 0xffffffff;
    const limit = maxUint32 - ((maxUint32 + 1) % maxExclusive);
    const buffer = new Uint32Array(1);
    let value = 0;
    do {
      cryptoObj.getRandomValues(buffer);
      value = buffer[0];
    } while (value > limit);
    return value % maxExclusive;
  }

  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Mezcla un arreglo de caracteres con Fisher-Yates usando entropía criptográfica.
 */
function shuffleCharacters(chars: readonly string[]): string[] {
  const copy = [...chars];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Añade un token y todas sus subcadenas contiguas de longitud MIN_FORBIDDEN_FRAGMENT_LENGTH
 * al conjunto de fragmentos prohibidos.
 */
function addTokenAndFragments(targetSet: Set<string>, rawToken: string): void {
  const clean = normalizeComparableText(rawToken).replace(/[^a-z0-9]/g, '');
  if (clean.length < MIN_FORBIDDEN_FRAGMENT_LENGTH) return;

  targetSet.add(clean);
  for (let i = 0; i <= clean.length - MIN_FORBIDDEN_FRAGMENT_LENGTH; i += 1) {
    targetSet.add(clean.slice(i, i + MIN_FORBIDDEN_FRAGMENT_LENGTH));
  }
}

/**
 * Extrae todas las partes y fragmentos prohibidos (longitud >= 3) a partir de:
 * nombre, apellidos, username, RUT y correos electrónicos.
 */
export function extractForbiddenPersonalTokens(
  info?: PersonalExclusionInput | null
): readonly string[] {
  if (!info) return Object.freeze([]);

  const forbiddenSet = new Set<string>();

  // 1. Nombres, apellidos y username (separados por espacios, guiones, puntos o guiones bajos)
  const nameSources = [
    info.nombres,
    info.apellidoPaterno,
    info.apellidoMaterno,
    info.username,
  ];
  for (const source of nameSources) {
    if (!source) continue;
    const parts = normalizeComparableText(source).split(/[\s._\-/]+/).filter(Boolean);
    for (const part of parts) {
      addTokenAndFragments(forbiddenSet, part);
    }
    addTokenAndFragments(forbiddenSet, source);
  }

  // 2. RUT (completo sin formato, cuerpo sin DV y fragmentos consecutivos de 3+ dígitos)
  if (info.rut) {
    const cleanRut = normalizeComparableText(info.rut).replace(/[^0-9k]/g, '');
    if (cleanRut.length >= MIN_FORBIDDEN_FRAGMENT_LENGTH) {
      addTokenAndFragments(forbiddenSet, cleanRut);
      if (cleanRut.length > MIN_FORBIDDEN_FRAGMENT_LENGTH) {
        addTokenAndFragments(forbiddenSet, cleanRut.slice(0, -1));
      }
    }
  }

  // 3. Correos electrónicos (parte local completa, subpartes y dominio base)
  const emailSources = [info.email, info.emailSecondary];
  for (const rawEmail of emailSources) {
    if (!rawEmail) continue;
    const normalizedEmail = normalizeComparableText(rawEmail);
    const [localPart = '', domainPart = ''] = normalizedEmail.split('@');

    if (localPart) {
      addTokenAndFragments(forbiddenSet, localPart);
      for (const token of localPart.split(/[._\-+]+/).filter(Boolean)) {
        addTokenAndFragments(forbiddenSet, token);
      }
    }

    if (domainPart) {
      const domainSegments = domainPart.split('.').filter(Boolean);
      // Excluir solo TLDs de 2-3 letras comunes al final (cl, com, net, org)
      const baseSegments = domainSegments.length > 1 ? domainSegments.slice(0, -1) : domainSegments;
      for (const seg of baseSegments) {
        addTokenAndFragments(forbiddenSet, seg);
      }
    }
  }

  return Object.freeze(Array.from(forbiddenSet));
}

/**
 * Verifica si una contraseña contiene cualquier fragmento personal prohibido
 * (insensible a mayúsculas, acentos y separadores).
 */
export function containsForbiddenPersonalToken(
  password: string,
  forbiddenTokens: readonly string[]
): boolean {
  if (!password || !forbiddenTokens || forbiddenTokens.length === 0) return false;

  const normalizedPass = normalizeComparableText(password);
  const alphanumericPass = normalizedPass.replace(/[^a-z0-9]/g, '');

  for (const token of forbiddenTokens) {
    if (!token || token.length < MIN_FORBIDDEN_FRAGMENT_LENGTH) continue;
    if (normalizedPass.includes(token) || alphanumericPass.includes(token)) {
      return true;
    }
  }
  return false;
}

/**
 * Valida la configuración de política de contraseñas y retorna un mensaje de error si es inválida.
 */
export function validateBulkPasswordPolicy(config?: BulkPasswordPolicyConfig | null): string | null {
  if (!config) {
    return 'La configuración de contraseña es requerida.';
  }

  const enabledSetsCount = [
    config.includeUppercase,
    config.includeLowercase,
    config.includeNumbers,
    config.includeSpecialChars,
  ].filter(Boolean).length;

  if (enabledSetsCount === 0) {
    return 'Debe seleccionar al menos un tipo de carácter (mayúsculas, minúsculas, números o especiales).';
  }

  if (
    !Number.isInteger(config.length) ||
    config.length < MIN_BULK_PASSWORD_LENGTH ||
    config.length > MAX_BULK_PASSWORD_LENGTH
  ) {
    return `El largo de contraseña debe estar entre ${MIN_BULK_PASSWORD_LENGTH} y ${MAX_BULK_PASSWORD_LENGTH} caracteres.`;
  }

  if (config.length < enabledSetsCount) {
    return 'El largo de la contraseña no puede ser menor a la cantidad de tipos de caracteres seleccionados.';
  }

  return null;
}

/**
 * Genera una contraseña aleatoria segura respetando:
 * - Largo configurado
 * - Inclusión garantizada de al menos un carácter de cada conjunto habilitado
 * - Exclusión estricta de partes del nombre, apellidos, username, RUT y correo del usuario
 */
export function generateSafePasswordForUser(
  config: BulkPasswordPolicyConfig,
  personalInfo?: PersonalExclusionInput | null
): string {
  const validationError = validateBulkPasswordPolicy(config);
  if (validationError) {
    throw new Error(validationError);
  }

  const activePools: string[] = [];
  if (config.includeUppercase) activePools.push(PASSWORD_CHARSETS.uppercase);
  if (config.includeLowercase) activePools.push(PASSWORD_CHARSETS.lowercase);
  if (config.includeNumbers) activePools.push(PASSWORD_CHARSETS.numbers);
  if (config.includeSpecialChars) activePools.push(PASSWORD_CHARSETS.special);

  const combinedPool = activePools.join('');
  const forbiddenTokens = extractForbiddenPersonalTokens(personalInfo);

  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt += 1) {
    const chars: string[] = [];

    // Garantizar al menos 1 carácter por cada tipo habilitado
    for (const pool of activePools) {
      chars.push(pool[secureRandomInt(pool.length)]);
    }

    // Completar el resto del largo solicitado
    while (chars.length < config.length) {
      chars.push(combinedPool[secureRandomInt(combinedPool.length)]);
    }

    const candidatePassword = shuffleCharacters(chars).join('');

    if (!containsForbiddenPersonalToken(candidatePassword, forbiddenTokens)) {
      return candidatePassword;
    }
  }

  throw new Error(
    'No fue posible generar una contraseña libre de datos personales con la configuración actual. Habilite más tipos de caracteres o aumente el largo.'
  );
}

/**
 * Construye el objeto de exclusión personal a partir de un perfil completo de usuario.
 */
export function extractPersonalExclusionFromCandidate(
  candidate: CompleteCandidateProfile | null | undefined
): PersonalExclusionInput {
  if (!candidate) return {};
  const dp = candidate.datosPersonales;
  return {
    rut: dp?.rut || candidate.user_rut || '',
    nombres: dp?.nombres || '',
    apellidoPaterno: dp?.apellido_paterno || '',
    apellidoMaterno: dp?.apellido_materno || '',
    username: candidate.username || '',
    email: candidate.user_email || dp?.email || '',
    emailSecondary: dp?.email_2 || dp?.email || '',
  };
}

function toSafeTime(dateStr?: string | null): number {
  if (!dateStr) return 0;
  const ts = new Date(dateStr).getTime();
  return Number.isNaN(ts) ? 0 : ts;
}

function wasUpdatedAfterCreation(createdAt?: string | null, updatedAt?: string | null): boolean {
  const createdTs = toSafeTime(createdAt);
  const updatedTs = toSafeTime(updatedAt);
  if (!createdTs || !updatedTs) return false;
  return updatedTs - createdTs > UPDATED_AFTER_CREATED_THRESHOLD_MS;
}

/**
 * Clasifica el estado de ingreso y registro de datos nuevos de un usuario:
 * - 'con_datos_nuevos': Tiene postítulos, experiencia laboral, ficha personal actualizada o consentimiento registrado.
 * - 'sin_datos_nuevos': Registra ingreso/aceptación de términos o actualización de cuenta, pero sin datos curriculares nuevos.
 * - 'nunca_ingresado': Cuenta creada/precargada sin registros de ingreso ni datos nuevos cargados.
 */
export function classifyUserDataActivity(
  candidate: CompleteCandidateProfile | null | undefined,
  loginStats?: UserLoginStats | null
): BulkCandidateActivityMetadata {
  const dp = candidate?.datosPersonales || null;
  const postitulosCount = Array.isArray(candidate?.postitulos) ? candidate.postitulos.length : 0;
  const experienciasCount = Array.isArray(candidate?.experiencias) ? candidate.experiencias.length : 0;
  const totalAntecedentes = postitulosCount + experienciasCount;

  const loginCount = Math.max(0, loginStats?.loginCount || 0);
  const lastLoginAt = loginStats?.lastLoginAt || null;

  const hasUpdatedPersonalData = Boolean(
    dp &&
      (wasUpdatedAfterCreation(dp.created_at, dp.updated_at) ||
        Boolean((dp.comuna || '').trim()) ||
        Boolean((dp.direccion || '').trim()))
  );
  const hasAcceptedTerms = Boolean(candidate?.acepta);
  const hasAuthorization = Boolean(dp?.autorizo || dp?.he_leido);
  const hasUserAccountUpdate = wasUpdatedAfterCreation(
    candidate?.created_at,
    candidate?.user_updated_at
  );

  const hasNewDataEntered =
    totalAntecedentes > 0 || hasUpdatedPersonalData || hasAuthorization;
  const hasEverEntered =
    loginCount > 0 || hasAcceptedTerms || hasUserAccountUpdate;

  let status: UserDataActivityStatus;
  if (hasNewDataEntered) {
    status = 'con_datos_nuevos';
  } else if (hasEverEntered) {
    status = 'sin_datos_nuevos';
  } else {
    status = 'nunca_ingresado';
  }

  const detailParts: string[] = [];
  if (postitulosCount > 0) {
    detailParts.push(`${postitulosCount} ${postitulosCount === 1 ? 'título' : 'títulos'}`);
  }
  if (experienciasCount > 0) {
    detailParts.push(`${experienciasCount} exp.`);
  }
  if (hasUpdatedPersonalData) {
    detailParts.push('Ficha actualizada');
  }
  if (hasAuthorization) {
    detailParts.push('Autorizado');
  }
  if (loginCount > 0) {
    detailParts.push(`${loginCount} ${loginCount === 1 ? 'ingreso' : 'ingresos'}`);
  } else if (hasAcceptedTerms) {
    detailParts.push('Términos aceptados');
  } else if (hasUserAccountUpdate && !hasNewDataEntered) {
    detailParts.push('Cuenta actualizada');
  }

  const detailSummary =
    detailParts.length > 0
      ? detailParts.join(' · ')
      : 'Sin ingresos ni datos curriculares';

  return {
    status,
    statusLabel: ACTIVITY_STATUS_LABELS[status],
    detailSummary,
    postitulosCount,
    experienciasCount,
    totalAntecedentes,
    loginCount,
    lastLoginAt,
    hasUpdatedPersonalData,
    hasAcceptedTerms,
    hasAuthorization,
  };
}

function parseNumericRut(rawRut: string): number {
  const body = rawRut.replace(/[^0-9]/g, '');
  if (!body) return 0;
  // Quitar dígito verificador si existe guion y el DV era dígito
  const numericBody = rawRut.includes('-')
    ? rawRut.split('-')[0].replace(/[^0-9]/g, '')
    : body;
  const parsed = Number.parseInt(numericBody, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Enriquece la lista de candidatos con metadatos de actividad/datos para filtrado y ordenamiento.
 */
export function enrichCandidatesForBulkPassword(
  candidates: readonly CompleteCandidateProfile[] | null | undefined,
  loginStatsByRut?: ReadonlyMap<string, UserLoginStats> | null
): EnrichedBulkPasswordCandidate[] {
  if (!Array.isArray(candidates) || candidates.length === 0) return [];

  return candidates.map(candidate => {
    const dp = candidate.datosPersonales;
    const displayRut = (dp?.rut || candidate.user_rut || '').trim() || 'Sin RUT';
    const rutKey = displayRut.toUpperCase();
    const loginStats = loginStatsByRut ? loginStatsByRut.get(rutKey) || null : null;

    const displayName = dp
      ? `${dp.nombres || ''} ${dp.apellido_paterno || ''} ${dp.apellido_materno || ''}`.trim() || candidate.username || 'Sin nombre'
      : candidate.username || 'Sin nombre';
    const displayEmail = (candidate.user_email || dp?.email || '').trim() || 'Sin correo';
    const normalizedRole = normalizeUserRole(candidate.rol);
    const activity = classifyUserDataActivity(candidate, loginStats);

    const latestActivityTimestamp = Math.max(
      toSafeTime(candidate.created_at),
      toSafeTime(candidate.user_updated_at),
      toSafeTime(dp?.updated_at),
      toSafeTime(activity.lastLoginAt)
    );

    const isAuthorizedForSearch = Boolean(dp?.autorizo);
    const searchAuthorizationStatus: SearchAuthorizationFilterValue = isAuthorizedForSearch
      ? 'autorizada'
      : 'no_autorizada';

    return {
      candidate,
      normalizedRole,
      displayRut,
      numericRut: parseNumericRut(displayRut),
      displayName,
      displayEmail,
      isAuthorizedForSearch,
      searchAuthorizationStatus,
      activity,
      latestActivityTimestamp,
    };
  });
}

/**
 * Filtra y ordena inmutablemente la lista enriquecida de usuarios por roles, estado de datos,
 * texto libre y criterio de ordenamiento.
 */
export function filterAndSortBulkCandidates(
  enrichedCandidates: readonly EnrichedBulkPasswordCandidate[] | null | undefined,
  filters: BulkPasswordFilterState,
  sortConfig: BulkPasswordSortConfig
): EnrichedBulkPasswordCandidate[] {
  if (!Array.isArray(enrichedCandidates) || enrichedCandidates.length === 0) return [];

  const allowedRoles = new Set<UserRole>(filters.roles || []);
  const allowedStatuses = new Set<UserDataActivityStatus>(filters.activityStatuses || []);
  const allowedSearchAuth =
    filters.searchAuthorizationStatuses !== undefined
      ? new Set<SearchAuthorizationFilterValue>(filters.searchAuthorizationStatuses)
      : null;
  const cleanTerm = normalizeComparableText(filters.searchTerm);

  const filtered: EnrichedBulkPasswordCandidate[] = enrichedCandidates.filter(
    (item: EnrichedBulkPasswordCandidate) => {
      if (!allowedRoles.has(item.normalizedRole)) return false;
      if (!allowedStatuses.has(item.activity.status)) return false;
      if (allowedSearchAuth !== null && !allowedSearchAuth.has(item.searchAuthorizationStatus)) {
        return false;
      }

      if (cleanTerm) {
        const authLabel = item.isAuthorizedForSearch ? 'autorizada busqueda' : 'no autorizada';
        const haystack = normalizeComparableText(
          `${item.displayRut} ${item.displayName} ${item.displayEmail} ${item.candidate.username || ''} ${item.normalizedRole} ${item.activity.statusLabel} ${authLabel}`
        );
        if (!haystack.includes(cleanTerm)) return false;
      }

      return true;
    }
  );

  const multiplier = sortConfig.direction === 'asc' ? 1 : -1;

  return [...filtered].sort(
    (a: EnrichedBulkPasswordCandidate, b: EnrichedBulkPasswordCandidate) => {
    let comparison = 0;

    switch (sortConfig.field) {
      case 'name':
        comparison = a.displayName.localeCompare(b.displayName, 'es', { sensitivity: 'base' });
        break;
      case 'rut':
        comparison = a.numericRut - b.numericRut || a.displayRut.localeCompare(b.displayRut, 'es');
        break;
      case 'email':
        comparison = a.displayEmail.localeCompare(b.displayEmail, 'es', { sensitivity: 'base' });
        break;
      case 'role':
        comparison =
          ROLE_SORT_RANK[a.normalizedRole] - ROLE_SORT_RANK[b.normalizedRole] ||
          a.displayName.localeCompare(b.displayName, 'es', { sensitivity: 'base' });
        break;
      case 'search_authorization':
        comparison =
          Number(b.isAuthorizedForSearch) - Number(a.isAuthorizedForSearch) ||
          a.displayName.localeCompare(b.displayName, 'es', { sensitivity: 'base' });
        break;
      case 'activity_status':
        comparison =
          ACTIVITY_STATUS_SORT_RANK[a.activity.status] - ACTIVITY_STATUS_SORT_RANK[b.activity.status] ||
          b.activity.totalAntecedentes - a.activity.totalAntecedentes ||
          a.displayName.localeCompare(b.displayName, 'es', { sensitivity: 'base' });
        break;
      case 'antecedentes':
        comparison =
          a.activity.totalAntecedentes - b.activity.totalAntecedentes ||
          a.displayName.localeCompare(b.displayName, 'es', { sensitivity: 'base' });
        break;
      case 'logins':
        comparison =
          a.activity.loginCount - b.activity.loginCount ||
          a.displayName.localeCompare(b.displayName, 'es', { sensitivity: 'base' });
        break;
      case 'created_at':
        comparison =
          toSafeTime(a.candidate.created_at) - toSafeTime(b.candidate.created_at) ||
          a.displayName.localeCompare(b.displayName, 'es', { sensitivity: 'base' });
        break;
      default:
        comparison = 0;
    }

    return comparison * multiplier;
  });
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Construye un archivo CSV (UTF-8 con BOM para Excel) con el resultado del cambio masivo de contraseñas.
 */
export function buildBulkCredentialsCsv(
  results: readonly BulkPasswordResetResultItem[] | null | undefined
): string {
  const headers = [
    'RUT',
    'Nombre',
    'Correo Electrónico',
    'Tipo de Usuario',
    'Estado de Datos',
    'Nueva Contraseña',
    'Resultado',
    'Detalle Error',
  ];

  const rows = (Array.isArray(results) ? results : []).map(item =>
    [
      escapeCsvCell(item.rut),
      escapeCsvCell(item.nombre),
      escapeCsvCell(item.email),
      escapeCsvCell(item.rol),
      escapeCsvCell(item.activityStatusLabel),
      escapeCsvCell(item.success ? item.generatedPassword : ''),
      escapeCsvCell(item.success ? 'Actualizada' : 'Error'),
      escapeCsvCell(item.errorMessage || ''),
    ].join(',')
  );

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}
