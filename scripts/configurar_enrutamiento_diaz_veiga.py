"""Script idempotente de configuración de enrutamiento para el Inventario
de Recursos Sociales en Personas Mayores Díaz-Veiga (Guía INGER Anexo 24)
en el repositorio núcleo `tests-geriatricos-microservicios`.

Modifica/crea de forma segura:
  1. backend/gateway/app/config.py (puerto 8015 y URL http://ms-diaz-veiga:8015)
  2. backend/scripts/abrir_test.py (registro de 'diaz-veiga' en TESTS)
  3. frontends/shell/src/assets/module-federation.manifest.json (mfDiazVeiga :4215)
  4. frontends/shell/src/app/diaz-veiga-wrapper/diaz-veiga-wrapper.component.ts
  5. frontends/shell/src/app/app-routing.module.ts (ruta /diaz-veiga)
  6. frontends/shell/src/app/sesion/sesion.component.ts (tarjeta de catálogo)

Uso:
  python scripts/configurar_enrutamiento_diaz_veiga.py --dry-run
  python scripts/configurar_enrutamiento_diaz_veiga.py
  python scripts/configurar_enrutamiento_diaz_veiga.py --repo-path RUTA_AL_REPO
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


WRAPPER_CONTENT = """import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/module-federation';
import { AuthService } from '../auth/auth.service';

// Polyfill global de process para compatibilidad con microfrontends React
if (typeof window !== 'undefined') {
  (window as any).process = (window as any).process || { env: { NODE_ENV: 'production' } };
  (globalThis as any).process = (globalThis as any).process || (window as any).process;
}

@Component({
  selector: 'app-diaz-veiga-wrapper',
  standalone: true,
  template: '<div #reactRoot class="w-full min-h-[100dvh]"></div>',
})
export class DiazVeigaWrapperComponent implements OnInit, OnDestroy {
  @ViewChild('reactRoot', { static: true }) reactRoot!: ElementRef<HTMLDivElement>;
  private cleanup?: () => void;

  constructor(
    private route: ActivatedRoute,
    private authService: AuthService
  ) {}

  async ngOnInit(): Promise<void> {
    const isHistorial = window.location.pathname.includes('/historial/') ||
      this.route.snapshot.url.some(segment => segment.path === 'historial');
    const idGeriatra = this.route.snapshot.paramMap.get('idGeriatra') || 'G-010';
    const idPaciente = this.route.snapshot.paramMap.get('idPaciente') || 'P-001';
    const token = this.authService.tokenParaApi() || '';
    const modo = isHistorial ? 'historial' : 'evaluacion';

    try {
      const host = window.location.hostname || 'localhost';
      const remoteUrl = `http://${host}:4215/remoteEntry.js?t=${Date.now()}`;
      const module = await loadRemoteModule({
        type: 'module',
        remoteEntry: remoteUrl,
        exposedModule: './mount',
      });

      if (module && typeof module.mount === 'function') {
        this.cleanup = module.mount(this.reactRoot.nativeElement, {
          idGeriatra,
          idPaciente,
          token,
          modo,
        });
      } else {
        console.error('El módulo remoto mfDiazVeiga no exporta la función mount:', module);
      }
    } catch (err) {
      console.error('Error cargando mfDiazVeiga:', err);
    }
  }

  ngOnDestroy(): void {
    if (this.cleanup) {
      this.cleanup();
    }
  }
}
"""

CATALOG_ENTRY = """  {
    id: 'diaz-veiga',
    nombre: 'Inventario de Recursos Sociales (Díaz-Veiga)',
    subtitulo: 'Redes de Apoyo Social · Guía INGER Anexo 24',
    objetivo: 'Identificar elementos descriptivos sobre qué personas son próximas, qué tipo de apoyo proporcionan y cuál es la satisfacción con el apoyo recibido.',
    descripcion: 'Evalúa cuatro redes próximas (cónyuge, hijos, familiares próximos y amigos) mediante 16 reactivos condicionales: identificación inicial, frecuencia de relación, tipo de apoyo (emocional o instrumental) y grado de satisfacción.',
    ruta: 'diaz-veiga',
    disponible: true,
    dominio: 'entorno',
    dominioEtiqueta: 'Área de Entorno',
    duracionEstimada: '10 min aprox.',
    itemsDetalle: '16 ítems condicionales (4 redes)',
    calificacionResumen: 'Registro descriptivo: 0 a 4 redes activas',
    badgeCodigo: 'Entorno / Díaz-Veiga',
    tieneHistorial: true,
    colorTema: 'tema-entorno'
  },"""

ROUTE_BLOCK = """  {
    path: 'diaz-veiga',
    canMatch: [sesionActiva],
    canActivateChild: [coincideConLaSesion],
    children: [
      {
        path: 'form/:idGeriatra/:idPaciente',
        component: DiazVeigaWrapperComponent,
      },
      {
        path: 'historial/:idPaciente',
        component: DiazVeigaWrapperComponent,
      },
    ],
  },"""


def detect_newline(text: str) -> str:
    return "\r\n" if "\r\n" in text else "\n"


def apply_update(path: Path, new_content: str, dry_run: bool, label: str) -> bool:
    exists = path.exists()
    old_content = path.read_text(encoding="utf-8") if exists else None
    if old_content == new_content:
        print(f"[SKIP] {label}: sin cambios ({path})")
        return False
    action = "CREAR" if not exists else "ACTUALIZAR"
    if dry_run:
        print(f"[DRY-RUN] {action} {label}: {path}")
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(new_content, encoding="utf-8", newline="")
        print(f"[OK] {action} {label}: {path}")
    return True


def configure_gateway_config(repo: Path, dry_run: bool) -> bool:
    target = repo / "backend" / "gateway" / "app" / "config.py"
    if not target.exists():
        raise FileNotFoundError(f"No existe {target}")

    raw = target.read_text(encoding="utf-8")
    nl = detect_newline(raw)
    text = raw.replace("\r\n", "\n")
    updated = text

    if "'diaz-veiga': 8015" not in updated:
        anchor_port = "    'oars': 8014,\n}"
        if anchor_port not in updated:
            raise ValueError("No se encontró el bloque de cierre de PUERTOS_SERVICIOS en config.py")
        updated = updated.replace(
            anchor_port,
            "    'oars': 8014,\n    'diaz-veiga': 8015,\n}",
            1,
        )

    if "http://ms-diaz-veiga:8015" not in updated:
        anchor_url = "        else 'http://ms-oars:8014' if test == 'oars'\n"
        if anchor_url not in updated:
            raise ValueError("No se encontró la rama 'oars' en URLS_SERVICIOS dentro de config.py")
        updated = updated.replace(
            anchor_url,
            anchor_url + "        else 'http://ms-diaz-veiga:8015' if test == 'diaz-veiga'\n",
            1,
        )

    return apply_update(target, updated.replace("\n", nl), dry_run, "Gateway config.py")


def configure_abrir_test(repo: Path, dry_run: bool) -> bool:
    target = repo / "backend" / "scripts" / "abrir_test.py"
    if not target.exists():
        raise FileNotFoundError(f"No existe {target}")

    raw = target.read_text(encoding="utf-8")
    nl = detect_newline(raw)
    text = raw.replace("\r\n", "\n")

    if '"diaz-veiga"' in text or "'diaz-veiga'" in text:
        return apply_update(target, raw, dry_run, "Script abrir_test.py")

    pattern = re.compile(r"^(TESTS\s*=\s*\([^\n]*?)\)$", re.MULTILINE)
    match = pattern.search(text)
    if not match:
        raise ValueError("No se encontró la tupla TESTS en backend/scripts/abrir_test.py")

    replacement = f'{match.group(1)}, "diaz-veiga")'
    updated = text[: match.start()] + replacement + text[match.end() :]
    return apply_update(target, updated.replace("\n", nl), dry_run, "Script abrir_test.py")


def configure_mf_manifest(repo: Path, dry_run: bool) -> bool:
    target = repo / "frontends" / "shell" / "src" / "assets" / "module-federation.manifest.json"
    if not target.exists():
        raise FileNotFoundError(f"No existe {target}")

    raw = target.read_text(encoding="utf-8")
    nl = detect_newline(raw)
    data = json.loads(raw)

    if data.get("mfDiazVeiga") == "http://localhost:4215/remoteEntry.js":
        return apply_update(target, raw, dry_run, "Manifest Module Federation")

    data["mfDiazVeiga"] = "http://localhost:4215/remoteEntry.js"
    trailing = "\n" if raw.endswith("\n") else ""
    dumped = json.dumps(data, indent=4, ensure_ascii=False) + trailing
    return apply_update(target, dumped.replace("\n", nl), dry_run, "Manifest Module Federation")


def configure_wrapper(repo: Path, dry_run: bool) -> bool:
    target = repo / "frontends" / "shell" / "src" / "app" / "diaz-veiga-wrapper" / "diaz-veiga-wrapper.component.ts"
    return apply_update(target, WRAPPER_CONTENT, dry_run, "Angular Wrapper Díaz-Veiga")


def configure_app_routing(repo: Path, dry_run: bool) -> bool:
    target = repo / "frontends" / "shell" / "src" / "app" / "app-routing.module.ts"
    if not target.exists():
        raise FileNotFoundError(f"No existe {target}")

    raw = target.read_text(encoding="utf-8")
    nl = detect_newline(raw)
    text = raw.replace("\r\n", "\n")
    updated = text

    import_line = "import { DiazVeigaWrapperComponent } from './diaz-veiga-wrapper/diaz-veiga-wrapper.component';"
    if "DiazVeigaWrapperComponent" not in updated:
        updated = import_line + "\n" + updated

    if "path: 'diaz-veiga'" not in updated:
        anchor_route = "  { path: 'sesion', component: SesionComponent },"
        if anchor_route not in updated:
            raise ValueError("No se encontró la ruta 'sesion' en app-routing.module.ts")
        updated = updated.replace(
            anchor_route,
            ROUTE_BLOCK + "\n" + anchor_route,
            1,
        )

    return apply_update(target, updated.replace("\n", nl), dry_run, "Angular app-routing.module.ts")


def configure_sesion_catalog(repo: Path, dry_run: bool) -> bool:
    target = repo / "frontends" / "shell" / "src" / "app" / "sesion" / "sesion.component.ts"
    if not target.exists():
        raise FileNotFoundError(f"No existe {target}")

    raw = target.read_text(encoding="utf-8")
    nl = detect_newline(raw)
    text = raw.replace("\r\n", "\n")

    if "id: 'diaz-veiga'" in text:
        return apply_update(target, raw, dry_run, "Catálogo sesion.component.ts")

    anchor = "    badgeCodigo: 'Entorno / OARS',\n    tieneHistorial: true,\n    colorTema: 'tema-entorno'\n  },"
    if anchor not in text:
        raise ValueError("No se encontró el bloque de OARS en sesion.component.ts")

    updated = text.replace(anchor, anchor + "\n" + CATALOG_ENTRY, 1)
    return apply_update(target, updated.replace("\n", nl), dry_run, "Catálogo sesion.component.ts")


def resolve_default_repo() -> Path:
    repo_root = Path(__file__).resolve().parent.parent
    sibling = repo_root.parent / "tests-geriatricos-microservicios"
    if sibling.exists():
        return sibling
    return Path(r"C:\Users\jovas\Music\tests-geriatricos-microservicios")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Configura el enrutamiento del test Díaz-Veiga en tests-geriatricos-microservicios."
    )
    parser.add_argument(
        "--repo-path",
        type=Path,
        default=resolve_default_repo(),
        help="Ruta al repositorio tests-geriatricos-microservicios",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Muestra los cambios sin escribir archivos",
    )
    args = parser.parse_args()

    repo = args.repo_path.resolve()
    if not repo.exists():
        print(f"[ERROR] No existe la ruta del repositorio destino: {repo}", file=sys.stderr)
        return 1

    print("=" * 72)
    print(f" Configurando enrutamiento Díaz-Veiga ({'DRY-RUN' if args.dry_run else 'APLICANDO'})")
    print(f" Repositorio destino: {repo}")
    print("=" * 72)

    changes = 0
    for fn in (
        configure_gateway_config,
        configure_abrir_test,
        configure_mf_manifest,
        configure_wrapper,
        configure_app_routing,
        configure_sesion_catalog,
    ):
        if fn(repo, args.dry_run):
            changes += 1

    print("=" * 72)
    print(f" Proceso finalizado. Archivos con cambios pendientes/aplicados: {changes}")
    print("=" * 72)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

