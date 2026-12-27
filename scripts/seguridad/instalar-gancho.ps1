[CmdletBinding()]
param(
    [string]$Raiz,
    [switch]$Desinstalar
)

$ErrorActionPreference = 'Stop'
$directorioDelScript = $PSScriptRoot
if (-not $directorioDelScript) { $directorioDelScript = Split-Path -Parent $MyInvocation.MyCommand.Path }
if (-not $Raiz) { $Raiz = [IO.Path]::GetFullPath((Join-Path $directorioDelScript '..\..')) }

function Invoke-Git([string[]]$Argumentos) {
    $previo = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { return @(& git -C $Raiz @Argumentos 2>$null) } finally { $ErrorActionPreference = $previo }
}

$configLocal = (Invoke-Git @('config', '--local', '--get', 'core.hooksPath') | Select-Object -First 1)
$configGlobal = (Invoke-Git @('config', '--global', '--get', 'core.hooksPath') | Select-Object -First 1)

if ($Desinstalar) {
    if ($configLocal -eq '.githooks') {
        $null = Invoke-Git @('config', '--local', '--unset', 'core.hooksPath')
        Write-Host 'Gancho desinstalado de este repositorio. Vuelven a aplicarse los controles globales, si los hay.'
    }
    else {
        Write-Host 'Este repositorio no tenía el gancho de .githooks; no se cambió nada.'
    }
    exit 0
}

if ($configLocal -and $configLocal -ne '.githooks') {
    Write-Host "Este repositorio ya usa core.hooksPath = '$configLocal'. No se sustituye para no desactivar otros controles." -ForegroundColor Red
    exit 2
}

$ganchosPropios = @(Get-ChildItem -LiteralPath (Join-Path $Raiz '.githooks') -File | ForEach-Object { $_.Name })
if ($configGlobal) {
    $rutaGlobal = $configGlobal
    if ($rutaGlobal.StartsWith('~')) { $rutaGlobal = Join-Path $env:USERPROFILE $rutaGlobal.Substring(1).TrimStart('/', '\') }
    if (Test-Path -LiteralPath $rutaGlobal) {
        $sinCubrir = @(Get-ChildItem -LiteralPath $rutaGlobal -File | Where-Object { $ganchosPropios -notcontains $_.Name } | ForEach-Object { $_.Name })
        if ($sinCubrir.Count -gt 0) {
            Write-Host "El core.hooksPath global contiene ganchos que .githooks no encadena: $($sinCubrir -join ', '). Agregue un gancho equivalente en .githooks antes de activar." -ForegroundColor Red
            exit 3
        }
    }
}

$ganchosLocales = @()
$carpetaGit = (Invoke-Git @('rev-parse', '--git-dir') | Select-Object -First 1)
if ($carpetaGit) {
    $base = if ([IO.Path]::IsPathRooted($carpetaGit)) { $carpetaGit } else { Join-Path $Raiz $carpetaGit }
    $completa = Join-Path $base 'hooks'
    if (Test-Path -LiteralPath $completa) {
        $ganchosLocales = @(Get-ChildItem -LiteralPath $completa -File | Where-Object { $_.Extension -ne '.sample' } | ForEach-Object { $_.Name })
    }
}
if ($ganchosLocales.Count -gt 0) {
    Write-Host "Hay ganchos locales en .git/hooks ($($ganchosLocales -join ', ')) que dejarían de ejecutarse. No se activa." -ForegroundColor Red
    exit 4
}

$null = Invoke-Git @('config', '--local', 'core.hooksPath', '.githooks')
$resultado = (Invoke-Git @('config', '--local', '--get', 'core.hooksPath') | Select-Object -First 1)
Write-Host "core.hooksPath local = $resultado (solo este repositorio). Ganchos encadenados con el global: $(if ($configGlobal) { $configGlobal } else { 'ninguno' })."
exit 0
