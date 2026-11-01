import json
import os
import pathlib

ecosystem = pathlib.Path(r"..\tests-geriatricos-microservicios").resolve()
print(f"Ecosistema ubicado en: {ecosystem}")

# 1. Gateway config.py
gateway_config = ecosystem / "backend" / "gateway" / "app" / "config.py"
if gateway_config.exists():
    text = gateway_config.read_text(encoding="utf-8")
    if "'gds15': 8007" not in text:
        text = text.replace(
            "'mna': 8006,\n}",
            "'mna': 8006,\n    'gds15': 8007,\n}"
        )
        text = text.replace(
            "else 'http://ms-mna:8006' if test == 'mna'",
            "else 'http://ms-mna:8006' if test == 'mna'\n        else 'http://ms-gds15:8007' if test == 'gds15'"
        )
        gateway_config.write_text(text, encoding="utf-8")
        print("  [OK] backend/gateway/app/config.py actualizado.")
    else:
        print("  [SKIP] config.py ya contiene gds15.")

# 2. abrir_test.py
abrir_test = ecosystem / "backend" / "scripts" / "abrir_test.py"
if abrir_test.exists():
    text = abrir_test.read_text(encoding="utf-8")
    if '"gds15"' not in text:
        text = text.replace(
            'TESTS = ("katz", "lawton", "sppb", "minicog", "barreras-entorno", "mna")',
            'TESTS = ("katz", "lawton", "sppb", "minicog", "barreras-entorno", "mna", "gds15")'
        )
        abrir_test.write_text(text, encoding="utf-8")
        print("  [OK] backend/scripts/abrir_test.py actualizado.")
    else:
        print("  [SKIP] abrir_test.py ya contiene gds15.")

# 3. module-federation.manifest.json
manifest = ecosystem / "frontends" / "shell" / "src" / "assets" / "module-federation.manifest.json"
if manifest.exists():
    data = json.loads(manifest.read_text(encoding="utf-8"))
    if "mfGds15" not in data:
        data["mfGds15"] = "http://localhost:4208/remoteEntry.js"
        manifest.write_text(json.dumps(data, indent=4, ensure_ascii=False) + "\n", encoding="utf-8")
        print("  [OK] module-federation.manifest.json actualizado.")
    else:
        print("  [SKIP] manifest ya contiene mfGds15.")

# 4. Gds15WrapperComponent
wrapper_dir = ecosystem / "frontends" / "shell" / "src" / "app" / "gds15-wrapper"
wrapper_dir.mkdir(parents=True, exist_ok=True)
wrapper_file = wrapper_dir / "gds15-wrapper.component.ts"
wrapper_content = """import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/module-federation';
import { AuthService } from '../auth/auth.service';

// Polyfill global de process para compatibilidad con microfrontends React
if (typeof window !== 'undefined') {
  (window as any).process = (window as any).process || { env: { NODE_ENV: 'production' } };
  (globalThis as any).process = (globalThis as any).process || (window as any).process;
}

@Component({
  selector: 'app-gds15-wrapper',
  standalone: true,
  template: '<div #reactRoot class="w-full min-h-screen"></div>',
})
export class Gds15WrapperComponent implements OnInit, OnDestroy {
  @ViewChild('reactRoot', { static: true }) reactRoot!: ElementRef<HTMLDivElement>;
  private cleanup?: () => void;

  constructor(
    private route: ActivatedRoute,
    private authService: AuthService
  ) {}

  async ngOnInit(): Promise<void> {
    const isHistorial = window.location.pathname.includes('/historial/') ||
      this.route.snapshot.url.some(segment => segment.path === 'historial');
    const idGeriatra = this.route.snapshot.paramMap.get('idGeriatra') || '';
    const idPaciente = this.route.snapshot.paramMap.get('idPaciente') || '';
    const token = this.authService.tokenParaApi() || '';
    const modo = isHistorial ? 'historial' : 'form';

    try {
      const host = window.location.hostname || 'localhost';
      const remoteUrl = `http://${host}:4208/remoteEntry.js?t=${Date.now()}`;
      console.log(`Cargando microfrontend mfGds15 desde ${remoteUrl}...`);
      const module = await loadRemoteModule({
        type: 'module',
        remoteEntry: remoteUrl,
        exposedModule: './mount',
      });

      if (module && typeof module.mount === 'function') {
        console.log('Montando componente React de GDS-15...');
        this.cleanup = module.mount(this.reactRoot.nativeElement, {
          idGeriatra,
          idPaciente,
          token,
          modo,
        });
      } else {
        console.error('El modulo remoto mfGds15 no exporta la funcion mount:', module);
      }
    } catch (err) {
      console.error('Error cargando mfGds15:', err);
    }
  }

  ngOnDestroy(): void {
    if (this.cleanup) {
      this.cleanup();
    }
  }
}
"""
wrapper_file.write_text(wrapper_content, encoding="utf-8")
print("  [OK] gds15-wrapper.component.ts creado.")

# 5. app-routing.module.ts
app_routing = ecosystem / "frontends" / "shell" / "src" / "app" / "app-routing.module.ts"
if app_routing.exists():
    text = app_routing.read_text(encoding="utf-8")
    if "Gds15WrapperComponent" not in text:
        text = "import { Gds15WrapperComponent } from './gds15-wrapper/gds15-wrapper.component';\n" + text
        route_snippet = """  {
    path: 'gds15',
    canMatch: [sesionActiva],
    canActivateChild: [coincideConLaSesion],
    children: [
      {
        path: 'form/:idGeriatra/:idPaciente',
        component: Gds15WrapperComponent,
      },
      {
        path: 'historial/:idPaciente',
        component: Gds15WrapperComponent,
      },
    ],
  },
  { path: 'sesion', component: SesionComponent },"""
        text = text.replace("  { path: 'sesion', component: SesionComponent },", route_snippet)
        app_routing.write_text(text, encoding="utf-8")
        print("  [OK] app-routing.module.ts actualizado.")
    else:
        print("  [SKIP] app-routing.module.ts ya contiene Gds15WrapperComponent.")

# 6. sesion.component.ts
sesion_comp = ecosystem / "frontends" / "shell" / "src" / "app" / "sesion" / "sesion.component.ts"
if sesion_comp.exists():
    text = sesion_comp.read_text(encoding="utf-8")
    # Asegurar secreto correcto de terciario-dev
    if "EBv9OnTjmT4Fr2wospcdHZ9hImfxCb1Rc2jxMiBe_N8" in text:
        text = text.replace("EBv9OnTjmT4Fr2wospcdHZ9hImfxCb1Rc2jxMiBe_N8", "zTYrUwT9dK-QQJX2hCyhOthjF4yD0i8M9B6LhxGS3jw")
        print("  [OK] Secreto de terciario-dev corregido en sesion.component.ts.")
    if "'gds15'" not in text:
        gds15_escala = """  {
    id: 'gds15',
    nombre: 'Escala Geriátrica de Depresión (GDS-15)',
    subtitulo: 'Escala de Depresión de Yesavage y Sheikh (15 ítems)',
    objetivo: 'Evaluar el estado afectivo y cribar la presencia de síntomas depresivos en la persona mayor.',
    descripcion: 'Instrumento preferido para tamizaje del estado afectivo. Consta de 15 ítems dicotómicos (Sí/No) con 10 directos y 5 invertidos. Puntuación: 0-4 puntos = Normal; 5 o más puntos = Presencia de síntomas depresivos.',
    ruta: 'gds15',
    disponible: true,
    dominio: 'cognitivo',
    dominioEtiqueta: 'Área Cognitiva y Afectiva',
    duracionEstimada: '5 min aprox.',
    itemsDetalle: '15 reactivos dicotómicos (Sí / No)',
    calificacionResumen: 'Puntaje: 0 a 15 (0-4: Normal, ≥5: Síntomas depresivos)',
    badgeCodigo: 'Afectivo / GDS-15',
    tieneHistorial: true,
    colorTema: 'tema-cognitivo'
  }
];"""
        text = text.replace("  }\n];", "  },\n" + gds15_escala)
        sesion_comp.write_text(text, encoding="utf-8")
        print("  [OK] sesion.component.ts actualizado.")
    else:
        print("  [SKIP] sesion.component.ts ya contiene gds15.")

print("\n>>> Integración en el ecosistema completada limpiamente.")

