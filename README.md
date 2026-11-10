# Tests Geriátricos - Ecosistema INGER

Repositorio de microservicios y microfrontends para instrumentos y pruebas geriátricas integradas en el ecosistema clínico INGER.

## 📁 Estructura del Proyecto (Organizada por Áreas Clínicas INGER)

El repositorio está clasificado en las 5 áreas clínicas oficiales de la Guía de Instrumentos de Evaluación Geriátrica Integral del INGER: **Afectivo**, **Nutricional**, **Entorno**, **Cognitivo** y **Funcionamiento**.

```text
tests-geriatricos-sergio-jovany/
├── microservicios/
│   ├── afectivo/                    # Área Afectiva
│   │   ├── gds15/                   # GDS-15 (Escala Geriátrica de Depresión de Yesavage)
│   │   │   ├── ms-gds15/            # Microservicio Spring Boot 3.4.x (Java 21, RabbitMQ, MySQL)
│   │   │   └── mf-gds15/            # Microfrontend React 18 + TS + Webpack 5 Module Federation (:4208)
│   │   └── cesd7/                   # CESD-7 (Escala de Depresión del Centro de Estudios Epidemiológicos)
│   │       ├── ms-cesd7/            # Microservicio Spring Boot 3.4.x (Java 21, RabbitMQ, MySQL :8008)
│   │       └── mf-cesd7/            # Microfrontend React 18 + TS + Webpack 5 Module Federation (:4209)
│   ├── nutricional/                 # Área Nutricional
│   │   └── mna/                     # MNA®-SF (Mini-Evaluación Nutricional)
│   │       ├── ms-mna/              # Microservicio Spring Boot 3.4.x (:8006)
│   │       └── mf-mna/              # Microfrontend React 18 + TS (:4207)
│   ├── entorno/                     # Área de Entorno
│   │   ├── barreras-entorno/        # Barreras del Entorno Físico y Movilidad
│   │   │   ├── ms-barreras-entorno/ # Microservicio Spring Boot 3.4.x (:8005)
│   │   │   └── mf-barreras-entorno/ # Microfrontend React 18 + TS (:4206)
│   │   └── maltrato/                # Escala Geriátrica de Maltrato (EGM)
│   │       ├── ms-maltrato/         # Microservicio Spring Boot 3.4.x (Java 21, RabbitMQ, MySQL :8009)
│   │       └── mf-maltrato/         # Microfrontend React 18 + TS + Webpack 5 Module Federation (:4210)
│   ├── cognitivo/                   # Área Cognitiva (Fluencia verbal, Mini-Cog, MMSE, MoCA)
│   ├── funcionamiento/              # Área de Funcionamiento (Katz, Lawton, SPPB, FRAIL, etc.)
│   └── mock-pacientes/              # API Mock de Pacientes para desarrollo (:8085)
├── tests/
│   ├── abrir_test.py / .ps1         # Script para abrir y probar microfrontends con token en navegador
│   ├── iniciar_todo.py / .ps1       # Script para inicializar y levantar todo el ecosistema clínico
│   ├── detener_todo.py / .ps1       # Script para detener los contenedores y servicios
│   ├── afectivo/
│   │   ├── gds15/                   # Pruebas funcionales, E2E y OWASP para GDS-15
│   │   └── cesd7/                   # Pruebas funcionales, E2E y OWASP para CESD-7
│   ├── nutricional/
│   │   └── mna/                     # Pruebas funcionales, E2E y OWASP para MNA
│   ├── entorno/
│   │   └── barreras-entorno/        # Pruebas E2E, OWASP y k6 para Barreras de Entorno
│   ├── cognitivo/
│   └── funcionamiento/
├── docker-compose.yml               # Orquestación de servicios organizada por áreas
└── PLANTILLA_NUEVO_TEST.md          # Guía y plantilla arquitectónica para crear nuevos tests geriátricos
```

## 🚀 Inicio Rápido

### 1. Iniciar Servicios Base
Para levantar los microservicios en Docker:
```bash
docker compose up -d
```

### 2. Microfrontends (React + Webpack Module Federation)
Para Barreras de Entorno:
```bash
cd microservicios/entorno/barreras-entorno/mf-barreras-entorno
npm install
npm start
```

Para MNA:
```bash
cd microservicios/nutricional/mna/mf-mna
npm install
npm start
```

Para GDS-15:
```bash
cd microservicios/afectivo/gds15/mf-gds15
npm install
npm start
```

Para CESD-7:
```bash
cd microservicios/afectivo/cesd7/mf-cesd7
npm install
npm start
```

### 3. Validación de Flujo Completo
Para ejecutar la prueba de extremo a extremo de los endpoints:
- Barreras de Entorno:
  ```bash
  python tests/entorno/barreras-entorno/probar_flujo_completo.py
  ```
- MNA:
  ```bash
  python tests/nutricional/mna/probar_flujo_mna.py
  ```
- GDS-15:
  ```bash
  python tests/afectivo/gds15/probar_flujo_gds15.py
  ```
- CESD-7:
  ```bash
  python tests/afectivo/cesd7/probar_flujo_cesd7.py
  ```
- Escala de Maltrato:
  ```bash
  python tests/entorno/maltrato/probar_flujo_maltrato.py
  ```

### 4. Abrir Test en Navegador
```bash
python tests/abrir_test.py G-010 P-001 gds15
# O con PowerShell:
# .\tests\abrir_test.ps1 G-010 P-001 gds15
```

## 📖 Documentación y Plantilla de Nuevos Tests
Consulta [PLANTILLA_NUEVO_TEST.md](PLANTILLA_NUEVO_TEST.md) para detalles sobre convenciones de nombres, puertos, variables de entorno, seguridad y arquitectura para futuros tests clínicos (SARC-F, MNA, Barthel, etc.).
