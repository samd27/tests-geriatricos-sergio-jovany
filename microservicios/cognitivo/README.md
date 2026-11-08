# Área Cognitiva · Guía de Instrumentos de Evaluación Geriátrica Integral (INGER)

Esta carpeta está destinada a los microservicios y microfrontends del **Área Cognitiva**:

- **Fluencia verbal semántica (animales)**
- **Mini-Cog™** (Cribado rápido de deterioro cognitivo)
- **Mini-Mental State Examination (MMSE)** (Mini-Examen del Estado Mental de Folstein / Reyes de Beaman)
- **Montreal Cognitive Assessment (MoCA®)** (Evaluación Cognitiva de Montreal)

Cada nuevo instrumento debe seguir la estructura:
```text
microservicios/cognitivo/<nombre-test>/
├── ms-<nombre-test>/   # Backend Spring Boot 3.4.x / Java 21
└── mf-<nombre-test>/   # Microfrontend React 18 + TS + Webpack 5 Module Federation
```

