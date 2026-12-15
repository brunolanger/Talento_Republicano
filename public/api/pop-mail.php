<?php
declare(strict_types=1);

/**
 * Endpoint seguro del lado servidor para Cliente de Correo POP3 / SMTP.
 * Acceso EXCLUSIVO para el Administrador RUT 13961491-7.
 *
 * Medidas de seguridad:
 * - Credenciales POP3/SMTP y secreto HMAC cargados únicamente desde smtp.config.php (bloqueado por .htaccess) o ENV.
 * - Verificación real del lado servidor contra Supabase perfiles_usuarios (RUT 13961491-7 + rol Administrador).
 * - Sesión firmada con HMAC-SHA256 en cookie HttpOnly + SameSite=Strict.
 * - Cifrado TLS estricto (POP3S 995 / STLS 110 y SMTP STARTTLS 587 / SMTPS 465).
 * - Identificación de mensajes por UIDL único para evitar borrados accidentales por desplazamiento de índices.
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

const AUTHORIZED_POP_MAIL_RUT_CLEAN = '139614917';
const AUTHORIZED_POP_MAIL_RUT_DISPLAY = '13961491-7';
const POP_MAIL_SESSION_COOKIE = 'tr_pop_mail_session';
const POP_MAIL_SESSION_TTL_SECONDS = 28800; // 8 horas

/**
 * Carga configuración sensible desde smtp.config.php o variables de entorno.
 */
function loadMailConfig(): array {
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

    $smtpHost = $get('SMTP_HOST', 'mail.republicanosaraucania.cl');

    return [
        'pop_host' => $get('POP3_HOST', $smtpHost),
        'pop_port' => (int)$get('POP3_PORT', '995'),
        'smtp_host' => $smtpHost,
        'smtp_port' => (int)$get('SMTP_PORT', '587'),
        'mail_user' => $get('SMTP_USER', ''),
        'mail_password' => $get('SMTP_PASSWORD', ''),
        'supabase_url' => rtrim($get('SUPABASE_URL', ''), '/'),
        'supabase_anon_key' => $get('SUPABASE_ANON_KEY', ''),
        'server_secret' => $get('PASSWORD_RECOVERY_SERVER_SECRET', ''),
    ];
}

function isHttpsRequest(): bool {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443)
        || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string)$_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https');
}

function normalizeRutClean(string $rawRut): string {
    return strtolower(preg_replace('/[^0-9kK]/', '', trim($rawRut)) ?? '');
}

function base64UrlEncode(string $data): string {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode(string $data): string {
    $remainder = strlen($data) % 4;
    if ($remainder > 0) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    $decoded = base64_decode(strtr($data, '-_', '+/'), true);
    return $decoded === false ? '' : $decoded;
}

function createSignedSessionToken(string $secret): string {
    $now = time();
    $payload = json_encode([
        'rut' => AUTHORIZED_POP_MAIL_RUT_CLEAN,
        'iat' => $now,
        'exp' => $now + POP_MAIL_SESSION_TTL_SECONDS,
        'v' => 1,
    ], JSON_UNESCAPED_UNICODE);
    $payloadB64 = base64UrlEncode($payload ?: '{}');
    $sig = base64UrlEncode(hash_hmac('sha256', $payloadB64, $secret, true));
    return $payloadB64 . '.' . $sig;
}

function verifySignedSessionToken(string $token, string $secret): bool {
    if ($token === '' || $secret === '') {
        return false;
    }
    $parts = explode('.', $token);
    if (count($parts) !== 2) {
        return false;
    }
    [$payloadB64, $sigB64] = $parts;
    $expectedSig = base64UrlEncode(hash_hmac('sha256', $payloadB64, $secret, true));
    if (!hash_equals($expectedSig, $sigB64)) {
        return false;
    }
    $decoded = json_decode(base64UrlDecode($payloadB64), true);
    if (!is_array($decoded)) {
        return false;
    }
    if (($decoded['rut'] ?? '') !== AUTHORIZED_POP_MAIL_RUT_CLEAN) {
        return false;
    }
    $exp = isset($decoded['exp']) ? (int)$decoded['exp'] : 0;
    return $exp > time();
}

function setSessionCookie(string $value, int $expires): void {
    setcookie(POP_MAIL_SESSION_COOKIE, $value, [
        'expires' => $expires,
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
}

function hasValidAdminMailSession(array $config): bool {
    $cookieVal = isset($_COOKIE[POP_MAIL_SESSION_COOKIE]) ? (string)$_COOKIE[POP_MAIL_SESSION_COOKIE] : '';
    return verifySignedSessionToken($cookieVal, $config['server_secret']);
}

/**
 * Verifica credenciales del Administrador 13961491-7 contra Supabase perfiles_usuarios.
 */
function verifyAuthorizedAdminCredentials(array $config, string $rawRut, string $password): bool {
    if (normalizeRutClean($rawRut) !== AUTHORIZED_POP_MAIL_RUT_CLEAN) {
        return false;
    }
    if (trim($password) === '') {
        return false;
    }
    if ($config['supabase_url'] === '' || $config['supabase_anon_key'] === '') {
        throw new RuntimeException('Configuración de base de datos incompleta en el servidor.');
    }

    $url = $config['supabase_url']
        . '/rest/v1/perfiles_usuarios?rut=ilike.'
        . rawurlencode(AUTHORIZED_POP_MAIL_RUT_DISPLAY)
        . '&select=id,rut,rol,password&limit=1';

    $ch = curl_init($url);
    if ($ch === false) {
        throw new RuntimeException('No se pudo inicializar el cliente HTTP interno.');
    }

    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => [
            'Accept: application/json',
            'apikey: ' . $config['supabase_anon_key'],
            'Authorization: Bearer ' . $config['supabase_anon_key'],
        ],
    ]);

    $body = curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($body === false) {
        throw new RuntimeException('Error verificando identidad del administrador: ' . $curlErr);
    }
    if ($httpCode < 200 || $httpCode >= 300) {
        throw new RuntimeException('Error HTTP al validar identidad (' . $httpCode . ').');
    }

    $rows = json_decode($body, true);
    if (!is_array($rows) || count($rows) === 0 || !is_array($rows[0])) {
        return false;
    }

    $profile = $rows[0];
    $role = strtolower(trim((string)($profile['rol'] ?? '')));
    if ($role !== 'administrador') {
        return false;
    }

    $storedPass = trim((string)($profile['password'] ?? ''));
    if ($storedPass === '') {
        return false;
    }

    $trimmedInput = trim($password);
    return hash_equals($storedPass, $password)
        || hash_equals($storedPass, $trimmedInput)
        || hash_equals(strtoupper($storedPass), strtoupper($trimmedInput));
}

function getMailboxInfo(array $config): array {
    return [
        'mailboxEmail' => $config['mail_user'],
        'popHost' => $config['pop_host'],
        'popPort' => $config['pop_port'],
        'smtpHost' => $config['smtp_host'],
        'smtpPort' => $config['smtp_port'],
        'authorizedRut' => AUTHORIZED_POP_MAIL_RUT_DISPLAY,
    ];
}

/* ============================================================================
 * CLIENTE NATIVO POP3 (TLS/SSL) + PARSER MIME
 * ========================================================================== */

function pop3ReadLine($socket): string {
    $line = fgets($socket, 8192);
    if ($line === false) {
        throw new RuntimeException('Conexión POP3 cerrada inesperadamente por el servidor.');
    }
    return rtrim($line, "\r\n");
}

function pop3Command($socket, string $command): string {
    fwrite($socket, $command . "\r\n");
    $line = pop3ReadLine($socket);
    if (strpos($line, '+OK') !== 0) {
        throw new RuntimeException('POP3_ERR: ' . $line);
    }
    return $line;
}

function pop3ReadMultiline($socket): string {
    $lines = [];
    while (($line = fgets($socket, 16384)) !== false) {
        $clean = rtrim($line, "\r\n");
        if ($clean === '.') {
            break;
        }
        // RFC 1939 byte-stuffing: líneas que comienzan con ".." representan "."
        if (strpos($clean, '..') === 0) {
            $clean = substr($clean, 1);
        }
        $lines[] = $clean;
    }
    return implode("\r\n", $lines);
}

function pop3ConnectAndLogin(array $config) {
    $host = $config['pop_host'];
    $port = $config['pop_port'];
    $user = $config['mail_user'];
    $pass = $config['mail_password'];

    if ($host === '' || $user === '' || $pass === '') {
        throw new RuntimeException('Credenciales POP3 no configuradas en el servidor.');
    }

    $transport = ($port === 995 ? 'ssl://' : 'tcp://') . $host . ':' . $port;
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
        throw new RuntimeException("No se pudo conectar al servidor POP3 ({$errno}): {$errstr}");
    }

    stream_set_timeout($socket, 20);

    try {
        $greeting = pop3ReadLine($socket);
        if (strpos($greeting, '+OK') !== 0) {
            throw new RuntimeException('Saludo POP3 inválido: ' . $greeting);
        }

        if ($port !== 995) {
            pop3Command($socket, 'STLS');
            $cryptoOk = stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
            if ($cryptoOk !== true) {
                throw new RuntimeException('No se pudo negociar cifrado TLS en POP3.');
            }
        }

        pop3Command($socket, 'USER ' . $user);
        pop3Command($socket, 'PASS ' . $pass);
        return $socket;
    } catch (Throwable $e) {
        @fclose($socket);
        throw $e;
    }
}

function pop3Close($socket): void {
    try {
        @fwrite($socket, "QUIT\r\n");
        @fgets($socket, 1024);
    } finally {
        @fclose($socket);
    }
}

function pop3FetchUidlMap($socket): array {
    pop3Command($socket, 'UIDL');
    $raw = pop3ReadMultiline($socket);
    $map = [];
    foreach (explode("\r\n", $raw) as $line) {
        $line = trim($line);
        if ($line === '') {
            continue;
        }
        $parts = preg_split('/\s+/', $line, 2);
        if (is_array($parts) && count($parts) === 2 && ctype_digit($parts[0])) {
            $map[(int)$parts[0]] = trim($parts[1]);
        }
    }
    return $map;
}

function pop3FetchSizeMap($socket): array {
    pop3Command($socket, 'LIST');
    $raw = pop3ReadMultiline($socket);
    $map = [];
    foreach (explode("\r\n", $raw) as $line) {
        $line = trim($line);
        if ($line === '') {
            continue;
        }
        $parts = preg_split('/\s+/', $line, 2);
        if (is_array($parts) && count($parts) === 2 && ctype_digit($parts[0])) {
            $map[(int)$parts[0]] = (int)$parts[1];
        }
    }
    return $map;
}

function convertToUtf8(string $text, string $charset): string {
    $cleanCharset = strtoupper(trim(trim($charset), "\"'"));
    if ($cleanCharset === '' || $cleanCharset === 'UTF-8' || $cleanCharset === 'UTF8' || $cleanCharset === 'US-ASCII' || $cleanCharset === 'ASCII') {
        return $text;
    }
    if (function_exists('mb_convert_encoding')) {
        $converted = @mb_convert_encoding($text, 'UTF-8', $cleanCharset);
        if (is_string($converted) && $converted !== '') {
            return $converted;
        }
    }
    if (function_exists('iconv')) {
        $converted = @iconv($cleanCharset, 'UTF-8//IGNORE', $text);
        if (is_string($converted)) {
            return $converted;
        }
    }
    return $text;
}

function decodeMimeHeaderValue(string $value): string {
    $value = trim($value);
    if ($value === '') {
        return '';
    }
    if (function_exists('iconv_mime_decode')) {
        $decoded = @iconv_mime_decode($value, ICONV_MIME_DECODE_CONTINUE_ON_ERROR, 'UTF-8');
        if (is_string($decoded) && $decoded !== '') {
            return $decoded;
        }
    }
    return preg_replace_callback(
        '/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/',
        static function (array $m): string {
            $charset = $m[1];
            $enc = strtoupper($m[2]);
            $payload = $m[3];
            $raw = $enc === 'B'
                ? (base64_decode($payload, true) ?: $payload)
                : quoted_printable_decode(str_replace('_', ' ', $payload));
            return convertToUtf8($raw, $charset);
        },
        $value
    ) ?? $value;
}

function parseRawHeaders(string $rawHeaderBlock): array {
    $unfolded = preg_replace("/\r?\n[ \t]+/", ' ', $rawHeaderBlock) ?? $rawHeaderBlock;
    $headers = [];
    foreach (preg_split("/\r?\n/", $unfolded) ?: [] as $line) {
        $colonPos = strpos($line, ':');
        if ($colonPos === false) {
            continue;
        }
        $name = strtolower(trim(substr($line, 0, $colonPos)));
        $val = trim(substr($line, $colonPos + 1));
        if ($name === '') {
            continue;
        }
        if (isset($headers[$name])) {
            $headers[$name] .= ', ' . $val;
        } else {
            $headers[$name] = $val;
        }
    }
    return $headers;
}

function extractHeaderParam(string $headerValue, string $paramName): string {
    if (preg_match('/' . preg_quote($paramName, '/') . '\s*=\s*"([^"]+)"/i', $headerValue, $m)) {
        return trim($m[1]);
    }
    if (preg_match('/' . preg_quote($paramName, '/') . '\s*=\s*([^;\s]+)/i', $headerValue, $m)) {
        return trim($m[1], "\"' ");
    }
    return '';
}

function decodeTransferBody(string $body, string $encoding): string {
    $enc = strtolower(trim($encoding));
    if ($enc === 'base64') {
        $decoded = base64_decode(preg_replace('/\s+/', '', $body) ?? '', true);
        return $decoded === false ? $body : $decoded;
    }
    if ($enc === 'quoted-printable') {
        return quoted_printable_decode($body);
    }
    return $body;
}

function splitHeaderAndBody(string $raw): array {
    $pos = strpos($raw, "\r\n\r\n");
    if ($pos !== false) {
        return [substr($raw, 0, $pos), substr($raw, $pos + 4)];
    }
    $pos = strpos($raw, "\n\n");
    if ($pos !== false) {
        return [substr($raw, 0, $pos), substr($raw, $pos + 2)];
    }
    return [$raw, ''];
}

function extractMimeParts(string $rawPart, array &$result, int $depth = 0): void {
    if ($depth > 8) {
        return;
    }
    [$rawHeaders, $body] = splitHeaderAndBody($rawPart);
    $headers = parseRawHeaders($rawHeaders);

    $contentTypeHeader = $headers['content-type'] ?? 'text/plain; charset=UTF-8';
    $mimeType = strtolower(trim(explode(';', $contentTypeHeader)[0]));
    $disposition = strtolower($headers['content-disposition'] ?? '');
    $encoding = $headers['content-transfer-encoding'] ?? '7bit';

    if (strpos($mimeType, 'multipart/') === 0) {
        $boundary = extractHeaderParam($contentTypeHeader, 'boundary');
        if ($boundary === '') {
            return;
        }
        $delimiter = '--' . $boundary;
        $segments = explode($delimiter, $body);
        // Saltar preámbulo (índice 0)
        for ($i = 1; $i < count($segments); $i++) {
            $segment = $segments[$i];
            if (strpos(ltrim($segment), '--') === 0) {
                break;
            }
            $segment = preg_replace('/^\r?\n/', '', $segment) ?? $segment;
            $segment = preg_replace('/\r?\n$/', '', $segment) ?? $segment;
            if (trim($segment) !== '') {
                extractMimeParts($segment, $result, $depth + 1);
            }
        }
        return;
    }

    $filename = decodeMimeHeaderValue(
        extractHeaderParam($headers['content-disposition'] ?? '', 'filename')
        ?: extractHeaderParam($contentTypeHeader, 'name')
    );

    $isAttachment = strpos($disposition, 'attachment') === 0
        || ($filename !== '' && $mimeType !== 'text/plain' && $mimeType !== 'text/html');

    $decodedBytes = decodeTransferBody($body, $encoding);

    if ($isAttachment) {
        $result['attachments'][] = [
            'index' => count($result['attachments']),
            'filename' => $filename !== '' ? $filename : ('adjunto_' . (count($result['attachments']) + 1)),
            'contentType' => $mimeType ?: 'application/octet-stream',
            'sizeBytes' => strlen($decodedBytes),
            'content' => $decodedBytes,
        ];
        return;
    }

    $charset = extractHeaderParam($contentTypeHeader, 'charset') ?: 'UTF-8';
    $utf8Text = convertToUtf8($decodedBytes, $charset);

    if ($mimeType === 'text/html') {
        $result['htmlParts'][] = $utf8Text;
    } elseif ($mimeType === 'text/plain' || $mimeType === '') {
        $result['textParts'][] = $utf8Text;
    } else {
        $result['attachments'][] = [
            'index' => count($result['attachments']),
            'filename' => $filename !== '' ? $filename : ('archivo_' . (count($result['attachments']) + 1)),
            'contentType' => $mimeType,
            'sizeBytes' => strlen($decodedBytes),
            'content' => $decodedBytes,
        ];
    }
}

function parseIsoDate(?string $rawDate): ?string {
    if (!$rawDate) {
        return null;
    }
    $clean = trim(preg_replace('/\s*\([^)]*\)\s*$/', '', $rawDate) ?? $rawDate);
    $ts = @strtotime($clean);
    if ($ts === false) {
        return null;
    }
    return gmdate('c', $ts);
}

function buildMessageSummary(int $msgNum, string $uidl, int $sizeBytes, string $rawHeaderBlock): array {
    $headers = parseRawHeaders($rawHeaderBlock);
    $from = decodeMimeHeaderValue($headers['from'] ?? '(Sin remitente)');
    $to = decodeMimeHeaderValue($headers['to'] ?? '');
    $cc = decodeMimeHeaderValue($headers['cc'] ?? '');
    $subject = decodeMimeHeaderValue($headers['subject'] ?? '(Sin asunto)');
    $rawDate = trim($headers['date'] ?? '');
    $contentType = strtolower($headers['content-type'] ?? '');

    return [
        'msgNum' => $msgNum,
        'uidl' => $uidl,
        'sizeBytes' => $sizeBytes,
        'from' => $from !== '' ? $from : '(Sin remitente)',
        'to' => $to,
        'cc' => $cc,
        'subject' => $subject !== '' ? $subject : '(Sin asunto)',
        'dateRaw' => $rawDate,
        'dateIso' => parseIsoDate($rawDate),
        'messageId' => trim($headers['message-id'] ?? ''),
        'hasAttachments' => strpos($contentType, 'multipart/mixed') !== false,
    ];
}

function parseFullMessage(int $msgNum, string $uidl, int $sizeBytes, string $rawMessage, bool $includeAttachmentBinary = false): array {
    [$rawHeaders] = splitHeaderAndBody($rawMessage);
    $headers = parseRawHeaders($rawHeaders);
    $summary = buildMessageSummary($msgNum, $uidl, $sizeBytes, $rawHeaders);

    $parsed = [
        'textParts' => [],
        'htmlParts' => [],
        'attachments' => [],
    ];
    extractMimeParts($rawMessage, $parsed);

    $attachments = [];
    foreach ($parsed['attachments'] as $att) {
        $entry = [
            'index' => $att['index'],
            'filename' => $att['filename'],
            'contentType' => $att['contentType'],
            'sizeBytes' => $att['sizeBytes'],
        ];
        if ($includeAttachmentBinary) {
            $entry['content'] = $att['content'];
        }
        $attachments[] = $entry;
    }

    return array_merge($summary, [
        'replyTo' => decodeMimeHeaderValue($headers['reply-to'] ?? ''),
        'textBody' => trim(implode("\n\n", $parsed['textParts'])),
        'htmlBody' => trim(implode("\n", $parsed['htmlParts'])),
        'hasAttachments' => count($attachments) > 0,
        'attachments' => $attachments,
    ]);
}

/* ============================================================================
 * CLIENTE NATIVO SMTP (STARTTLS 587 / SMTPS 465)
 * ========================================================================== */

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

function smtpCommand($socket, string $command, array $expectedCodes): array {
    fwrite($socket, $command . "\r\n");
    $resp = smtpReadResponse($socket);
    if (!in_array($resp['code'], $expectedCodes, true)) {
        throw new RuntimeException('SMTP_ERR_' . $resp['code'] . ': ' . $resp['message']);
    }
    return $resp;
}

function encodeMimeHeaderIfNeeded(string $value): string {
    $clean = str_replace(["\r", "\n"], ' ', trim($value));
    if ($clean === '') {
        return '';
    }
    if (preg_match('/[^\x20-\x7E]/', $clean)) {
        return '=?UTF-8?B?' . base64_encode($clean) . '?=';
    }
    return $clean;
}

function sanitizeRecipientList($raw): array {
    $items = [];
    if (is_array($raw)) {
        foreach ($raw as $entry) {
            if (is_string($entry)) {
                $items[] = $entry;
            }
        }
    } elseif (is_string($raw)) {
        $items = preg_split('/[,;]+/', $raw) ?: [];
    }

    $valid = [];
    $seen = [];
    foreach ($items as $item) {
        $clean = trim(str_replace(["\r", "\n"], '', $item));
        if ($clean === '') {
            continue;
        }
        if (preg_match('/<([^<>]+)>/', $clean, $m)) {
            $clean = trim($m[1]);
        }
        if (!filter_var($clean, FILTER_VALIDATE_EMAIL)) {
            throw new InvalidArgumentException('Dirección de correo inválida: ' . $clean);
        }
        $lower = strtolower($clean);
        if (!isset($seen[$lower])) {
            $seen[$lower] = true;
            $valid[] = $clean;
        }
    }
    return $valid;
}

function sendSmtpEmail(
    array $config,
    array $toList,
    array $ccList,
    array $bccList,
    string $subject,
    string $bodyText,
    string $inReplyTo = ''
): array {
    $host = $config['smtp_host'];
    $port = $config['smtp_port'];
    $user = $config['mail_user'];
    $pass = $config['mail_password'];

    if ($host === '' || $user === '' || $pass === '') {
        throw new RuntimeException('Credenciales SMTP no configuradas en el servidor.');
    }

    $allRecipients = array_values(array_unique(array_merge($toList, $ccList, $bccList)));
    if (count($allRecipients) === 0) {
        throw new InvalidArgumentException('Debe indicar al menos un destinatario válido.');
    }
    if (count($allRecipients) > 50) {
        throw new InvalidArgumentException('Se permite un máximo de 50 destinatarios por envío.');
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

    stream_set_timeout($socket, 20);

    try {
        $greeting = smtpReadResponse($socket);
        if ($greeting['code'] !== 220) {
            throw new RuntimeException('SMTP greeting inválido: ' . $greeting['message']);
        }

        $ehloHost = preg_replace('/[^a-zA-Z0-9.\-]/', '', $_SERVER['SERVER_NAME'] ?? 'republicanosaraucania.cl') ?: 'republicanosaraucania.cl';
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
        foreach ($allRecipients as $rcpt) {
            smtpCommand($socket, 'RCPT TO:<' . $rcpt . '>', [250, 251]);
        }
        smtpCommand($socket, 'DATA', [354]);

        $senderDomain = 'republicanosaraucania.cl';
        $atPos = strrpos($user, '@');
        if ($atPos !== false) {
            $parsedDomain = preg_replace('/[^a-zA-Z0-9.\-]/', '', substr($user, $atPos + 1)) ?: '';
            if ($parsedDomain !== '') {
                $senderDomain = strtolower($parsedDomain);
            }
        }

        $boundary = 'tr_mail_' . bin2hex(random_bytes(12));
        $messageId = '<' . bin2hex(random_bytes(16)) . '@' . $senderDomain . '>';
        $normalizedPlain = str_replace(["\r\n", "\r"], "\n", $bodyText);
        $plainCrlf = str_replace("\n", "\r\n", $normalizedPlain);

        $safeHtmlParagraphs = nl2br(htmlspecialchars($normalizedPlain, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));
        $htmlBody = '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"></head>'
            . '<body style="margin:0;padding:16px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#1e293b;">'
            . '<div style="max-width:640px;">' . $safeHtmlParagraphs . '</div>'
            . '</body></html>';

        $encodedPlain = preg_replace('/^\./m', '..', quoted_printable_encode($plainCrlf)) ?? quoted_printable_encode($plainCrlf);
        $encodedHtml = preg_replace('/^\./m', '..', quoted_printable_encode($htmlBody)) ?? quoted_printable_encode($htmlBody);

        $headerLines = [
            'Date: ' . gmdate('D, d M Y H:i:s') . ' +0000',
            'From: Talento Republicano <' . $user . '>',
            'Reply-To: Talento Republicano <' . $user . '>',
            'To: ' . implode(', ', $toList),
        ];
        if (count($ccList) > 0) {
            $headerLines[] = 'Cc: ' . implode(', ', $ccList);
        }
        $headerLines[] = 'Subject: ' . encodeMimeHeaderIfNeeded($subject);
        $headerLines[] = 'Message-ID: ' . $messageId;
        $cleanReplyToId = trim(str_replace(["\r", "\n"], '', $inReplyTo));
        if ($cleanReplyToId !== '' && preg_match('/^<[^<>\s]+>$/', $cleanReplyToId)) {
            $headerLines[] = 'In-Reply-To: ' . $cleanReplyToId;
            $headerLines[] = 'References: ' . $cleanReplyToId;
        }
        $headerLines[] = 'MIME-Version: 1.0';
        $headerLines[] = 'Content-Language: es-CL';
        $headerLines[] = 'Content-Type: multipart/alternative; boundary="' . $boundary . '"';

        $rawMessage = implode("\r\n", array_merge($headerLines, [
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
        ]));

        fwrite($socket, $rawMessage . "\r\n");
        $dataResp = smtpReadResponse($socket);
        if ($dataResp['code'] !== 250) {
            throw new RuntimeException('SMTP_DATA_ERR_' . $dataResp['code'] . ': ' . $dataResp['message']);
        }

        @smtpCommand($socket, 'QUIT', [221]);

        return [
            'messageId' => $messageId,
            'sentAt' => gmdate('c'),
            'recipientsCount' => count($allRecipients),
        ];
    } finally {
        fclose($socket);
    }
}

/* ============================================================================
 * ENRUTADOR PRINCIPAL
 * ========================================================================== */

try {
    $rawInput = file_get_contents('php://input');
    $body = json_decode($rawInput ?: '{}', true);
    if (!is_array($body)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'message' => 'Solicitud JSON inválida.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $action = strtolower(trim((string)($body['action'] ?? '')));
    $config = loadMailConfig();

    if ($config['server_secret'] === '') {
        http_response_code(503);
        echo json_encode([
            'ok' => false,
            'message' => 'El servicio de correo no está inicializado correctamente en el servidor.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'logout') {
        setSessionCookie('', time() - 3600);
        echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'session') {
        $authenticated = hasValidAdminMailSession($config);
        echo json_encode([
            'ok' => true,
            'authenticated' => $authenticated,
            'mailbox' => $authenticated ? getMailboxInfo($config) : null,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'auth') {
        $rawRut = (string)($body['rut'] ?? '');
        $password = (string)($body['password'] ?? '');

        if (normalizeRutClean($rawRut) !== AUTHORIZED_POP_MAIL_RUT_CLEAN) {
            usleep(350000);
            http_response_code(403);
            echo json_encode([
                'ok' => false,
                'message' => 'Acceso denegado. El cliente de correo es exclusivo para el usuario ' . AUTHORIZED_POP_MAIL_RUT_DISPLAY . '.',
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $isValid = verifyAuthorizedAdminCredentials($config, $rawRut, $password);
        if (!$isValid) {
            usleep(350000);
            http_response_code(401);
            echo json_encode([
                'ok' => false,
                'message' => 'Contraseña incorrecta para el usuario ' . AUTHORIZED_POP_MAIL_RUT_DISPLAY . '.',
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $token = createSignedSessionToken($config['server_secret']);
        setSessionCookie($token, time() + POP_MAIL_SESSION_TTL_SECONDS);

        echo json_encode([
            'ok' => true,
            'authenticated' => true,
            'mailbox' => getMailboxInfo($config),
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Todas las operaciones sobre el buzón POP3/SMTP requieren sesión firmada válida para 13961491-7
    if (!hasValidAdminMailSession($config)) {
        http_response_code(401);
        echo json_encode([
            'ok' => false,
            'code' => 'AUTH_REQUIRED',
            'message' => 'Se requiere verificar tu contraseña de plataforma (' . AUTHORIZED_POP_MAIL_RUT_DISPLAY . ') para acceder al buzón.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'list') {
        $page = max(1, (int)($body['page'] ?? 1));
        $pageSize = max(1, min(100, (int)($body['pageSize'] ?? 50)));

        $socket = pop3ConnectAndLogin($config);
        try {
            $statLine = pop3Command($socket, 'STAT');
            $statParts = preg_split('/\s+/', trim($statLine)) ?: [];
            $totalMessages = isset($statParts[1]) ? (int)$statParts[1] : 0;
            $totalBytes = isset($statParts[2]) ? (int)$statParts[2] : 0;

            $uidlMap = $totalMessages > 0 ? pop3FetchUidlMap($socket) : [];
            $sizeMap = $totalMessages > 0 ? pop3FetchSizeMap($socket) : [];

            $msgNums = array_keys($uidlMap);
            rsort($msgNums, SORT_NUMERIC); // Más recientes primero

            $offset = ($page - 1) * $pageSize;
            $pageNums = array_slice($msgNums, $offset, $pageSize);

            $messages = [];
            foreach ($pageNums as $msgNum) {
                pop3Command($socket, 'TOP ' . $msgNum . ' 0');
                $rawHeaders = pop3ReadMultiline($socket);
                $messages[] = buildMessageSummary(
                    $msgNum,
                    $uidlMap[$msgNum],
                    $sizeMap[$msgNum] ?? 0,
                    $rawHeaders
                );
            }

            echo json_encode([
                'ok' => true,
                'mailbox' => getMailboxInfo($config),
                'totalMessages' => $totalMessages,
                'totalBytes' => $totalBytes,
                'page' => $page,
                'pageSize' => $pageSize,
                'messages' => $messages,
            ], JSON_UNESCAPED_UNICODE);
            exit;
        } finally {
            pop3Close($socket);
        }
    }

    if ($action === 'read') {
        $uidl = trim((string)($body['uidl'] ?? ''));
        if ($uidl === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Debe especificar el identificador del mensaje.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $socket = pop3ConnectAndLogin($config);
        try {
            $uidlMap = pop3FetchUidlMap($socket);
            $sizeMap = pop3FetchSizeMap($socket);
            $targetNum = null;
            foreach ($uidlMap as $num => $u) {
                if ($u === $uidl) {
                    $targetNum = $num;
                    break;
                }
            }

            if ($targetNum === null) {
                http_response_code(404);
                echo json_encode(['ok' => false, 'message' => 'El correo solicitado ya no existe en el servidor POP3.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            pop3Command($socket, 'RETR ' . $targetNum);
            $rawMessage = pop3ReadMultiline($socket);
            $detail = parseFullMessage($targetNum, $uidl, $sizeMap[$targetNum] ?? strlen($rawMessage), $rawMessage, false);

            echo json_encode([
                'ok' => true,
                'message' => $detail,
            ], JSON_UNESCAPED_UNICODE);
            exit;
        } finally {
            pop3Close($socket);
        }
    }

    if ($action === 'attachment') {
        $uidl = trim((string)($body['uidl'] ?? ''));
        $attIndex = isset($body['attachmentIndex']) ? (int)$body['attachmentIndex'] : -1;
        if ($uidl === '' || $attIndex < 0) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Parámetros de adjunto inválidos.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $socket = pop3ConnectAndLogin($config);
        try {
            $uidlMap = pop3FetchUidlMap($socket);
            $targetNum = null;
            foreach ($uidlMap as $num => $u) {
                if ($u === $uidl) {
                    $targetNum = $num;
                    break;
                }
            }

            if ($targetNum === null) {
                http_response_code(404);
                echo json_encode(['ok' => false, 'message' => 'El correo ya no existe en el servidor POP3.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            pop3Command($socket, 'RETR ' . $targetNum);
            $rawMessage = pop3ReadMultiline($socket);
            $detail = parseFullMessage($targetNum, $uidl, strlen($rawMessage), $rawMessage, true);

            $found = null;
            foreach ($detail['attachments'] as $att) {
                if ((int)$att['index'] === $attIndex) {
                    $found = $att;
                    break;
                }
            }

            if ($found === null) {
                http_response_code(404);
                echo json_encode(['ok' => false, 'message' => 'Adjunto no encontrado.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            if ((int)$found['sizeBytes'] > 10 * 1024 * 1024) {
                http_response_code(413);
                echo json_encode(['ok' => false, 'message' => 'El adjunto supera el límite de descarga segura (10 MB).'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            echo json_encode([
                'ok' => true,
                'filename' => $found['filename'],
                'contentType' => $found['contentType'],
                'sizeBytes' => $found['sizeBytes'],
                'base64Content' => base64_encode((string)$found['content']),
            ], JSON_UNESCAPED_UNICODE);
            exit;
        } finally {
            pop3Close($socket);
        }
    }

    if ($action === 'delete') {
        $rawUidls = $body['uidls'] ?? (isset($body['uidl']) ? [$body['uidl']] : []);
        if (!is_array($rawUidls)) {
            $rawUidls = [];
        }
        $uidls = [];
        foreach ($rawUidls as $u) {
            if (is_string($u) && trim($u) !== '') {
                $uidls[] = trim($u);
            }
        }
        $uidls = array_values(array_unique($uidls));

        if (count($uidls) === 0 || count($uidls) > 100) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Seleccione entre 1 y 100 correos para eliminar.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $socket = pop3ConnectAndLogin($config);
        try {
            $uidlMap = pop3FetchUidlMap($socket);
            $uidlToNum = [];
            foreach ($uidlMap as $num => $u) {
                $uidlToNum[$u] = $num;
            }

            $deletedUidls = [];
            $notFoundUidls = [];
            foreach ($uidls as $u) {
                if (!isset($uidlToNum[$u])) {
                    $notFoundUidls[] = $u;
                    continue;
                }
                pop3Command($socket, 'DELE ' . $uidlToNum[$u]);
                $deletedUidls[] = $u;
            }
        } finally {
            // QUIT confirma los DELE en el servidor POP3
            pop3Close($socket);
        }

        echo json_encode([
            'ok' => true,
            'deletedCount' => count($deletedUidls),
            'deletedUidls' => $deletedUidls,
            'notFoundUidls' => $notFoundUidls,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'send') {
        $toList = sanitizeRecipientList($body['to'] ?? '');
        $ccList = sanitizeRecipientList($body['cc'] ?? '');
        $bccList = sanitizeRecipientList($body['bcc'] ?? '');
        $subject = trim((string)($body['subject'] ?? ''));
        $bodyText = (string)($body['bodyText'] ?? '');
        $inReplyTo = trim((string)($body['inReplyTo'] ?? ''));

        if (count($toList) === 0) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Debe ingresar al menos un destinatario en el campo "Para".'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        if ($subject === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Debe ingresar un asunto para el correo.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        if (trim($bodyText) === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'El mensaje no puede estar vacío.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        if (strlen($bodyText) > 200000) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'El cuerpo del correo supera el tamaño máximo permitido (200 KB).'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $result = sendSmtpEmail($config, $toList, $ccList, $bccList, $subject, $bodyText, $inReplyTo);
        echo json_encode([
            'ok' => true,
            'message' => 'Correo enviado correctamente.',
            'result' => $result,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    http_response_code(400);
    echo json_encode(['ok' => false, 'message' => 'Acción no reconocida.'], JSON_UNESCAPED_UNICODE);
} catch (InvalidArgumentException $e) {
    http_response_code(400);
    echo json_encode([
        'ok' => false,
        'message' => $e->getMessage(),
    ], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    error_log('[PopMail Error] ' . $e->getMessage());
    http_response_code(502);
    echo json_encode([
        'ok' => false,
        'message' => 'Error al comunicarse con el servidor de correo: ' . $e->getMessage(),
    ], JSON_UNESCAPED_UNICODE);
}
