# ==============================================================================
# Detener Todo el Ecosistema Clínico de Evaluaciones Geriátricas
# Repositorios: tests-geriatricos-microservicios y tests-geriatricos-sergio-jovany
# ==============================================================================
$ErrorActionPreference = "Continue"

Write-Host "======================================================================" -ForegroundColor Magenta
Write-Host "  DETENIENDO ECOSISTEMA COMPLETO DE EVALUACIÓN GERIÁTRICA INTEGRAL    " -ForegroundColor Magenta
Write-Host "======================================================================" -ForegroundColor Magenta

$CurrentDir = (Get-Item $PSScriptRoot).Parent.FullName
$SisterRepo = Join-Path (Split-Path $CurrentDir -Parent) "tests-geriatricos-microservicios"

if (-not (Test-Path $SisterRepo)) {
    $SisterRepo = "C:\Users\jovas\Music\tests-geriatricos-microservicios"
}

Write-Host "`n[1/3] Deteniendo Microservicios de Tests (Áreas: Afectivo, Nutricional, Entorno)..." -ForegroundColor Yellow
$CurrentCompose = Join-Path $CurrentDir "docker-compose.yml"
if (Test-Path $CurrentCompose) {
    docker compose -f $CurrentCompose down
}

Write-Host "`n[2/3] Deteniendo Frontends Base (Shell Angular, Katz, Lawton, SPPB, Mini-Cog)..." -ForegroundColor Yellow
$FrontendsCompose = Join-Path $SisterRepo "frontends\docker-compose.yml"
if (Test-Path $FrontendsCompose) {
    docker compose -f $FrontendsCompose down
}

Write-Host "`n[3/3] Deteniendo Backend Base (Gateway, Auth, Workers, MySQL, RabbitMQ)..." -ForegroundColor Yellow
$BackendCompose = Join-Path $SisterRepo "backend\docker-compose.yml"
if (Test-Path $BackendCompose) {
    docker compose -f $BackendCompose down
}

Write-Host "`n======================================================================" -ForegroundColor Green
Write-Host "  ¡TODOS LOS CONTENEDORES Y SERVICIOS HAN SIDO DETENIDOS!             " -ForegroundColor Green
Write-Host "======================================================================`n" -ForegroundColor Green

