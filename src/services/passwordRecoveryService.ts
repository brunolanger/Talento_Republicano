import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { validateRun } from '../utils/runValidator';
import {
  isValidRecoveryTokenFormat,
  UNIFORM_RECOVERY_SUCCESS_MESSAGE,
} from '../utils/passwordRecovery';

export interface PasswordRecoveryRequestResponse {
  ok: boolean;
  message: string;
}

export interface PasswordResetTokenValidationResult {
  isValid: boolean;
  rutMasked?: string | null;
  expiresAt?: string | null;
  reason?: string;
}

export interface PasswordResetCompleteResult {
  success: boolean;
  message: string;
}

const RECOVERY_ENDPOINT = './api/password-recovery.php';

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

async function postRecoveryEndpoint<T>(payload: Record<string, unknown>): Promise<{
  status: number;
  data: T | null;
  isJson: boolean;
}> {
  const response = await fetch(RECOVERY_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return { status: response.status, data: null, isJson: false };
  }

  const data = (await response.json()) as T;
  return { status: response.status, data, isJson: true };
}

/**
 * Servicio desacoplado de recuperación de contraseñas.
 * Delega el envío SMTP y validación de secreto al endpoint servidor PHP,
 * manteniendo las credenciales de correo fuera del cliente.
 */
export class PasswordRecoveryService {
  /**
   * Solicita el envío de un enlace seguro de recuperación al correo asociado al RUT.
   */
  static async requestRecoveryByRut(rawRut: string): Promise<PasswordRecoveryRequestResponse> {
    const runValidation = validateRun(rawRut);
    if (!runValidation.isValid || !runValidation.cleanRun) {
      throw new Error(
        runValidation.error || 'Ingrese un RUT chileno válido sin puntos y con guion (ej: 12345678-9).'
      );
    }

    const { status, data, isJson } = await postRecoveryEndpoint<{
      ok?: boolean;
      message?: string;
    }>({
      action: 'request',
      rut: runValidation.cleanRun,
    });

    if (!isJson || !data) {
      throw new Error(
        'El servicio de envío de correos de recuperación solo está disponible en el servidor web publicado (PHP/SMTP).'
      );
    }

    if (status < 200 || status >= 300 || !data.ok) {
      throw new Error(
        data.message || 'No fue posible procesar la solicitud de recuperación de contraseña.'
      );
    }

    return {
      ok: true,
      message: data.message || UNIFORM_RECOVERY_SUCCESS_MESSAGE,
    };
  }

  /**
   * Verifica la validez de un token de recuperación antes de permitir cambiar la clave.
   */
  static async validateResetToken(rawToken: string): Promise<PasswordResetTokenValidationResult> {
    if (!isValidRecoveryTokenFormat(rawToken)) {
      return { isValid: false, reason: 'invalid' };
    }

    const normalizedToken = rawToken.trim().toLowerCase();

    try {
      const { data, isJson } = await postRecoveryEndpoint<{
        is_valid?: boolean;
        rut_masked?: string | null;
        expires_at?: string | null;
        reason?: string;
      }>({
        action: 'validate',
        token: normalizedToken,
      });

      if (isJson && data) {
        return {
          isValid: Boolean(data.is_valid),
          rutMasked: data.rut_masked ?? null,
          expiresAt: data.expires_at ?? null,
          reason: data.reason || (data.is_valid ? 'ok' : 'invalid'),
        };
      }
    } catch {
      // Fallback a RPC de Supabase si el entorno local Vite no ejecuta PHP
    }

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      const tokenHash = await sha256Hex(normalizedToken);
      const { data, error } = await client.rpc('validate_password_reset_token', {
        p_token_hash: tokenHash,
      });
      if (error || !data) {
        return { isValid: false, reason: 'invalid' };
      }
      return {
        isValid: Boolean(data.is_valid),
        rutMasked: data.rut_masked ?? null,
        expiresAt: data.expires_at ?? null,
        reason: data.reason || (data.is_valid ? 'ok' : 'invalid'),
      };
    }

    return { isValid: false, reason: 'invalid' };
  }

  /**
   * Completa el restablecimiento de contraseña consumiendo el token de un solo uso.
   */
  static async completePasswordReset(
    rawToken: string,
    newPassword: string
  ): Promise<PasswordResetCompleteResult> {
    if (!isValidRecoveryTokenFormat(rawToken)) {
      throw new Error('El enlace de recuperación no es válido.');
    }

    const normalizedToken = rawToken.trim().toLowerCase();
    const cleanPassword = newPassword.trim();

    try {
      const { status, data, isJson } = await postRecoveryEndpoint<{
        ok?: boolean;
        message?: string;
      }>({
        action: 'complete',
        token: normalizedToken,
        newPassword: cleanPassword,
      });

      if (isJson && data) {
        if (status < 200 || status >= 300 || !data.ok) {
          throw new Error(data.message || 'No fue posible actualizar tu contraseña.');
        }
        return {
          success: true,
          message: data.message || 'Tu contraseña ha sido actualizada correctamente.',
        };
      }
    } catch (err: any) {
      if (err instanceof Error && !err.message.includes('Failed to fetch')) {
        throw err;
      }
    }

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      const tokenHash = await sha256Hex(normalizedToken);
      const { data, error } = await client.rpc('complete_password_reset', {
        p_token_hash: tokenHash,
        p_new_password: cleanPassword,
      });

      if (error) {
        throw new Error(error.message || 'Error al actualizar la contraseña.');
      }
      if (!data?.success) {
        throw new Error(data?.message || 'No fue posible actualizar tu contraseña.');
      }

      return {
        success: true,
        message: data.message || 'Tu contraseña ha sido actualizada correctamente.',
      };
    }

    throw new Error('No se pudo conectar con el servicio de restablecimiento de contraseña.');
  }
}
