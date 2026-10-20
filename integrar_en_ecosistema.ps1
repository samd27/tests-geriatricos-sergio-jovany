# ==============================================================
# Script de Integración Automática en el Ecosistema Base
# Conecta 'barreras-entorno' al Gateway, abrir_test.py y Shell Angular
# ==============================================================

$rootMicroservicios = Resolve-Path "..\tests-geriatricos-microservicios" -ErrorAction Stop

Write-Host ">>> Localizado ecosistema en: $rootMicroservicios" -ForegroundColor Cyan

# 1. Registrar 'barreras-entorno': 8005 en backend/gateway/app/config.py
$configFile = Join-Path $rootMicroservicios "backend\gateway\app\config.py"
if (Test-Path $configFile) {
    $content = Get-Content $configFile -Raw
    if ($content -notmatch "'barreras-entorno'") {
        $oldPattern = "'minicog': 8004,"
        $newPattern = "'minicog': 8004,`r`n    'barreras-entorno': 8005,"
        $content = $content.Replace($oldPattern, $newPattern)
        Set-Content -Path $configFile -Value $content -Encoding utf8
        Write-Host "  [OK] Gateway config.py actualizado con 'barreras-entorno': 8005" -ForegroundColor Green
    } else {
        Write-Host "  [INFO] Gateway config.py ya tiene registrado 'barreras-entorno'" -ForegroundColor Yellow
    }
}

# 2. Registrar 'barreras-entorno' en backend/scripts/abrir_test.py
$abrirTestFile = Join-Path $rootMicroservicios "backend\scripts\abrir_test.py"
if (Test-Path $abrirTestFile) {
    $content = Get-Content $abrirTestFile -Raw
    if ($content -notmatch "'barreras-entorno'") {
        $oldTuple = 'TESTS = ("katz", "lawton", "sppb", "minicog")'
        $newTuple = 'TESTS = ("katz", "lawton", "sppb", "minicog", "barreras-entorno")'
        $content = $content.Replace($oldTuple, $newTuple)
        Set-Content -Path $abrirTestFile -Value $content -Encoding utf8
        Write-Host "  [OK] abrir_test.py actualizado para admitir 'barreras-entorno'" -ForegroundColor Green
    } else {
        Write-Host "  [INFO] abrir_test.py ya contiene 'barreras-entorno'" -ForegroundColor Yellow
    }
}

# 3. Registrar 'mfBarrerasEntorno' en module-federation.manifest.json
$manifestFile = Join-Path $rootMicroservicios "frontends\shell\src\assets\module-federation.manifest.json"
if (Test-Path $manifestFile) {
    $manifestJson = Get-Content $manifestFile -Raw | ConvertFrom-Json
    if (-not $manifestJson.psobject.properties['mfBarrerasEntorno']) {
        $manifestJson | Add-Member -MemberType NoteProperty -Name "mfBarrerasEntorno" -Value "http://localhost:4206/remoteEntry.js"
        $manifestJson | ConvertTo-Json -Depth 5 | Set-Content -Path $manifestFile -Encoding utf8
        Write-Host "  [OK] module-federation.manifest.json actualizado con http://localhost:4206/remoteEntry.js" -ForegroundColor Green
    } else {
        Write-Host "  [INFO] manifest ya contiene mfBarrerasEntorno" -ForegroundColor Yellow
    }
}

# 4. Crear carpeta y componente wrapper en Angular Shell
$wrapperDir = Join-Path $rootMicroservicios "frontends\shell\src\app\barreras-wrapper"
if (-not (Test-Path $wrapperDir)) {
    New-Item -ItemType Directory -Path $wrapperDir -Force | Out-Null
}

$wrapperComponentCode = @'
import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/module-federation';
import { SesionService } from '../auth/sesion.service';

@Component({
  selector: 'app-barreras-wrapper',
  template: '<div #reactRoot class="w-full min-h-screen"></div>',
})
export class BarrerasWrapperComponent implements OnInit, OnDestroy {
  @ViewChild('reactRoot', { static: true }) reactRoot!: ElementRef<HTMLDivElement>;
  private cleanup?: () => void;

  constructor(
    private route: ActivatedRoute,
    private sesionService: SesionService
  ) {}

  async ngOnInit(): Promise<void> {
    const idGeriatra = this.route.snapshot.paramMap.get('idGeriatra') || '';
    const idPaciente = this.route.snapshot.paramMap.get('idPaciente') || '';
    const token = this.sesionService.obtenerToken() || '';

    try {
      const module = await loadRemoteModule({
        type: 'manifest',
        remoteName: 'mfBarrerasEntorno',
        exposedModule: './mount',
      });

      if (module && typeof module.mount === 'function') {
        this.cleanup = module.mount(this.reactRoot.nativeElement, {
          idGeriatra,
          idPaciente,
          token,
        });
      }
    } catch (err) {
      console.error('Error cargando mfBarrerasEntorno:', err);
    }
  }

  ngOnDestroy(): void {
    if (this.cleanup) {
      this.cleanup();
    }
  }
}
'@

$wrapperFile = Join-Path $wrapperDir "barreras-wrapper.component.ts"
Set-Content -Path $wrapperFile -Value $wrapperComponentCode -Encoding utf8
Write-Host "  [OK] Creado BarrerasWrapperComponent en Shell de Angular" -ForegroundColor Green

# 5. Registrar ruta en app-routing.module.ts del Shell
$routingFile = Join-Path $rootMicroservicios "frontends\shell\src\app\app-routing.module.ts"
if (Test-Path $routingFile) {
    $routingContent = Get-Content $routingFile -Raw
    if ($routingContent -notmatch "barreras-entorno") {
        # Agregar import
        $importStatement = "import { BarrerasWrapperComponent } from './barreras-wrapper/barreras-wrapper.component';`r`n"
        $routingContent = $importStatement + $routingContent

        # Agregar ruta antes de { path: 'sesion'
        $target = "{ path: 'sesion', component: SesionComponent },"
        $newRoute = @"
  {
    path: 'barreras-entorno/form/:idGeriatra/:idPaciente',
    canMatch: [sesionActiva],
    canActivateChild: [coincideConLaSesion],
    component: BarrerasWrapperComponent,
  },
  $target
"@
        $routingContent = $routingContent.Replace($target, $newRoute)
        Set-Content -Path $routingFile -Value $routingContent -Encoding utf8
        Write-Host "  [OK] app-routing.module.ts actualizado con ruta de barreras-entorno" -ForegroundColor Green
    } else {
        Write-Host "  [INFO] app-routing.module.ts ya tiene configurada la ruta" -ForegroundColor Yellow
    }
}

Write-Host ">>> Integración completada con éxito." -ForegroundColor Cyan
