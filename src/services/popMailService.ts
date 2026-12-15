import { isPopMailAdmin, POP_MAIL_ADMIN_RUT_DISPLAY, ProtectedUserCheckInput } from '../utils/userSecurity';
import { validateComposeMailInput } from '../utils/popMailUtils';
import type {
  DeletePopMailResult,
  PopMailAttachmentDownload,
  PopMailDetail,
  PopMailListResponse,
  PopMailMailboxInfo,
  SendPopMailPayload,
  SendPopMailResult,
} from '../types/popMail.types';

const POP_MAIL_ENDPOINT = './api/pop-mail.php';

/**
 * Error tipado cuando el servidor exige verificación de sesión del usuario 13961491-7.
 */
export class PopMailAuthRequiredError extends Error {
  readonly code = 'AUTH_REQUIRED';

  constructor(message?: string) {
    super(
      message ||
        `Debes confirmar tu contraseña de acceso (${POP_MAIL_ADMIN_RUT_DISPLAY}) para abrir el buzón POP3/SMTP.`
    );
    this.name = 'PopMailAuthRequiredError';
  }
}

interface PopMailRawResponse {
  ok?: boolean;
  code?: string;
  message?: string;
  authenticated?: boolean;
  mailbox?: PopMailMailboxInfo | null;
  totalMessages?: number;
  totalBytes?: number;
  page?: number;
  pageSize?: number;
  messages?: PopMailListResponse['messages'];
  result?: SendPopMailResult;
  deletedCount?: number;
  deletedUidls?: string[];
  notFoundUidls?: string[];
  filename?: string;
  contentType?: string;
  sizeBytes?: number;
  base64Content?: string;
}

function assertAuthorizedUser(user?: ProtectedUserCheckInput | null): void {
  if (!isPopMailAdmin(user)) {
    throw new Error(
      `Acceso denegado: la aplicación de correo POP3/SMTP es exclusiva para el usuario ${POP_MAIL_ADMIN_RUT_DISPLAY}.`
    );
  }
}

async function postMailEndpoint(payload: Record<string, unknown>): Promise<{
  status: number;
  data: PopMailRawResponse;
}> {
  let response: Response;
  try {
    response = await fetch(POP_MAIL_ENDPOINT, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('No fue posible conectar con el servidor de correo. Verifique su conexión.');
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    throw new Error(
      'El cliente de correo POP3/SMTP solo está disponible en el servidor web publicado con soporte PHP.'
    );
  }

  const data = (await response.json()) as PopMailRawResponse;

  if (response.status === 401 && data.code === 'AUTH_REQUIRED') {
    throw new PopMailAuthRequiredError(data.message);
  }

  if (response.status < 200 || response.status >= 300 || !data.ok) {
    throw new Error(data.message || 'Ocurrió un error al operar sobre el servidor de correo.');
  }

  return { status: response.status, data };
}

/**
 * Servicio desacoplado para lectura, eliminación y envío de correos POP3/SMTP.
 * Mantiene todas las credenciales exclusivamente en el servidor PHP protegido.
 */
export class PopMailService {
  /**
   * Establece la sesión firmada HttpOnly en el servidor para el usuario 13961491-7.
   */
  static async authenticate(rut: string, password: string): Promise<PopMailMailboxInfo> {
    if (!rut.trim() || !password) {
      throw new Error('Debe ingresar su contraseña de plataforma para verificar el acceso.');
    }

    const { data } = await postMailEndpoint({
      action: 'auth',
      rut: rut.trim(),
      password,
    });

    if (!data.mailbox) {
      throw new Error('No se recibió la configuración del buzón desde el servidor.');
    }

    return data.mailbox;
  }

  /**
   * Cierra la sesión firmada del cliente de correo en el servidor.
   */
  static async logout(): Promise<void> {
    try {
      await fetch(POP_MAIL_ENDPOINT, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
    } catch {
      // Ignorar silenciosamente si el entorno local no tiene PHP activo
    }
  }

  /**
   * Obtiene la bandeja de entrada POP3 (más recientes primero).
   */
  static async listMessages(
    user: ProtectedUserCheckInput | null | undefined,
    page = 1,
    pageSize = 50
  ): Promise<PopMailListResponse> {
    assertAuthorizedUser(user);

    const { data } = await postMailEndpoint({
      action: 'list',
      page,
      pageSize,
    });

    return {
      mailbox: data.mailbox as PopMailMailboxInfo,
      totalMessages: data.totalMessages ?? 0,
      totalBytes: data.totalBytes ?? 0,
      page: data.page ?? page,
      pageSize: data.pageSize ?? pageSize,
      messages: data.messages ?? [],
    };
  }

  /**
   * Lee el contenido completo (encabezados, texto, HTML y lista de adjuntos) de un correo por su UIDL.
   */
  static async readMessage(
    user: ProtectedUserCheckInput | null | undefined,
    uidl: string
  ): Promise<PopMailDetail> {
    assertAuthorizedUser(user);

    if (!uidl.trim()) {
      throw new Error('Identificador de mensaje inválido.');
    }

    const { data } = await postMailEndpoint({
      action: 'read',
      uidl: uidl.trim(),
    });

    const detail = (data as unknown as { message?: PopMailDetail }).message;
    if (!detail || !detail.uidl) {
      throw new Error('No fue posible decodificar el contenido del correo seleccionado.');
    }

    return detail;
  }

  /**
   * Descarga un archivo adjunto específico de un correo POP3.
   */
  static async downloadAttachment(
    user: ProtectedUserCheckInput | null | undefined,
    uidl: string,
    attachmentIndex: number
  ): Promise<PopMailAttachmentDownload> {
    assertAuthorizedUser(user);

    const { data } = await postMailEndpoint({
      action: 'attachment',
      uidl: uidl.trim(),
      attachmentIndex,
    });

    if (!data.base64Content || !data.filename) {
      throw new Error('No se pudo obtener el archivo adjunto.');
    }

    return {
      filename: data.filename,
      contentType: data.contentType || 'application/octet-stream',
      sizeBytes: data.sizeBytes ?? 0,
      base64Content: data.base64Content,
    };
  }

  /**
   * Elimina permanentemente uno o varios correos del servidor POP3 usando su UIDL único.
   */
  static async deleteMessages(
    user: ProtectedUserCheckInput | null | undefined,
    uidls: readonly string[]
  ): Promise<DeletePopMailResult> {
    assertAuthorizedUser(user);

    const cleanUidls = uidls.map(u => u.trim()).filter(Boolean);
    if (cleanUidls.length === 0) {
      throw new Error('Debe seleccionar al menos un correo para eliminar.');
    }

    const { data } = await postMailEndpoint({
      action: 'delete',
      uidls: cleanUidls,
    });

    return {
      deletedCount: data.deletedCount ?? 0,
      deletedUidls: data.deletedUidls ?? [],
      notFoundUidls: data.notFoundUidls ?? [],
    };
  }

  /**
   * Envía un correo electrónico a través de SMTP (STARTTLS puerto 587).
   */
  static async sendMessage(
    user: ProtectedUserCheckInput | null | undefined,
    payload: SendPopMailPayload
  ): Promise<SendPopMailResult> {
    assertAuthorizedUser(user);

    const validation = validateComposeMailInput(payload);
    if (!validation.isValid) {
      throw new Error(validation.errors[0]);
    }

    const { data } = await postMailEndpoint({
      action: 'send',
      to: validation.toList,
      cc: validation.ccList,
      bcc: validation.bccList,
      subject: payload.subject.trim(),
      bodyText: payload.bodyText,
      inReplyTo: payload.inReplyTo || '',
    });

    if (!data.result) {
      throw new Error('No se recibió confirmación del envío SMTP.');
    }

    return data.result;
  }
}
