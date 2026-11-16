# ==============================================================================
# Orquestador Maestro de Pruebas: Seguridad, Calidad, Diseño, Fluidez y Accesibilidad
# Ecosistema de Evaluación Geriátrica Integral (INGER)
# ==============================================================================
param(
    [ValidateSet("todas", "seguridad", "calidad", "diseno", "accesibilidad", "fluidez")]
    [string]$Dimension = "todas"
)

$PSScriptRootCurrent = Split-Path -Parent $MyInvocation.MyCommand.Definition
$RunnerPy = Join-Path $PSScriptRootCurrent "ejecutar_todas_las_pruebas.py"

Write-Host "`n======================================================================" -ForegroundColor Cyan
Write-Host "  INICIANDO SUITE DE AUDITORÍA Y CONTROL DE CALIDAD GERIÁTRICA        " -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "Filtro seleccionado: $Dimension" -ForegroundColor Yellow

if (Test-Path $RunnerPy) {
    python $RunnerPy --dimension $Dimension
} else {
    Write-Error "No se encontró el script ejecutor en $RunnerPy"
}

