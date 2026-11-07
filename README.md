# Tests Geriátricos - Ecosistema INGER

Repositorio de microservicios y microfrontends para instrumentos y pruebas geriátricas integradas en el ecosistema clínico INGER.

## 📁 Estructura del Proyecto

```text
tests-geriatricos-sergio-jovany/
├── microservicios/
│   ├── barreras-entorno/
│   │   ├── ms-barreras-entorno/     # Microservicio Spring Boot 3.4.x (Java 21, JPA/MySQL, RabbitMQ, JWT ES256)
│   │   └── mf-barreras-entorno/     # Microfrontend React 18 + TS + Webpack 5 Module Federation
│   ├── gds15/
│   │   ├── ms-gds15/                # Microservicio Spring Boot 3.4.x (GDS-15)
│   │   └── mf-gds15/                # Microfrontend React 18 + TS + Webpack 5 Module Federation
│   ├── mna/
│   │   ├── ms-mna/                  # Microservicio Spring Boot 3.4.x (MNA®-SF)
│   │   └── mf-mna/                  # Microfrontend React 18 + TS + Webpack 5 Module Federation
│   └── mock-pacientes/              # API Mock de Pacientes para desarrollo
├── tests/
│   ├── abrir_test.py / .ps1         # Script para abrir y probar microfrontends con token en navegador
│   ├── iniciar_todo.py / .ps1       # Script para inicializar y levantar todo el ecosistema clínico
│   ├── detener_todo.py / .ps1       # Script para detener los contenedores y servicios
│   ├── barreras-entorno/
│   │   ├── probar_flujo_completo.py # Script de validación E2E para la cadena de 5 endpoints
│   │   ├── test_api_security_owasp.py # Suite de seguridad OWASP API Security
│   │   ├── ejecutar_k6.ps1          # Ejecutor de pruebas de carga k6
│   │   └── k6/                      # Scripts k6 de estrés y humo
│   ├── gds15/
│   │   ├── auditoria_completa_gds15.py # Auditoría integral funcional de GDS-15
│   │   ├── probar_flujo_gds15.py    # Validación de flujo E2E
│   │   └── test_gds15_owasp.py      # Verificación de seguridad OWASP
│   └── mna/
│       ├── probar_flujo_mna.py      # Script de validación E2E para MNA
│       └── test_mna_owasp.py        # Suite de seguridad OWASP API Security para MNA
├── docker-compose.yml               # Orquestación de servicios (ms-barreras-entorno, ms-mna, ms-gds15, etc.)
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
cd microservicios/barreras-entorno/mf-barreras-entorno
npm install
npm start
```

Para MNA:
```bash
cd microservicios/mna/mf-mna
npm install
npm start
```

### 3. Validación de Flujo Completo
Para ejecutar la prueba de extremo a extremo de los endpoints:
- Barreras de Entorno:
  ```bash
  python tests/barreras-entorno/probar_flujo_completo.py
  ```
- MNA:
  ```bash
  python tests/mna/probar_flujo_mna.py
  ```

### 4. Abrir Test en Navegador
```bash
python tests/abrir_test.py G-010 P-001 gds15
# O con PowerShell:
# .\tests\abrir_test.ps1 G-010 P-001 gds15
```

## 📖 Documentación y Plantilla de Nuevos Tests
Consulta [PLANTILLA_NUEVO_TEST.md](PLANTILLA_NUEVO_TEST.md) para detalles sobre convenciones de nombres, puertos, variables de entorno, seguridad y arquitectura para futuros tests clínicos (SARC-F, MNA, Barthel, etc.).
