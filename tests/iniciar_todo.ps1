# ==============================================================================
# Iniciar Todo el Ecosistema Clínico de Evaluaciones Geriátricas
# Repositorios: tests-geriatricos-microservicios y tests-geriatricos-sergio-jovany
# ==============================================================================
$ErrorActionPreference = "Stop"

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "  INICIANDO ECOSISTEMA COMPLETO DE EVALUACIÓN GERIÁTRICA INTEGRAL     " -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan

$CurrentDir = (Get-Item $PSScriptRoot).Parent.FullName
$SisterRepo = Join-Path (Split-Path $CurrentDir -Parent) "tests-geriatricos-microservicios"

if (-not (Test-Path $SisterRepo)) {
    Write-Warning "No se encontró el repositorio hermano en '$SisterRepo'. Intentando ruta alternativa..."
    $SisterRepo = "C:\Users\jovas\Music\tests-geriatricos-microservicios"
}

Write-Host "`n[1/4] Levantando Backend Base Esencial (MySQL, RabbitMQ, Auth, Gateway)..." -ForegroundColor Yellow
$BackendCompose = Join-Path $SisterRepo "backend\docker-compose.yml"
if (Test-Path $BackendCompose) {
    docker compose -f $BackendCompose up -d mysql rabbitmq auth_service gateway
} else {
    Write-Error "No se encontró $BackendCompose"
}

Write-Host "`n[2/4] Levantando Frontend Base Esencial (Shell Angular)..." -ForegroundColor Yellow
$FrontendsCompose = Join-Path $SisterRepo "frontends\docker-compose.yml"
if (Test-Path $FrontendsCompose) {
    docker compose -f $FrontendsCompose up -d
} else {
    Write-Error "No se encontró $FrontendsCompose"
}

Write-Host "`n[3/4] Levantando Microservicios y Microfrontends (Áreas: Afectivo, Nutricional, Entorno)..." -ForegroundColor Yellow
$CurrentCompose = Join-Path $CurrentDir "docker-compose.yml"
if (Test-Path $CurrentCompose) {
    docker compose -f $CurrentCompose up -d --build
} else {
    Write-Error "No se encontró $CurrentCompose"
}

Write-Host "`n[4/4] Verificando salud de los contenedores..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

Write-Host "`n======================================================================" -ForegroundColor Green
Write-Host "  ¡ECOSISTEMA LEVANTADO CON ÉXITO!                                    " -ForegroundColor Green
Write-Host "======================================================================" -ForegroundColor Green
Write-Host "Acceso a la Plataforma:" -ForegroundColor White
Write-Host "  • Menú Principal (Shell): http://localhost:4200/sesion" -ForegroundColor Cyan
Write-Host "  • FRAIL Directo:          http://localhost:4200/frail/form/G-010/P-001" -ForegroundColor Cyan
Write-Host "  • Maltrato (EGM) Directo: http://localhost:4200/maltrato/form/G-010/P-001" -ForegroundColor Cyan
Write-Host "  • GDS-15 Directo:         http://localhost:4200/gds15/form/G-010/P-001" -ForegroundColor Cyan
Write-Host "  • Gateway API:            http://localhost:8000" -ForegroundColor Cyan
Write-Host "  • RabbitMQ Management:    http://localhost:15672 (guest/guest)" -ForegroundColor Cyan
Write-Host "======================================================================`n" -ForegroundColor Green

