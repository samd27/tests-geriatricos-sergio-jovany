# Guía de Integración en el Shell de Angular 16

Esta guía detalla los 3 cambios sencillos para registrar `mf-barreras-entorno` (React + TypeScript) en el Shell de Angular 16 (`tests-geriatricos-microservicios/frontends/shell`).

---

## 1. Actualizar el Manifest de Module Federation

En el archivo `frontends/shell/src/assets/module-federation.manifest.json`, agrega la entrada para el puerto `4206`:

```json
{
  "mfKatz": "http://localhost:4201/remoteEntry.js",
  "mfLawton": "http://localhost:4202/remoteEntry.js",
  "mfSppb": "http://localhost:4203/remoteEntry.js",
  "mfMiniCog": "http://localhost:4204/remoteEntry.js",
  "mfMmse": "http://localhost:4205/remoteEntry.js",
  "mfBarrerasEntorno": "http://localhost:4206/remoteEntry.js"
}
```

---

## 2. Crear el Componente Wrapper en Angular

En `frontends/shell/src/app/barreras-wrapper/barreras-wrapper.component.ts`:

```typescript
import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/module-federation';
import { SesionService } from '../auth/sesion.service';

@Component({
  selector: 'app-barreras-wrapper',
  template: '<div #reactContainer class="w-full min-h-screen"></div>',
})
export class BarrerasWrapperComponent implements OnInit, OnDestroy {
  @ViewChild('reactContainer', { static: true }) reactContainer!: ElementRef<HTMLDivElement>;
  private cleanupFn?: () => void;

  constructor(
    private route: ActivatedRoute,
    private sesionService: SesionService
  ) {}

  async ngOnInit(): Promise<void> {
    const idGeriatra = this.route.snapshot.paramMap.get('idGeriatra') || '';
    const idPaciente = this.route.snapshot.paramMap.get('idPaciente') || '';
    const token = this.sesionService.obtenerToken() || '';

    const module = await loadRemoteModule({
      type: 'manifest',
      remoteName: 'mfBarrerasEntorno',
      exposedModule: './mount',
    });

    if (module && typeof module.mount === 'function') {
      this.cleanupFn = module.mount(this.reactContainer.nativeElement, {
        idGeriatra,
        idPaciente,
        token,
      });
    }
  }

  ngOnDestroy(): void {
    if (this.cleanupFn) {
      this.cleanupFn();
    }
  }
}
```

---

## 3. Registrar la Ruta en `app-routing.module.ts`

En `frontends/shell/src/app/app-routing.module.ts`, agrega la ruta para `barreras-entorno`:

```typescript
{
  path: 'barreras-entorno/form/:idGeriatra/:idPaciente',
  canMatch: [sesionActiva],
  canActivateChild: [coincideConLaSesion],
  component: BarrerasWrapperComponent,
}
```

---

## 4. Prueba con `abrir_test.py`

En `backend/scripts/abrir_test.py`, agrega `'barreras-entorno'` a la tupla `TESTS`:

```python
TESTS = ("katz", "lawton", "sppb", "minicog", "barreras-entorno")
```

Y ejecuta desde la terminal:
```bash
python backend/scripts/abrir_test.py barreras-entorno G-010 P-001
```
El script generará el código de acceso de un solo uso, canjeará el token y abrirá el formulario del microfrontend en React dentro del Shell de Angular 16.
