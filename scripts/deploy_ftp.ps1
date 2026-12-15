Set-Location 'D:\Proyectos Antigravity\Republicanos\Talento_Republicano'
$envLines = Get-Content '.env'
$envMap = @{}
foreach ($line in $envLines) {
  if ($line -match '^([^#=]+)=(.*)$') {
    $envMap[$matches[1].Trim()] = $matches[2].Trim()
  }
}
$ftpHost = $envMap['FTP_HOST']
$ftpUser = $envMap['FTP_USER']
$ftpPass = $envMap['FTP_PASSWORD']

if (-not $ftpHost -or -not $ftpUser -or -not $ftpPass) {
  Write-Error 'Credenciales FTP incompletas en .env'
  exit 1
}

$allDistFiles = Get-ChildItem -Force -Recurse 'dist' -File
$distBase = (Resolve-Path 'dist').Path
# Orden atómico: subir assets y archivos auxiliares primero, y index.html al final
$files = @(
  $allDistFiles | Where-Object { $_.Name -ne 'index.html' }
  $allDistFiles | Where-Object { $_.Name -eq 'index.html' }
)

# Generar archivo temporal smtp.config.php (protegido por api/.htaccess, fuera de Git)
$tempSmtpConfig = Join-Path $env:TEMP ("smtp_config_" + [guid]::NewGuid().ToString('N') + ".php")
$escapePhp = {
  param([string]$v)
  if ($null -eq $v) { return '' }
  return $v.Replace('\', '\\').Replace("'", "\'")
}

$supabaseUrl = if ($envMap['SUPABASE_URL']) { $envMap['SUPABASE_URL'] } else { $envMap['VITE_SUPABASE_URL'] }
$supabaseAnonKey = if ($envMap['SUPABASE_ANON_KEY']) { $envMap['SUPABASE_ANON_KEY'] } else { $envMap['VITE_SUPABASE_ANON_KEY'] }

$popHost = if ($envMap['POP3_HOST']) { $envMap['POP3_HOST'] } else { $envMap['SMTP_HOST'] }
$popPort = if ($envMap['POP3_PORT']) { $envMap['POP3_PORT'] } else { '995' }

$smtpConfigLines = @(
  '<?php',
  'return [',
  "  'SMTP_HOST' => '" + (& $escapePhp $envMap['SMTP_HOST']) + "',",
  "  'SMTP_PORT' => '" + (& $escapePhp $envMap['SMTP_PORT']) + "',",
  "  'POP3_HOST' => '" + (& $escapePhp $popHost) + "',",
  "  'POP3_PORT' => '" + (& $escapePhp $popPort) + "',",
  "  'SMTP_USER' => '" + (& $escapePhp $envMap['SMTP_USER']) + "',",
  "  'SMTP_PASSWORD' => '" + (& $escapePhp $envMap['SMTP_PASSWORD']) + "',",
  "  'SUPABASE_URL' => '" + (& $escapePhp $supabaseUrl) + "',",
  "  'SUPABASE_ANON_KEY' => '" + (& $escapePhp $supabaseAnonKey) + "',",
  "  'PASSWORD_RECOVERY_SERVER_SECRET' => '" + (& $escapePhp $envMap['PASSWORD_RECOVERY_SERVER_SECRET']) + "',",
  '];'
)
[System.IO.File]::WriteAllLines(
  $tempSmtpConfig,
  [string[]]$smtpConfigLines,
  (New-Object System.Text.UTF8Encoding($false))
)

$destinations = @(
  'TalentoRepublicano',
  'public_html/TalentoRepublicano',
  'RepositorioDeTalento',
  'public_html/RepositorioDeTalento'
)

try {
  foreach ($dest in $destinations) {
    Write-Host "=== Subiendo a /$dest ==="
    foreach ($file in $files) {
      $relPath = $file.FullName.Substring($distBase.Length + 1).Replace('\', '/')
      $remoteUrl = "ftp://$ftpHost/$dest/$relPath"
      Write-Host "Uploading $relPath -> $remoteUrl"
      curl.exe -s -S --ftp-create-dirs --user "${ftpUser}:${ftpPass}" -T $file.FullName $remoteUrl
    }

    # Subir configuracion protegida del endpoint de recuperacion de claves
    $smtpRemoteUrl = "ftp://$ftpHost/$dest/api/smtp.config.php"
    Write-Host "Uploading protected api/smtp.config.php -> $smtpRemoteUrl"
    curl.exe -s -S --ftp-create-dirs --user "${ftpUser}:${ftpPass}" -T $tempSmtpConfig $smtpRemoteUrl
  }
  Write-Host 'DEPLOY COMPLETED SUCCESSFULLY'
} finally {
  if (Test-Path $tempSmtpConfig) {
    Remove-Item -Force $tempSmtpConfig
  }
}
