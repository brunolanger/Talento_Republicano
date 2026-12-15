<?php
declare(strict_types=1);

/**
 * Endpoint seguro del lado servidor para Recuperación de Contraseñas ("Recuperar Mi Clave").
 * Cumple estándares OWASP:
 * - Credenciales SMTP y secreto de servidor cargados únicamente desde smtp.config.php (bloqueado por .htaccess) o ENV.
 * - Tokens criptográficos de 256 bits almacenados solo como hash SHA-256 con expiración de 30 min y un solo uso.
 * - Respuesta uniforme anti-enumeración de usuarios/correos.
 * - Protección contra Host Header Injection al construir el enlace de restablecimiento.
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'message' => 'Método no permitido.'], JSON_UNESCAPED_UNICODE);
    exit;
}

const UNIFORM_RECOVERY_MESSAGE = 'Si el RUT ingresado se encuentra registrado y posee un correo electrónico válido asociado, hemos enviado un enlace seguro para restablecer tu contraseña (válido por 30 minutos). Revisa tu bandeja de entrada y carpeta de spam.';

/**
 * Carga configuración sensible desde smtp.config.php (generado en despliegue) o variables de entorno.
 */
function loadRecoveryConfig(): array {
    $fileConfig = [];
    $configPath = __DIR__ . '/smtp.config.php';
    if (is_file($configPath) && is_readable($configPath)) {
        $loaded = require $configPath;
        if (is_array($loaded)) {
            $fileConfig = $loaded;
        }
    }

    $get = static function (string $key, string $default = '') use ($fileConfig): string {
        if (isset($fileConfig[$key]) && is_string($fileConfig[$key]) && trim($fileConfig[$key]) !== '') {
            return trim($fileConfig[$key]);
        }
        $envVal = getenv($key);
        if (is_string($envVal) && trim($envVal) !== '') {
            return trim($envVal);
        }
        return $default;
    };

    return [
        'smtp_host' => $get('SMTP_HOST', 'mail.republicanosaraucania.cl'),
        'smtp_port' => (int)$get('SMTP_PORT', '587'),
        'smtp_user' => $get('SMTP_USER', ''),
        'smtp_password' => $get('SMTP_PASSWORD', ''),
        'supabase_url' => rtrim($get('SUPABASE_URL', ''), '/'),
        'supabase_anon_key' => $get('SUPABASE_ANON_KEY', ''),
        'server_secret' => $get('PASSWORD_RECOVERY_SERVER_SECRET', ''),
    ];
}

/**
 * Valida y normaliza un RUT chileno al formato XXXXXXXX-X (sin puntos, con guion).
 */
function normalizeAndValidateChileanRut(string $rawRut): ?string {
    $clean = strtoupper(preg_replace('/[^0-9kK]/', '', trim($rawRut)) ?? '');
    if (strlen($clean) < 7 || strlen($clean) > 9) {
        return null;
    }

    $body = substr($clean, 0, -1);
    $dv = substr($clean, -1);

    if (!ctype_digit($body)) {
        return null;
    }

    $sum = 0;
    $multiplier = 2;
    for ($i = strlen($body) - 1; $i >= 0; $i--) {
        $sum += ((int)$body[$i]) * $multiplier;
        $multiplier = $multiplier === 7 ? 2 : $multiplier + 1;
    }

    $remainder = 11 - ($sum % 11);
    $expectedDv = $remainder === 11 ? '0' : ($remainder === 10 ? 'K' : (string)$remainder);

    if ($dv !== $expectedDv) {
        return null;
    }

    return $body . '-' . $dv;
}

/**
 * Ejecuta una llamada RPC a Supabase PostgREST vía cURL.
 */
function callSupabaseRpc(array $config, string $rpcName, array $payload): array {
    $url = $config['supabase_url'] . '/rest/v1/rpc/' . $rpcName;
    $ch = curl_init($url);
    if ($ch === false) {
        throw new RuntimeException('No se pudo inicializar el cliente HTTP interno.');
    }

    $jsonBody = json_encode($payload, JSON_UNESCAPED_UNICODE);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $jsonBody,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'Accept: application/json',
            'apikey: ' . $config['supabase_anon_key'],
            'Authorization: Bearer ' . $config['supabase_anon_key'],
        ],
    ]);

    $responseBody = curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);

    if ($responseBody === false) {
        throw new RuntimeException('Error de comunicación con la base de datos: ' . $curlError);
    }

    $decoded = json_decode($responseBody, true);
    if ($httpCode < 200 || $httpCode >= 300) {
        $detail = is_array($decoded) && isset($decoded['message']) ? (string)$decoded['message'] : ('HTTP ' . $httpCode);
        throw new RuntimeException('Error en operación de seguridad: ' . $detail);
    }

    return is_array($decoded) ? $decoded : [];
}

/**
 * Lee una respuesta SMTP completa (incluyendo líneas multilínea con guion).
 */
function smtpReadResponse($socket): array {
    $lines = [];
    $code = 0;
    while (($line = fgets($socket, 1024)) !== false) {
        $trimmed = rtrim($line, "\r\n");
        $lines[] = $trimmed;
        if (strlen($trimmed) >= 3 && ctype_digit(substr($trimmed, 0, 3))) {
            $code = (int)substr($trimmed, 0, 3);
        }
        if (strlen($trimmed) < 4 || $trimmed[3] !== '-') {
            break;
        }
    }
    return ['code' => $code, 'message' => implode(' | ', $lines)];
}

/**
 * Envía un comando SMTP y valida el código esperado.
 */
function smtpCommand($socket, string $command, array $expectedCodes): array {
    fwrite($socket, $command . "\r\n");
    $resp = smtpReadResponse($socket);
    if (!in_array($resp['code'], $expectedCodes, true)) {
        throw new RuntimeException('SMTP_ERR_' . $resp['code'] . ': ' . $resp['message']);
    }
    return $resp;
}

/**
 * Envía correo HTML + texto plano usando SMTPS (465) o STARTTLS (587) sin dependencias externas.
 */
function sendSmtpRecoveryEmail(
    array $config,
    string $toEmail,
    string $recipientName,
    string $resetLink,
    int $ttlMinutes
): void {
    $host = $config['smtp_host'];
    $port = $config['smtp_port'];
    $user = $config['smtp_user'];
    $pass = $config['smtp_password'];

    if ($user === '' || $pass === '') {
        throw new RuntimeException('SMTP_NOT_CONFIGURED');
    }

    $transport = ($port === 465 ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $context = stream_context_create([
        'ssl' => [
            'verify_peer' => true,
            'verify_peer_name' => true,
            'allow_self_signed' => false,
        ],
    ]);

    $errno = 0;
    $errstr = '';
    $socket = @stream_socket_client($transport, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $context);
    if (!$socket) {
        throw new RuntimeException("No se pudo conectar al servidor SMTP ({$errno}): {$errstr}");
    }

    stream_set_timeout($socket, 15);

    try {
        $greeting = smtpReadResponse($socket);
        if ($greeting['code'] !== 220) {
            throw new RuntimeException('SMTP greeting inválido: ' . $greeting['message']);
        }

        $ehloHost = preg_replace('/[^a-zA-Z0-9.\-]/', '', $_SERVER['SERVER_NAME'] ?? 'localhost') ?: 'localhost';
        smtpCommand($socket, 'EHLO ' . $ehloHost, [250]);

        if ($port !== 465) {
            smtpCommand($socket, 'STARTTLS', [220]);
            $cryptoOk = stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
            if ($cryptoOk !== true) {
                throw new RuntimeException('No se pudo negociar cifrado TLS con el servidor SMTP.');
            }
            smtpCommand($socket, 'EHLO ' . $ehloHost, [250]);
        }

        smtpCommand($socket, 'AUTH LOGIN', [334]);
        smtpCommand($socket, base64_encode($user), [334]);
        smtpCommand($socket, base64_encode($pass), [235]);

        smtpCommand($socket, 'MAIL FROM:<' . $user . '>', [250]);
        smtpCommand($socket, 'RCPT TO:<' . $toEmail . '>', [250, 251]);
        smtpCommand($socket, 'DATA', [354]);

        $safeName = htmlspecialchars($recipientName, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $safeLink = htmlspecialchars($resetLink, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $boundary = 'tr_alt_' . bin2hex(random_bytes(12));

        // Alinear dominio de Message-ID con el dominio real del remitente (evita penalización antispam)
        $senderDomain = 'republicanosaraucania.cl';
        $atPos = strrpos($user, '@');
        if ($atPos !== false) {
            $parsedDomain = preg_replace('/[^a-zA-Z0-9.\-]/', '', substr($user, $atPos + 1)) ?: '';
            if ($parsedDomain !== '') {
                $senderDomain = strtolower($parsedDomain);
            }
        }

        $subject = 'Restablecimiento de clave - Repositorio de Talento';
        $fromHeader = 'Talento Republicano <' . $user . '>';
        $replyToHeader = 'Talento Republicano <' . $user . '>';
        $cleanToName = trim(str_replace(['"', "\r", "\n"], '', $recipientName));
        if ($cleanToName === '') {
            $toHeader = '<' . $toEmail . '>';
        } elseif (preg_match('/[^\x20-\x7E]/', $cleanToName)) {
            $toHeader = '=?UTF-8?B?' . base64_encode($cleanToName) . '?= <' . $toEmail . '>';
        } else {
            $toHeader = '"' . $cleanToName . '" <' . $toEmail . '>';
        }
        $messageId = '<' . bin2hex(random_bytes(16)) . '@' . $senderDomain . '>';

        $plainText = "Hola {$recipientName},\r\n\r\n"
            . "Recibimos una solicitud desde la plataforma Repositorio de Talento para restablecer la clave de acceso de tu cuenta.\r\n\r\n"
            . "Para elegir una nueva clave, ingresa al siguiente enlace (valido por {$ttlMinutes} minutos y de un solo uso):\r\n"
            . "{$resetLink}\r\n\r\n"
            . "Si tu no realizaste esta solicitud, puedes ignorar este mensaje; tu clave actual permanecera sin cambios.\r\n\r\n"
            . "Saludos,\r\nEquipo Repositorio de Talento\r\nPartido Republicano de Chile\r\n";

        $htmlBody = '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Restablecimiento de clave</title></head>'
            . '<body style="margin:0;padding:0;background-color:#ebeff6;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">'
            . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 16px;">'
            . '<tr><td align="center">'
            . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #cbd5e1;">'
            . '<tr><td style="background:#1a1449;padding:22px 28px;border-bottom:4px solid #ad0e24;">'
            . '<h1 style="margin:0;font-size:19px;color:#ffffff;font-weight:700;">Repositorio de Talento</h1>'
            . '<p style="margin:4px 0 0 0;font-size:12px;color:#dbeafe;">Notificacion de acceso a tu cuenta</p>'
            . '</td></tr>'
            . '<tr><td style="padding:26px 28px;">'
            . '<p style="margin:0 0 14px 0;font-size:15px;">Hola <strong>' . $safeName . '</strong>,</p>'
            . '<p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#334155;">'
            . 'Recibimos tu solicitud desde la plataforma Repositorio de Talento para definir una nueva clave de acceso. Usa el siguiente boton para continuar:'
            . '</p>'
            . '<div style="text-align:center;margin:22px 0;">'
            . '<a href="' . $safeLink . '" style="display:inline-block;background:#2b456d;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 24px;border-radius:8px;">Definir nueva clave</a>'
            . '</div>'
            . '<p style="margin:0 0 12px 0;font-size:12px;color:#475569;line-height:1.5;">'
            . 'Por tu seguridad, este enlace es de <strong>un solo uso</strong> y estara disponible durante <strong>' . $ttlMinutes . ' minutos</strong>.'
            . '</p>'
            . '<p style="margin:0 0 12px 0;font-size:11px;color:#64748b;word-break:break-all;">'
            . 'Tambien puedes copiar y pegar este enlace en tu navegador:<br>' . $safeLink
            . '</p>'
            . '<hr style="border:none;border-top:1px solid #e2e8f0;margin:18px 0;">'
            . '<p style="margin:0;font-size:11px;color:#64748b;">Si no solicitaste este restablecimiento, puedes ignorar este correo. Tu clave actual no sufrira modificaciones.</p>'
            . '</td></tr></table>'
            . '</td></tr></table></body></html>';

        // Codificación quoted-printable (estándar transaccional con mucho menor puntaje antispam que Base64)
        $encodedPlain = preg_replace('/^\./m', '..', quoted_printable_encode($plainText)) ?? quoted_printable_encode($plainText);
        $encodedHtml = preg_replace('/^\./m', '..', quoted_printable_encode($htmlBody)) ?? quoted_printable_encode($htmlBody);

        $rawMessage = implode("\r\n", [
            'Date: ' . gmdate('D, d M Y H:i:s') . ' +0000',
            'From: ' . $fromHeader,
            'Reply-To: ' . $replyToHeader,
            'To: ' . $toHeader,
            'Subject: ' . $subject,
            'Message-ID: ' . $messageId,
            'MIME-Version: 1.0',
            'Content-Language: es-CL',
            'Auto-Submitted: auto-generated',
            'X-Auto-Response-Suppress: OOF, AutoReply',
            'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
            '',
            '--' . $boundary,
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: quoted-printable',
            '',
            $encodedPlain,
            '',
            '--' . $boundary,
            'Content-Type: text/html; charset=UTF-8',
            'Content-Transfer-Encoding: quoted-printable',
            '',
            $encodedHtml,
            '',
            '--' . $boundary . '--',
            '.',
        ]);

        fwrite($socket, $rawMessage . "\r\n");
        $dataResp = smtpReadResponse($socket);
        if ($dataResp['code'] !== 250) {
            throw new RuntimeException('SMTP_DATA_ERR_' . $dataResp['code'] . ': ' . $dataResp['message']);
        }

        @smtpCommand($socket, 'QUIT', [221]);
    } finally {
        fclose($socket);
    }
}

/**
 * Construye la URL base segura de la aplicación usando el servidor real (anti Host Header Injection).
 */
function buildSecureAppBaseUrl(): string {
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443)
        || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string)$_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https');

    $scheme = $isHttps ? 'https' : 'http';
    $serverName = preg_replace('/[^a-zA-Z0-9.\-]/', '', (string)($_SERVER['SERVER_NAME'] ?? ''));
    if ($serverName === '') {
        $serverName = preg_replace('/[^a-zA-Z0-9.\-]/', '', (string)($_SERVER['HTTP_HOST'] ?? 'localhost'));
    }

    $scriptName = (string)($_SERVER['SCRIPT_NAME'] ?? '/api/password-recovery.php');
    $basePath = preg_replace('#/api/password-recovery\.php$#i', '', $scriptName) ?? '';
    $basePath = rtrim($basePath, '/');

    return $scheme . '://' . $serverName . $basePath . '/';
}

try {
    $rawInput = file_get_contents('php://input');
    $body = json_decode($rawInput ?: '{}', true);
    if (!is_array($body)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'message' => 'Solicitud JSON inválida.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $action = isset($body['action']) ? strtolower(trim((string)$body['action'])) : 'request';
    $config = loadRecoveryConfig();

    if ($config['supabase_url'] === '' || $config['supabase_anon_key'] === '') {
        http_response_code(503);
        echo json_encode([
            'ok' => false,
            'message' => 'El servicio de recuperación aún no tiene configurada la conexión con la base de datos.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'request') {
        $rawRut = isset($body['rut']) ? (string)$body['rut'] : '';
        $normalizedRut = normalizeAndValidateChileanRut($rawRut);
        if ($normalizedRut === null) {
            http_response_code(400);
            echo json_encode([
                'ok' => false,
                'message' => 'El RUT ingresado no es válido. Verifícalo sin puntos y con guion (ej: 12345678-9).',
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        if ($config['server_secret'] === '') {
            http_response_code(503);
            echo json_encode([
                'ok' => false,
                'message' => 'El servicio de recuperación no está inicializado en el servidor.',
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $rawToken = bin2hex(random_bytes(32));
        $tokenHash = hash('sha256', $rawToken);
        $clientIp = trim((string)($_SERVER['REMOTE_ADDR'] ?? ''));

        $rpcResult = callSupabaseRpc($config, 'request_password_reset_token', [
            'p_rut' => $normalizedRut,
            'p_token_hash' => $tokenHash,
            'p_ip' => $clientIp,
            'p_ttl_minutes' => 30,
            'p_server_secret' => $config['server_secret'],
        ]);

        if (!empty($rpcResult['rate_limited'])) {
            http_response_code(429);
            echo json_encode([
                'ok' => false,
                'message' => 'Has superado el límite de solicitudes de recuperación. Por seguridad, espera 15 minutos antes de intentar nuevamente.',
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        if (!empty($rpcResult['found']) && !empty($rpcResult['email'])) {
            $resetLink = buildSecureAppBaseUrl() . '?reset_token=' . rawurlencode($rawToken);
            $ttlMinutes = isset($rpcResult['ttl_minutes']) ? (int)$rpcResult['ttl_minutes'] : 30;
            $fullName = isset($rpcResult['full_name']) ? (string)$rpcResult['full_name'] : 'Usuario';

            try {
                sendSmtpRecoveryEmail(
                    $config,
                    (string)$rpcResult['email'],
                    $fullName,
                    $resetLink,
                    $ttlMinutes
                );
            } catch (Throwable $mailErr) {
                $errMsg = $mailErr->getMessage();
                error_log('[PasswordRecovery SMTP Error] ' . $errMsg);
                if (strpos($errMsg, 'SMTP_ERR_535') !== false || strpos($errMsg, 'SMTP_NOT_CONFIGURED') !== false) {
                    http_response_code(503);
                    echo json_encode([
                        'ok' => false,
                        'code' => 'SMTP_AUTH_REQUIRED',
                        'message' => 'Error de autenticación con el servidor de correo saliente (SMTP 535). Verifique las credenciales de la cuenta remitente.',
                    ], JSON_UNESCAPED_UNICODE);
                    exit;
                }
                http_response_code(503);
                echo json_encode([
                    'ok' => false,
                    'message' => 'No fue posible enviar el correo de recuperación en este momento. Intenta nuevamente en unos minutos.',
                ], JSON_UNESCAPED_UNICODE);
                exit;
            }
        }

        // Respuesta uniforme anti-enumeración
        echo json_encode([
            'ok' => true,
            'message' => UNIFORM_RECOVERY_MESSAGE,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'validate') {
        $rawToken = isset($body['token']) ? trim((string)$body['token']) : '';
        if (!preg_match('/^[a-fA-F0-9]{64}$/', $rawToken)) {
            http_response_code(400);
            echo json_encode([
                'ok' => false,
                'is_valid' => false,
                'reason' => 'invalid',
                'message' => 'El enlace de recuperación no es válido.',
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $tokenHash = hash('sha256', strtolower($rawToken));
        $rpcResult = callSupabaseRpc($config, 'validate_password_reset_token', [
            'p_token_hash' => $tokenHash,
        ]);

        echo json_encode([
            'ok' => !empty($rpcResult['is_valid']),
            'is_valid' => !empty($rpcResult['is_valid']),
            'rut_masked' => $rpcResult['rut_masked'] ?? null,
            'expires_at' => $rpcResult['expires_at'] ?? null,
            'reason' => $rpcResult['reason'] ?? 'invalid',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'complete') {
        $rawToken = isset($body['token']) ? trim((string)$body['token']) : '';
        $newPassword = isset($body['newPassword']) ? trim((string)$body['newPassword']) : '';

        if (!preg_match('/^[a-fA-F0-9]{64}$/', $rawToken)) {
            http_response_code(400);
            echo json_encode([
                'ok' => false,
                'message' => 'El enlace de recuperación no es válido.',
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        if (strlen($newPassword) < 8) {
            http_response_code(400);
            echo json_encode([
                'ok' => false,
                'message' => 'La nueva contraseña debe tener al menos 8 caracteres.',
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $tokenHash = hash('sha256', strtolower($rawToken));
        $rpcResult = callSupabaseRpc($config, 'complete_password_reset', [
            'p_token_hash' => $tokenHash,
            'p_new_password' => $newPassword,
        ]);

        $success = !empty($rpcResult['success']);
        if (!$success) {
            http_response_code(400);
        }

        echo json_encode([
            'ok' => $success,
            'message' => $rpcResult['message'] ?? ($success ? 'Contraseña actualizada.' : 'No fue posible actualizar la contraseña.'),
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    http_response_code(400);
    echo json_encode(['ok' => false, 'message' => 'Acción no reconocida.'], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    error_log('[PasswordRecovery Error] ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'message' => 'Ocurrió un error interno al procesar la recuperación de contraseña.',
    ], JSON_UNESCAPED_UNICODE);
}
