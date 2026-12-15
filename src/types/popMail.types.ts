/**
 * Tipos de dominio inmutables para el Cliente de Correo POP3 / SMTP
 * exclusivo del administrador autorizado (13961491-7).
 */

export interface PopMailMailboxInfo {
  readonly mailboxEmail: string;
  readonly popHost: string;
  readonly popPort: number;
  readonly smtpHost: string;
  readonly smtpPort: number;
  readonly authorizedRut: string;
}

export interface PopMailSummary {
  readonly msgNum: number;
  readonly uidl: string;
  readonly sizeBytes: number;
  readonly from: string;
  readonly to: string;
  readonly cc: string;
  readonly subject: string;
  readonly dateRaw: string;
  readonly dateIso: string | null;
  readonly messageId: string;
  readonly hasAttachments: boolean;
}

export interface PopMailAttachmentMeta {
  readonly index: number;
  readonly filename: string;
  readonly contentType: string;
  readonly sizeBytes: number;
}

export interface PopMailDetail extends PopMailSummary {
  readonly replyTo: string;
  readonly textBody: string;
  readonly htmlBody: string;
  readonly attachments: readonly PopMailAttachmentMeta[];
}

export interface PopMailListResponse {
  readonly mailbox: PopMailMailboxInfo;
  readonly totalMessages: number;
  readonly totalBytes: number;
  readonly page: number;
  readonly pageSize: number;
  readonly messages: readonly PopMailSummary[];
}

export interface SendPopMailPayload {
  readonly to: string;
  readonly cc?: string;
  readonly bcc?: string;
  readonly subject: string;
  readonly bodyText: string;
  readonly inReplyTo?: string;
}

export interface SendPopMailResult {
  readonly messageId: string;
  readonly sentAt: string;
  readonly recipientsCount: number;
}

export interface DeletePopMailResult {
  readonly deletedCount: number;
  readonly deletedUidls: readonly string[];
  readonly notFoundUidls: readonly string[];
}

export interface PopMailAttachmentDownload {
  readonly filename: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly base64Content: string;
}
