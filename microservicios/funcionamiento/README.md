# Área de Funcionamiento · Guía de Instrumentos de Evaluación Geriátrica Integral (INGER)

Esta carpeta está destinada a los microservicios y microfrontends del **Área de Funcionamiento**:

- **Actividades Básicas de la Vida Diaria (ABVD / Índice de Katz)**
- **Actividades Instrumentales de la Vida Diaria (AIVD / Índice de Lawton y Brody)**
- **Short Physical Performance Battery (SPPB / Batería Corta de Desempeño Físico)**
- **Cuestionario FRAIL** (Detección rápida de fragilidad)
- **Timed Up and Go (TUG / Prueba Cronometrada Levántate y Anda)**
- **Prueba del susurro** (Valoración de la agudeza auditiva)
- **Revisión de la medicación**
- **Velocidad de la marcha**
- **Valoración de la agudeza visual** (Peek Acuity, Carta de Snellen, Cartilla de bolsillo)
- **Escala de Braden** (Valoración del riesgo de úlceras por presión) [IMPLEMENTADO: `ms-braden` :8009 | `mf-braden` :4210]
- **Escala de Norton** (Riesgo de úlceras por presión)

### Instrumentos Implementados:
- **`braden/`**:
  - `ms-braden/` (Puerto 8009): Spring Boot 3.4.3, Java 21, MySQL `TestGeriatricoBraden`, RabbitMQ `braden.create.v1`, ES256 Nimbus, Máscara de bits (18 bits para 6 criterios), OWASP API Security Top 10.
  - `mf-braden/` (Puerto 4210): React 18, TypeScript, Tailwind CSS, Webpack 5 Module Federation (`mfBraden`), integración con Shell.

Cada nuevo instrumento debe seguir la estructura:
```text
microservicios/funcionamiento/<nombre-test>/
├── ms-<nombre-test>/   # Backend Spring Boot 3.4.x / Java 21
└── mf-<nombre-test>/   # Microfrontend React 18 + TS + Webpack 5 Module Federation
```

