[CmdletBinding()]
param(
    [ValidateSet('Preparados', 'Rastreados', 'Historial', 'Rutas')]
    [string]$Modo = 'Preparados',
    [string]$Raiz,
    [string[]]$Rutas
)

$ErrorActionPreference = 'Stop'
$directorioDelScript = $PSScriptRoot
if (-not $directorioDelScript) { $directorioDelScript = Split-Path -Parent $MyInvocation.MyCommand.Path }
if (-not $Raiz) { $Raiz = (git -C $directorioDelScript rev-parse --show-toplevel) }
$Raiz = [IO.Path]::GetFullPath($Raiz)
$Rutas = @($Rutas | ForEach-Object { $_ -split ',' } | Where-Object { $_ })

$reglas = @(
    @{ Nombre = 'hash-bcrypt-fijo'; Patron = '\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}'; Permitida = 'prueba' },
    @{ Nombre = 'token-jwt'; Patron = '\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}'; Permitida = 'prueba' },
    @{ Nombre = 'clave-privada'; Patron = '-----BEGIN [A-Z ]*PRIVATE KEY-----'; Permitida = 'ninguna' },
    @{ Nombre = 'llave-aws'; Patron = '\b(AKIA|ASIA)[0-9A-Z]{16}\b'; Permitida = 'ninguna' },
    @{ Nombre = 'token-github'; Patron = '\bgh[pousr]_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{50,}'; Permitida = 'ninguna' },
    @{ Nombre = 'token-de-servicio'; Patron = '\b(xox[baprs]-[A-Za-z0-9-]{20,}|sk_live_[A-Za-z0-9]{16,}|dckr_pat_[A-Za-z0-9_-]{20,})'; Permitida = 'ninguna' },
    @{ Nombre = 'uri-mongodb-con-credenciales'; Patron = 'mongodb(\+srv)?://(?<v>[^/\s:@''"<>$\{]+:[^@\s''"<>$\{]+)@'; Permitida = 'prueba'; Marcadores = $true },
    @{ Nombre = 'secreto-jwt-en-configuracion'; Patron = '(?i)(secreto-jwt|jwt[_-]?secret|secretojwt)\s*[:=]\s*["'']?(?<v>[^\s"''$\{<#]{20,})'; Permitida = 'prueba'; Marcadores = $true },
    @{ Nombre = 'asignacion-de-secreto'; Patron = '(?i)^\s*[A-Z0-9_]*(PASSWORD|CONTRASENA|SECRET|SECRETO|TOKEN|API_?KEY)[A-Z0-9_]*\s*[=:]\s*["'']?(?<v>[^\s"''$\{<#]{8,})'; Permitida = 'prueba'; Marcadores = $true; Extensiones = @('.env', '.yml', '.yaml', '.properties') }
)

$marcadoresDePlaceholder = '(?i)(cambiar|example|ejemplo|placeholder|changeme|xxxx|tu[_-]|su[_-]|usuario|valor|dummy|sintetic|<|>)'
$extensionesBinarias = @('.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.pdf', '.zip', '.gz', '.jar', '.class', '.woff', '.woff2', '.ttf', '.mp4', '.webm', '.mov', '.svg', '.lock', '.cif')
$rutasDePrueba = @('*/src/test/*', 'tests/*', '*.spec.*', 'scripts/seguridad/probar-*', 'scripts/rotacion/probar-*', 'scripts/respaldo/probar-*')
$archivosPrivadosPorNombre = '(^|/)\.env($|\.(?!example$))|\.(kdbx|keyx|cif|pem|pfx|p12|key)$|(^|/)id_(rsa|ed25519|ecdsa)$|\.(archive|archive\.gz|dump|bak)$'
$carpetasPrivadas = '(^|/)(credenciales|secretos|privado)(/|$)'

function Test-RutaDePrueba([string]$Ruta) {
    foreach ($patron in $rutasDePrueba) {
        if ($Ruta -like $patron) { return $true }
    }
    return $false
}

function Read-ListaDePermitidos {
    $permitidos = @()
    $archivo = Join-Path $Raiz '.secretos-permitidos'
    if (Test-Path -LiteralPath $archivo) {
        foreach ($linea in [IO.File]::ReadAllLines($archivo)) {
            $texto = $linea.Trim()
            if (-not $texto -or $texto.StartsWith('#')) { continue }
            $partes = $texto.Split('|', 2)
            if ($partes.Count -eq 2) { $permitidos += [pscustomobject]@{ Regla = $partes[0].Trim(); Ruta = $partes[1].Trim() } }
        }
    }
    return $permitidos
}

$permitidosExplicitos = Read-ListaDePermitidos

function Test-Permitido([string]$Regla, [string]$Ruta) {
    foreach ($permitido in $permitidosExplicitos) {
        if (($permitido.Regla -eq $Regla -or $permitido.Regla -eq '*') -and $Ruta -like $permitido.Ruta) { return $true }
    }
    return $false
}

function Find-Hallazgos([string]$Ruta, [string[]]$Lineas) {
    $hallazgos = New-Object System.Collections.Generic.List[object]
    $extension = [IO.Path]::GetExtension($Ruta).ToLowerInvariant()
    $nombre = [IO.Path]::GetFileName($Ruta).ToLowerInvariant()
    $esEntorno = $nombre -eq '.env' -or $nombre.StartsWith('.env.') -or $extension -eq '.env'
    $esDePrueba = Test-RutaDePrueba $Ruta
    for ($i = 0; $i -lt $Lineas.Count; $i++) {
        $linea = $Lineas[$i]
        if ($linea.Length -gt 4000) { continue }
        foreach ($regla in $reglas) {
            if ($regla.Extensiones) {
                $aplica = $esEntorno -or ($regla.Extensiones -contains $extension)
                if (-not $aplica) { continue }
            }
            $coincidencia = [regex]::Match($linea, $regla.Patron)
            if (-not $coincidencia.Success) { continue }
            if ($regla.Marcadores -and $coincidencia.Groups['v'].Value -match $marcadoresDePlaceholder) { continue }
            if ($regla.Permitida -eq 'prueba' -and $esDePrueba) { continue }
            if (Test-Permitido $regla.Nombre $Ruta) { continue }
            $hallazgos.Add([pscustomobject]@{ Regla = $regla.Nombre; Ruta = $Ruta; Linea = $i + 1 })
        }
    }
    return $hallazgos
}

function Find-HallazgoDeNombre([string]$Ruta) {
    $normal = $Ruta.Replace('\', '/')
    $regla = $null
    if ($normal -match $archivosPrivadosPorNombre) { $regla = 'archivo-privado-versionado' }
    elseif ($normal -match $carpetasPrivadas) { $regla = 'carpeta-privada-versionada' }
    if ($regla -and -not (Test-Permitido $regla $normal)) {
        return [pscustomobject]@{ Regla = $regla; Ruta = $normal; Linea = 0 }
    }
    return $null
}

function Test-Binario([string]$Ruta, [byte[]]$Bytes) {
    if ($extensionesBinarias -contains [IO.Path]::GetExtension($Ruta).ToLowerInvariant()) { return $true }
    $limite = [Math]::Min($Bytes.Length, 8000)
    for ($i = 0; $i -lt $limite; $i++) {
        if ($Bytes[$i] -eq 0) { return $true }
    }
    return $false
}

function Invoke-Git([string[]]$Argumentos) {
    $previo = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { return (& git -C $Raiz @Argumentos) } finally { $ErrorActionPreference = $previo }
}

$todos = New-Object System.Collections.Generic.List[object]
$revisados = 0

function Add-Revision([string]$Ruta, [string[]]$Lineas) {
    $script:revisados++
    foreach ($hallazgo in (Find-Hallazgos $Ruta $Lineas)) { $script:todos.Add($hallazgo) }
}

function Read-TextoDeArchivo([string]$RutaCompleta) {
    $bytes = [IO.File]::ReadAllBytes($RutaCompleta)
    if (Test-Binario $RutaCompleta $bytes) { return $null }
    return [Text.Encoding]::UTF8.GetString($bytes) -split "`r?`n"
}

switch ($Modo) {
    'Preparados' {
        $nombres = @(Invoke-Git @('diff', '--cached', '--name-only', '--diff-filter=ACMR') | Where-Object { $_ })
        foreach ($ruta in $nombres) {
            $hallazgoNombre = Find-HallazgoDeNombre $ruta
            if ($hallazgoNombre) { $todos.Add($hallazgoNombre); continue }
            $texto = Invoke-Git @('show', ":$ruta")
            if ($null -ne $texto) { Add-Revision $ruta @($texto) }
        }
    }
    'Rastreados' {
        $nombres = @(Invoke-Git @('ls-files') | Where-Object { $_ })
        foreach ($ruta in $nombres) {
            $hallazgoNombre = Find-HallazgoDeNombre $ruta
            if ($hallazgoNombre) { $todos.Add($hallazgoNombre); continue }
            $completa = Join-Path $Raiz $ruta
            if (-not (Test-Path -LiteralPath $completa -PathType Leaf)) { continue }
            $lineas = Read-TextoDeArchivo $completa
            if ($null -ne $lineas) { Add-Revision $ruta $lineas }
        }
    }
    'Rutas' {
        foreach ($ruta in $Rutas) {
            $completa = if ([IO.Path]::IsPathRooted($ruta)) { $ruta } else { Join-Path $Raiz $ruta }
            $relativa = $completa.Substring($Raiz.Length).TrimStart('\', '/').Replace('\', '/')
            $hallazgoNombre = Find-HallazgoDeNombre $relativa
            if ($hallazgoNombre) { $todos.Add($hallazgoNombre); continue }
            $lineas = Read-TextoDeArchivo $completa
            if ($null -ne $lineas) { Add-Revision $relativa $lineas }
        }
    }
    'Historial' {
        $actual = $null
        $contador = 0
        foreach ($linea in (Invoke-Git @('log', '--all', '-p', '--no-color', '--format=commit %h'))) {
            if ($linea -match '^\+\+\+ b/(.+)$') { $actual = $Matches[1]; continue }
            if ($linea -match '^commit ([0-9a-f]+)$') { $contador++; continue }
            if ($actual -and $linea.StartsWith('+') -and -not $linea.StartsWith('+++')) {
                foreach ($hallazgo in (Find-Hallazgos $actual @($linea.Substring(1)))) { $todos.Add($hallazgo) }
            }
        }
        $revisados = $contador
    }
}

Write-Host "Verificación de secretos (modo $Modo): $revisados elementos revisados."
if ($todos.Count -eq 0) {
    Write-Host 'Sin hallazgos.' -ForegroundColor Green
    exit 0
}
Write-Host "Se encontraron $($todos.Count) posibles secretos. Los valores no se muestran." -ForegroundColor Red
foreach ($grupo in ($todos | Group-Object Regla, Ruta)) {
    $primero = $grupo.Group[0]
    $lineas = ($grupo.Group | Where-Object { $_.Linea -gt 0 } | ForEach-Object { $_.Linea } | Select-Object -First 5) -join ', '
    $detalle = if ($lineas) { " (líneas $lineas)" } else { '' }
    Write-Host ("  [{0}] {1}{2}" -f $primero.Regla, $primero.Ruta, $detalle) -ForegroundColor Red
}
Write-Host 'Quite el secreto, use una variable de entorno o, si es un dato sintético, agréguelo con permiso explícito a .secretos-permitidos.'
if ($Modo -eq 'Historial') { exit 0 }
exit 1
