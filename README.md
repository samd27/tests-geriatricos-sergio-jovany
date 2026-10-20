# Tests Geriátricos - Ecosistema INGER

Repositorio de microservicios y microfrontends para instrumentos y pruebas geriátricas integradas en el ecosistema clínico INGER.

## 📁 Estructura del Proyecto

```text
tests-geriatricos-sergio-jovany/
├── barreras-entorno/
│   ├── ms-barreras-entorno/     # Microservicio Spring Boot 3.4.x (Java 21, JPA/PostgreSQL, RabbitMQ, JWT ES256)
│   └── mf-barreras-entorno/     # Microfrontend React 18 + TS + Webpack 5 Module Federation
├── docker-compose.yml           # Orquestación de servicios (PostgreSQL, RabbitMQ, ms-barreras-entorno)
├── abrir_test.py                # Script para abrir y probar el microfrontend con token en el navegador
├── probar_flujo_completo.py     # Script de validación E2E para la cadena de 5 endpoints
├── integrar_en_ecosistema.ps1   # Script de integración automática con el ecosistema global
└── PLANTILLA_NUEVO_TEST.md      # Guía y plantilla arquitectónica para crear nuevos tests geriátricos
```

## 🚀 Inicio Rápido

### 1. Iniciar Servicios Base
Para levantar PostgreSQL, RabbitMQ y el microservicio `barreras-entorno`:
```bash
docker compose up -d
```

### 2. Microfrontend (React + Webpack Module Federation)
```bash
cd barreras-entorno/mf-barreras-entorno
npm install
npm start
```
El microfrontend queda disponible en `http://localhost:3006`.

### 3. Validación de Flujo Completo
Para ejecutar la prueba de extremo a extremo de los endpoints (preview, enqueue, track, persistencia e historial):
```bash
python probar_flujo_completo.py
```

### 4. Abrir Test en Navegador
```bash
python abrir_test.py G-010 P-001
```

## 📖 Documentación y Plantilla de Nuevos Tests
Consulta [PLANTILLA_NUEVO_TEST.md](PLANTILLA_NUEVO_TEST.md) para detalles sobre convenciones de nombres, puertos, variables de entorno, seguridad y arquitectura para futuros tests clínicos (SARC-F, MNA, Barthel, etc.).
