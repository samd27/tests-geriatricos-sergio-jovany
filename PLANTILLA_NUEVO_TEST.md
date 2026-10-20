# Guía y Plantilla de Arquitectura: Creación de Nuevos Tests Geriátricos

Este documento define la estructura estándar, convenciones de nombres, configuraciones críticas y pasos de integración para replicar con exactitud el patrón de arquitectura en futuros tests geriátricos (como SARC-F, MNA, Barthel, etc.) dentro del ecosistema INGER.

---

## 1. Estructura de Directorios

Cada nuevo test geriátrico se organiza dentro de su propia carpeta en la raíz de `tests-geriatricos-sergio-jovany/`:

```text
tests-geriatricos-sergio-jovany/
├── <nombre-test>/
│   ├── ms-<nombre-test>/         # Backend: Spring Boot 3.4.x + Java 21
│   │   ├── pom.xml
│   │   ├── Dockerfile
│   │   └── src/
│   │       └── main/
│   │           ├── java/com/inger/geriatria/<subpaquete>/
│   │           └── resources/
│   │               ├── application.yml
│   │               └── db/migration/V1__crear_esquema_<nombre_test>.sql
│   │
│   └── mf-<nombre-test>/         # Frontend: React 18 + TS + Webpack 5 Module Federation
│       ├── package.json
│       ├── webpack.config.js
│       ├── Dockerfile
│       ├── tailwind.config.js
│       └── src/
│           ├── index.ts
│           ├── bootstrap.tsx
│           ├── mount.tsx         # Punto de anclaje para el Shell Angular
│           ├── App.tsx
│           ├── components/
│           └── types/
│
├── docker-compose.yml            # Orquestador con los servicios de cada test
├── abrir_test.py                 # Acceso rápido en navegador
└── probar_flujo_completo.py      # Plantilla de validación E2E de los 5 endpoints
```

---

## 2. Asignación de Puertos y Recursos

| Componente | Convención de Puerto | Ejemplo (Barreras) | Próximo Test (Ejemplo) |
| :--- | :--- | :--- | :--- |
| **Microservicio (Spring Boot)** | `800X` | `8005` | `8006` |
| **Microfrontend (React)** | `420X` | `4206` | `4207` |
| **Base de Datos (MySQL)** | Mismo contenedor `3306` | DB: `TestGeriatricoBarrerasEntorno` | DB: `TestGeriatrico<Nombre>` |
| **Exchange RabbitMQ** | `tests.topic` | Cola: `barreras_entorno.create.v1` | Cola: `<nombre_test>.create.v1` |
| **Routing Key** | `<nombre_test>.create.v1` | `barreras_entorno.create.v1` | `<nombre_test>.create.v1` |

> [!IMPORTANT]
> **RFC 1123 en Hostnames:** Tomcat 10.1 (Spring Boot 3) rechaza peticiones HTTP con guiones bajos (`_`) en el nombre del host arrojando HTTP 400. Nombra los servicios y contenedores de Docker estrictamente con guiones medios: `ms-<nombre-test>` y `mf-<nombre-test>`.

---

## 3. Backend: Spring Boot 3 + Java 21 (`ms-<nombre-test>`)

### 3.1 Dependencias Clave (`pom.xml`)
- `spring-boot-starter-web`
- `spring-boot-starter-data-jpa`
- `spring-boot-starter-validation`
- `spring-boot-starter-amqp`
- `spring-boot-starter-oauth2-resource-server`
- `com.nimbusds:nimbus-jose-jwt`
- `org.flywaydb:flyway-core` y `org.flywaydb:flyway-mysql`
- `com.mysql:mysql-connector-j`
- `org.projectlombok:lombok`

### 3.2 Seguridad JWT con Nimbus (Curva Elíptica ES256)
El API Gateway del ecosistema firma con llaves EC (`secp256r1`). Dado que `NimbusJwtDecoder.withPublicKey(...)` solo acepta llaves RSA, se debe configurar un decodificador personalizado con `SingleKeyJWSKeySelector`:

```java
@Bean
public JwtDecoder jwtDecoder() throws Exception {
    String pem = Files.readString(Paths.get(jwtPublicKeyPath))
            .replace("-----BEGIN PUBLIC KEY-----", "")
            .replace("-----END PUBLIC KEY-----", "")
            .replaceAll("\\s+", "");
    byte[] decoded = Base64.getDecoder().decode(pem);
    KeyFactory keyFactory = KeyFactory.getInstance("EC");
    ECPublicKey publicKey = (ECPublicKey) keyFactory.generatePublic(new X509EncodedKeySpec(decoded));

    ConfigurableJWTProcessor<SecurityContext> jwtProcessor = new DefaultJWTProcessor<>();
    jwtProcessor.setJWSKeySelector(new SingleKeyJWSKeySelector<>(JWSAlgorithm.ES256, publicKey));
    return new NimbusJwtDecoder(jwtProcessor);
}
```

### 3.3 Contrato de los 5 Endpoints Obligatorios
El controlador REST debe exponer exactamente:

1. `POST /api/<nombre-test>/preview`: Calcula la puntuación e interpretación sin persistir.
2. `POST /api/<nombre-test>/enqueue`: Valida idempotencia (`idempotency-key`), guarda el evento en la tabla `inbox_event` en estado `PENDING`, publica a RabbitMQ tras confirmación de transacción (`afterCommit`) y devuelve HTTP 202 con `operation_id`.
3. `GET /api/<nombre-test>/track/{operation_id}`: Consulta el estado en `inbox_event` (`pending`, `done`, `failed`). Al terminar, incluye `idTest`.
4. `GET /api/<nombre-test>/{idTest}`: Detalle completo del test y sus respuestas guardadas.
5. `GET /api/<nombre-test>/pacientes/{idPaciente}/historial`: Historial de evaluaciones ordenadas por fecha descendente (admitir también `/paciente/{idPaciente}/historial`).

### 3.4 Patrón Transaccional Outbox / Inbox
Para evitar condiciones de carrera donde RabbitMQ entrega el mensaje antes de que la transacción HTTP termine de hacer commit en MySQL:
```java
TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
    @Override
    public void afterCommit() {
        producer.publicarOperacionCreacion(operacionId, mensaje);
    }
});
```

---

## 4. Frontend: React 18 + Module Federation (`mf-<nombre-test>`)

### 4.1 Configuración de Webpack 5 (`webpack.config.js`)
Para ser compatible con el Shell de Angular 16 (`@angular-architects/module-federation`), el microfrontend **debe** compilarse como un módulo ES estándar:

```javascript
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { ModuleFederationPlugin } = require('webpack').container;
const webpack = require('webpack');

const port = process.env.PORT || 420X;

module.exports = {
  entry: './src/index.ts',
  mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  experiments: {
    outputModule: true,
  },
  output: {
    publicPath: `http://localhost:${port}/`,
    scriptType: 'module',
    filename: '[name].js',
    chunkFilename: '[name].js',
    clean: true,
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.jsx'],
  },
  plugins: [
    new webpack.DefinePlugin({
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'production'),
      'process.env': JSON.stringify({ NODE_ENV: 'production' }),
      'process': JSON.stringify({ env: { NODE_ENV: 'production' } }),
    }),
    new ModuleFederationPlugin({
      name: 'mf<NombreTestCamelCase>',
      filename: 'remoteEntry.js',
      library: { type: 'module' },
      exposes: {
        './mount': './src/mount.tsx',
        './Component': './src/bootstrap.tsx',
        './App': './src/App.tsx',
      },
      shared: {
        react: { singleton: true, requiredVersion: '^18.0.0' },
        'react-dom': { singleton: true, requiredVersion: '^18.0.0' },
      },
    }),
    new HtmlWebpackPlugin({
      template: './public/index.html',
      scriptLoading: 'module',
    }),
  ],
  devServer: {
    port: port,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'X-Requested-With, content-type, Authorization, idempotency-key',
    },
  },
};
```

### 4.2 Punto de Montaje (`src/mount.tsx`)
```typescript
if (typeof window !== 'undefined' && !(window as any).process) {
  (window as any).process = { env: { NODE_ENV: 'production' } };
}

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

interface MountProps {
  idGeriatra?: string;
  idPaciente?: string;
  token?: string;
}

const rootsMap = new WeakMap<HTMLElement, ReactDOM.Root>();

export const mount = (element: HTMLElement, props: MountProps = {}) => {
  const root = ReactDOM.createRoot(element);
  rootsMap.set(element, root);
  root.render(
    <React.StrictMode>
      <App {...props} />
    </React.StrictMode>
  );

  return () => {
    root.unmount();
    rootsMap.delete(element);
  };
};

export const unmount = (element: HTMLElement) => {
  const root = rootsMap.get(element);
  if (root) {
    root.unmount();
    rootsMap.delete(element);
  }
};
```

### 4.3 Servidor de Producción Nginx (`Dockerfile`)
El contenedor Nginx debe declarar explícitamente los tipos MIME y deshabilitar caché para `remoteEntry.js`:

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html

RUN echo 'server { \
    listen 420X; \
    include /etc/nginx/mime.types; \
    types { \
        application/javascript js mjs; \
    } \
    location / { \
        root /usr/share/nginx/html; \
        index index.html index.htm; \
        try_files $uri $uri/ /index.html; \
        add_header Access-Control-Allow-Origin *; \
        add_header Access-Control-Allow-Methods "GET, POST, OPTIONS"; \
        add_header Access-Control-Allow-Headers "Content-Type, Authorization, idempotency-key"; \
        add_header Cache-Control "no-store, no-cache, must-revalidate"; \
    } \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 420X
CMD ["nginx", "-g", "daemon off;"]
```

---

## 5. Checklist de Integración en el Ecosistema Base

Cuando crees un nuevo test, debes realizar estas 5 conexiones en `tests-geriatricos-microservicios`:

### Paso 1: Registrar en el Gateway (`backend/gateway/app/config.py`)
1. Agregar el puerto en `PUERTOS_SERVICIOS`:
   ```python
   '<nombre-test>': 800X,
   ```
2. Agregar las rutas del microservicio en `RUTAS_SERVICIOS`:
   ```python
   '<nombre-test>': {
       'preview': '/api/<nombre-test>/preview',
       'enqueue': '/api/<nombre-test>/enqueue',
       'track': '/api/<nombre-test>/track/{operation_id}',
       'detalle': '/api/<nombre-test>/{idTest}',
       'historial': '/api/<nombre-test>/pacientes/{idPaciente}/historial',
   },
   ```

### Paso 2: Registrar en el Script de Acceso (`backend/scripts/abrir_test.py`)
Agregar el slug al listado `TESTS`:
```python
TESTS = ("katz", "lawton", "sppb", "minicog", "barreras-entorno", "<nombre-test>")
```

### Paso 3: Registrar en el Manifiesto del Shell (`frontends/shell/src/assets/module-federation.manifest.json`)
```json
{
    "mf<NombreTestCamelCase>": "http://localhost:420X/remoteEntry.js"
}
```

### Paso 4: Crear el Wrapper y Ruta en el Shell Angular
1. Crear `frontends/shell/src/app/<nombre-test>-wrapper/<nombre-test>-wrapper.component.ts`:
   ```typescript
   import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
   import { ActivatedRoute } from '@angular/router';
   import { loadRemoteModule } from '@angular-architects/module-federation';
   import { AuthService } from '../auth/auth.service';

   if (typeof window !== 'undefined') {
     (window as any).process = (window as any).process || { env: { NODE_ENV: 'production' } };
     (globalThis as any).process = (globalThis as any).process || (window as any).process;
   }

   @Component({
     selector: 'app-<nombre-test>-wrapper',
     standalone: true,
     template: '<div #reactRoot class="w-full min-h-screen"></div>',
   })
   export class <NombreTest>WrapperComponent implements OnInit, OnDestroy {
     @ViewChild('reactRoot', { static: true }) reactRoot!: ElementRef<HTMLDivElement>;
     private cleanup?: () => void;

     constructor(private route: ActivatedRoute, private authService: AuthService) {}

     async ngOnInit(): Promise<void> {
       const idGeriatra = this.route.snapshot.paramMap.get('idGeriatra') || '';
       const idPaciente = this.route.snapshot.paramMap.get('idPaciente') || '';
       const token = this.authService.tokenParaApi() || '';

       try {
         const module = await loadRemoteModule({
           type: 'module',
           remoteEntry: 'http://localhost:420X/remoteEntry.js',
           exposedModule: './mount',
         });
         if (module && typeof module.mount === 'function') {
           this.cleanup = module.mount(this.reactRoot.nativeElement, { idGeriatra, idPaciente, token });
         }
       } catch (err) {
         console.error('Error cargando mf<NombreTest>:', err);
       }
     }

     ngOnDestroy(): void {
       if (this.cleanup) this.cleanup();
     }
   }
   ```
2. Registrar la ruta protegida en `frontends/shell/src/app/app-routing.module.ts`:
   ```typescript
   {
     path: '<nombre-test>',
     canMatch: [sesionActiva],
     canActivateChild: [coincideConLaSesion],
     children: [
       {
         path: 'form/:idGeriatra/:idPaciente',
         component: <NombreTest>WrapperComponent,
       },
     ],
   },
   ```

### Paso 5: Agregar Botón en la Vista de Sesión (`frontends/shell/src/app/sesion/sesion.component.ts`)
Agregar a `ESCALAS_SOPORTADAS`:
```typescript
{
  nombre: '<Nombre Clínico del Test>',
  descripcion: '<Breve descripción clínica>',
  ruta: '<nombre-test>',
  disponible: true
}
```

---

## 6. Prompt para Dar Instrucciones al Agente de IA

Cuando vayas a solicitar el desarrollo de un nuevo test, puedes copiar y pegar la siguiente plantilla de prompt:

```markdown
Actúa como Arquitecto de Software y Desarrollador Full-Stack Senior en Spring Boot 3 y React.

### Objetivo:
Desarrollar el nuevo test geriátrico: [NOMBRE DEL TEST, ej. "SARC-F: Tamizaje de Sarcopenia"]
Sigue estrictamente la plantilla de arquitectura documentada en `PLANTILLA_NUEVO_TEST.md`.

### Parámetros asignados:
- Slug del test: `[ej. sarc-f]`
- Puerto Backend: `[ej. 8006]`
- Puerto Frontend: `[ej. 4207]`
- Nombre Base de Datos: `TestGeriatrico[NombreTest]`
- Cola RabbitMQ: `[ej. sarc_f.create.v1]`

### Ubicación:
Crea todo dentro de una nueva carpeta:
`tests-geriatricos-sergio-jovany/[slug-test]/`
  ├── `ms-[slug-test]/`
  └── `mf-[slug-test]/`

### Requisitos clínicos específicos:
[Aquí describe las preguntas, secciones, valores numéricos y reglas de corte de la guía INGER].

### Pasos de entrega:
1. Microservicio en Spring Boot 3 (Java 21) con los 5 endpoints obligatorios (`/preview`, `/enqueue`, `/track`, `/{idTest}`, `/pacientes/{idPaciente}/historial`), validación Nimbus ES256 y migración Flyway.
2. Microfrontend en React 18 con Module Federation (`outputModule: true`, `library: { type: 'module' }`, polyfill de `process`) y componentes táctiles (48px tap targets).
3. Actualización de `docker-compose.yml`.
4. Integración completa en el ecosistema (`gateway`, `manifest.json`, `app-routing.module.ts`, `sesion.component.ts`).
5. Script de prueba E2E validando los 5 endpoints al 100%.
```
