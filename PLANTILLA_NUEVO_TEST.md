# Guía y Plantilla de Arquitectura: Creación de Nuevos Tests Geriátricos

Este documento define la estructura estándar, convenciones de nombres, configuraciones críticas, **requisitos innegociables de seguridad (OWASP API Security Top 10)** y pasos de integración para replicar con exactitud el patrón de arquitectura en futuros tests geriátricos (como SARC-F, MNA, Barthel, etc.) dentro del ecosistema INGER.

---

## 1. Estructura de Directorios

Cada nuevo test geriátrico se organiza dentro del área clínica correspondiente (`microservicios/<area>/<nombre-test>/`), y sus suites de prueba automatizadas en `tests/<area>/<nombre-test>/`:

Las 5 áreas clínicas oficiales del INGER son:
- `afectivo/`: GDS-15, CESD-7.
- `nutricional/`: MNA-SF, MUST, SARC-F.
- `entorno/`: Barreras del Entorno Físico y Movilidad, Maltrato, OARS.
- `cognitivo/`: Fluencia verbal, Mini-Cog, MMSE, MoCA.
- `funcionamiento/`: ABVD (Katz), AIVD (Lawton), SPPB, FRAIL, Timed Up and Go, Agudeza visual/auditiva, Braden, Norton.

```text
tests-geriatricos-sergio-jovany/
├── componentes-base/                 # REPOSITORIO CANÓNICO: Componentes frontend base de uso obligatorio
│   ├── README.md                     # Guía y checklist de las 15 reglas anti-discrepancia
│   ├── HeaderEvaluacion.tsx          # Top Bar fija institucional + Sub-cabecera del test
│   ├── BottomActionBar.tsx           # Barra fija inferior de acciones con progreso integrado
│   ├── CriterioCard.tsx              # Tarjeta de reactivo con diseño y paleta oficial
│   ├── ResumenModal.tsx              # Modal de guardado y resultado clínico normalizado
│   ├── HistorialView.tsx             # Vista de historial longitudinal y modal de detalle histórico
│   ├── pacienteService.ts            # Servicio cliente para precargar datos demográficos (nombre, edad)
│   └── types.base.ts                 # Interfaces TypeScript base compartidas
│
├── microservicios/
│   └── <area>/                       # afectivo | nutricional | entorno | cognitivo | funcionamiento
│       └── <nombre-test>/
│           ├── ms-<nombre-test>/     # Backend: Spring Boot 3.4.x + Java 21
│       │   ├── pom.xml
│       │   ├── Dockerfile
│       │   └── src/
│       │       ├── main/
│       │       │   ├── java/com/inger/geriatria/<subpaquete>/
│       │       │   │   ├── config/          # SecurityConfig, RabbitMQConfig
│       │       │   │   ├── controller/      # RestController con validaciones OWASP
│       │       │   │   ├── domain/          # Calculator, Validator, Enums
│       │       │   │   ├── dto/             # Records inmutables (request y response)
│       │       │   │   ├── entity/          # TestEntity, RespuestaEntity, InboxEventEntity
│       │       │   │   ├── repository/      # Consultas con aislamiento multi-tenant
│       │       │   │   └── service/         # Lógica, Producer RabbitMQ, Consumer Worker
│       │       │   └── resources/
│       │       │       ├── application.yml  # Configuración segura y puertos
│       │       │       └── db/migration/V1__crear_esquema_<nombre_test>.sql
│       │       └── test/
│       │           └── java/com/inger/geriatria/<subpaquete>/
│       │               └── security/        # Tests unitarios de seguridad obligatorios
│       │
│       └── mf-<nombre-test>/         # Frontend: React 18 + TS + Webpack 5 Module Federation
│           ├── package.json
│           ├── webpack.config.js
│           ├── Dockerfile            # Nginx con cabeceras seguras y MIME types
│           ├── tailwind.config.js
│           └── src/
│               ├── index.ts
│               ├── bootstrap.tsx
│               ├── mount.tsx         # Punto de anclaje para el Shell Angular
│               ├── App.tsx
│               ├── components/
│               └── types/
│
├── tests/
│   ├── abrir_test.py / .ps1      # Acceso rápido en navegador
│   ├── iniciar_todo.py / .ps1    # Inicializador del ecosistema completo
│   ├── detener_todo.py / .ps1    # Detiene el ecosistema completo
│   └── <nombre-test>/
│       ├── probar_flujo_<nombre_test>.py # Plantilla de validación E2E de los 5 endpoints
│       └── test_<nombre_test>_owasp.py   # Suite automatizada de verificación OWASP API Security
│
└── docker-compose.yml            # Orquestador con los servicios de cada test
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

### 3.2 Contrato de los 5 Endpoints Obligatorios
El controlador REST (`ms-<nombre-test>`) expone exactamente el siguiente conjunto estandarizado de endpoints:

1. **`POST /api/<nombre-test>/enqueue` (Encolado asíncrono con análisis inmediato):**
   - Valida la idempotencia (`X-Operation-Id` o cabecera `idempotency-key`).
   - Ejecuta el cálculo clínico e interpretación directamente en memoria (`calculator.calcular(...)`).
   - Persiste el evento en la tabla `inbox_event` en estado `received`.
   - Publica a RabbitMQ tras confirmación transaccional (`afterCommit`).
   - Retorna **HTTP 202 Accepted** con el identificador `operation_id` y el objeto `analisis` (`PreviewResponseDTO`) incluido directamente en el cuerpo (`OperationResponseDTO`).
   - *Nota de arquitectura:* Al retornar el análisis clínico de inmediato en `/enqueue`, se elimina un viaje de red redundante hacia un endpoint `/preview` previo, agilizando el flujo del usuario. Si un cliente antiguo o interfaz requiere exclusivamente previsualizar en memoria sin persistir, puede conservarse `POST /preview` como cálculo complementario.

2. **`GET /api/<nombre-test>/track/{operation_id}` (Rastreo de estado asíncrono):**
   - Consulta el estado en `inbox_event` (`received`, `processing`, `done`, `failed`).
   - Cuando el estado es `done`, expone el campo `idTest` generado por la base de datos.
   - Aplica validación estricta de propiedad contra BOLA (solo el usuario o paciente creador pueden consultar su estado).

3. **`GET /api/<nombre-test>/{idTest}` (Detalle completo del test):**
   - Recupera la evaluación guardada, métricas clínicas, interpretación y reconstrucción de las respuestas individuales (decodificadas desde la máscara de bits y notas JSON).
   - Valida pertenencia del test al paciente o al profesional médico asignado (anti-IDOR).

4. **`GET /api/<nombre-test>/paciente/{idPaciente}/historial` y `/pacientes/{idPaciente}/historial` (Historial cronológico):**
   - Lista las evaluaciones históricas del paciente ordenadas descendentemente por fecha (`fechaCreacion DESC, idTest DESC`).
   - Admite mapeo dual para compatibilidad con el Gateway y frontend (`/paciente/` y `/pacientes/`).
   - Paginación acotada contra DoS con `MAX_PAGE_SIZE = 100` (`page`, `size`).
   - Valida que el token autorice el acceso al `idPaciente` indicado (anti-BOLA).

5. **`GET /api/<nombre-test>/paciente/{idPaciente}/info` y `/pacientes/{idPaciente}/info` (Metadatos y estado local del paciente):**
   - Resuelve el identificador autonumérico local del paciente (`idPacienteLocal`) a partir de su UID global (`uidPaciente`).
   - Informa si el paciente ya cuenta con evaluaciones previas (`tieneHistorial: boolean`) y el conteo total acumulado (`totalTests: long`).
   - Admite mapeo dual (`/paciente/` y `/pacientes/`).
   - Valida autorización en token (anti-BOLA).

### 3.3 Optimización de Almacenamiento: Máscara de Bits y Tabla Pacientes
Para garantizar alta escalabilidad y evitar la sobrecarga de tablas N:1 de respuestas:
1. **Entidad y Tabla `pacientes`:**
   Mapea el identificador global (`uid_paciente` tipo `VARCHAR(64) UNIQUE`, ej. `P-001`) a un identificador autonumérico secuencial (`id_paciente_local BIGINT AUTO_INCREMENT`), optimizando las búsquedas e índices relacionales.
2. **Máscara de Bits (`respuestas_binarias BIGINT`):**
   Almacena hasta 64 respuestas booleanas o dicotómicas en un solo campo numérico de 64 bits utilizando operaciones a nivel de bit (`1L << ordinal`), reduciendo en más del 90% el espacio de almacenamiento.
3. **Notas Clínicas en JSON (`notas_respuestas TEXT`):**
   Las observaciones o textos libres de preguntas específicas se almacenan serializadas en JSON (`{"SECCION_KEY": "Observación clínica"}`) en la misma fila del test, evitando tablas hijas innecesarias.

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

### 3.5 Estructura Obligatoria de Base de Datos: `numero_evaluacion` y `folio` (Regla 15)
Para evitar confusiones en el número de test de cada paciente y asegurar trazabilidad clínica cruzada, **todo nuevo microservicio debe incluir `numero_evaluacion` y `folio`** en sus tablas y lógica de persistencia:

1. **Campos en la tabla del test (`test_<nombre>`) y en `inbox_events`:**
   ```sql
   -- En la tabla principal test_<nombre>:
   numero_evaluacion INT NOT NULL DEFAULT 1 COMMENT 'Número correlativo de evaluación por paciente (1, 2, 3...)',
   folio VARCHAR(32) DEFAULT NULL COMMENT 'Folio clínico compuesto (ej. BRAD-0001, NORT-0001)',

   UNIQUE INDEX uq_test_<nombre>_folio (folio),
   INDEX idx_<nombre>_paciente_eval (uid_paciente, numero_evaluacion);

   -- En inbox_events:
   folio VARCHAR(32) DEFAULT NULL,
   numero_evaluacion INT DEFAULT NULL;
   ```

2. **Cálculo en Backend (`<Nombre>Service` / Consumer Worker):**
   ```java
   // Consulta del número correlativo específico para este paciente:
   int numeroEvaluacion = testRepository.findMaxNumeroEvaluacionByUidPaciente(request.idPaciente())
           .orElse(0) + 1;
   testEntity.setNumeroEvaluacion(numeroEvaluacion);

   // Persistencia inicial para obtener idTest y generación de folio formal:
   testEntity = testRepository.saveAndFlush(testEntity);
   String folio = String.format("<SIGLAS>-%04d", testEntity.getIdTest());
   testEntity.setFolio(folio);
   testRepository.save(testEntity);

   // Actualización de inbox_events:
   inbox.setIdTest(testEntity.getIdTest());
   inbox.setFolio(folio);
   inbox.setNumeroEvaluacion(numeroEvaluacion);
   inbox.setEstado("done");
   inboxEventRepository.saveAndFlush(inbox);
   ```

3. **Exposición en DTOs:**
   - `OperationStatusResponseDTO`: incluye `idTest`, `folio` y `numeroEvaluacion`.
   - `HistorialItemDTO`: incluye `idTest`, `folio` y `numeroEvaluacion`.
   - `TestDetalleResponseDTO`: incluye `idTest`, `folio` y `numeroEvaluacion`.

---

## 4. Estándar de Seguridad Obligatorio (OWASP API Security Top 10)

Cada microservicio maneja datos sensibles de salud geriátrica. Es **estrictamente obligatorio** aplicar los siguientes controles para mitigar las vulnerabilidades del OWASP API Security Top 10 (2023) y no repetir fallos de aislamiento o autenticación.

### 4.1 Matriz de Seguridad y Reglas de Mitigación

| Vulnerabilidad OWASP | Riesgo Clínico / Técnico | Regla de Implementación Obligatoria |
| :--- | :--- | :--- |
| **API1:2023 - BOLA / IDOR** | Un usuario o paciente consulta historiales, tests o estados de operaciones de otro paciente manipulando IDs en la URL. | 1. En `/historial` e `/info`: Comprobar que el claim `pac` del token coincida con `{idPaciente}` de la URL.<br>2. En `/track/{operation_id}`: `inbox_event` registra `id_usuario` e `id_paciente`. Solo el creador o el titular pueden consultar el estado (HTTP 403 si no coincide).<br>3. En `/{idTest}`: Consultar mediante `findByIdTestAndIdPaciente` o `findByIdTestAndIdGeriatra`. Jamás usar `findById(idTest)` abierto. |
| **API2:2023 - Broken Authentication** | Tokens falsificados, expirados o sin validar audiencia/emisor; acceso anónimo a rutas clínicas. | Decodificador JWT con Nimbus usando curva elíptica **ES256**, validando obligatoriamente `iss` (`tests-geriatricos-auth`) y `aud` (`tests-geriatricos-api`). Sesión 100% `STATELESS`. Solo `/actuator/health` e `/info` son públicos. |
| **API3:2023 - Broken Object Property (Mass Assignment)** | Inyección de campos como `idTest`, `estado`, o flags administrativas en el body de creación. | Usar **Java Records inmutables** en los Request DTOs. Jamás exponer Entidades JPA directamente en controladores ni aceptar identificadores autogenerados en peticiones POST. |
| **API4:2023 - Unrestricted Resource Consumption (DoS)** | Consultas masivas (`size=999999`) que saturan la memoria del microservicio o textos gigantes que desbordan la BD. | 1. Acotar la paginación con `MAX_PAGE_SIZE = 100` mediante `Math.min(size, MAX_PAGE_SIZE)`.<br>2. Anotaciones Jakarta `@Size(max=255)` en campos de texto y `@Size(min=1, max=20)` en identificadores.<br>3. Expresión regular `^[a-zA-Z0-9_-]{1,64}$` en `operation_id` y cabeceras de correlación. |
| **API5:2023 - Broken Function Level Authorization (BFLA)** | Pacientes con credenciales legítimas intentando registrar (`/enqueue`) evaluaciones médicas. | Método de guarda `validarRolEvaluador(jwt)`: Rechazar categóricamente con **HTTP 403 Forbidden** a usuarios con rol o prefijo de paciente (`P-`) en operaciones de registro. Solo permitir roles `GERIATRA`, `MEDICO`, `ADMIN` o prefijos `G-`, `MED-`, `DOC-`. |
| **API7:2023 - Server-Side Request Forgery (SSRF) & Inyecciones** | Cadenas con URLs locales (ej. metadata AWS/Docker) o inyección SQL en parámetros de búsqueda. | Consultas parametrizadas con Spring Data JPA. Tratar cualquier campo de texto libre estrictamente como texto plano sanitizado, sin resolución DNS ni peticiones de red salientes. |
| **API8:2023 - Security Misconfiguration** | Cabeceras permisivas (`Access-Control-Allow-Origin: *` con credenciales), Clickjacking, o fugas de stack traces en HTTP 500. | CORS estricto limitado a patrones de origen conocidos. Cabeceras `X-Content-Type-Options: nosniff` y `X-Frame-Options: DENY`. Manejador global `@ExceptionHandler` que enmascara fallos no controlados sin exponer detalles de la base de datos ni stack traces. |
| **API9:2023 - Improper Inventory Management** | Exposición indebida de endpoints de diagnóstico con información de memoria, variables de entorno o beans. | Configurar `management.endpoints.web.exposure.include: health,info`. Endpoints sensibles como `/actuator/env`, `/heapdump` y `/beans` deben permanecer deshabilitados y ocultos. |
| **API10:2023 - Unsafe Consumption of Asynchronous Queues** | Procesamiento duplicado de mensajes, mensajes venenosos que saturan RabbitMQ o publicaciones fallidas. | 1. Idempotencia estricta por `operation_id` en tabla `inbox_event`.<br>2. Publicación atómica tras confirmación transaccional (`afterCommit`).<br>3. Política de reintentos acotada (máximo 3 intentos con backoff) y `default-requeue-rejected: false` para evitar bucles infinitos. |

---

### 4.2 Configuración Completa de Spring Security (`SecurityConfig.java`)

```java
package com.inger.geriatria.<subpaquete>.config;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.proc.SecurityContext;
import com.nimbusds.jose.proc.SingleKeyJWSKeySelector;
import com.nimbusds.jwt.proc.DefaultJWTProcessor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.File;
import java.nio.file.Files;
import java.security.KeyFactory;
import java.security.interfaces.ECPublicKey;
import java.security.spec.X509EncodedKeySpec;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collection;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    @Value("${app.jwt.public-key-path:/run/secrets/public/jwt_public.pem}")
    private String publicKeyPath;

    @Value("${app.jwt.issuer:tests-geriatricos-auth}")
    private String expectedIssuer;

    @Value("${app.jwt.audience:tests-geriatricos-api}")
    private String expectedAudience;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(headers -> headers
                        .frameOptions(frame -> frame.deny())
                        .contentTypeOptions(content -> {})
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/actuator/health", "/actuator/info").permitAll()
                        .anyRequest().authenticated()
                )
                .oauth2ResourceServer(oauth2 -> oauth2.jwt(jwt -> jwt
                        .decoder(jwtDecoder())
                        .jwtAuthenticationConverter(jwtAuthenticationConverter())
                ));

        return http.build();
    }

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter defaultAuthoritiesConverter = new JwtGrantedAuthoritiesConverter();

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            Collection<GrantedAuthority> authorities = new ArrayList<>(defaultAuthoritiesConverter.convert(jwt));

            Object rolesClaim = jwt.getClaims().get("roles");
            if (rolesClaim instanceof List<?> list) {
                for (Object r : list) {
                    if (r != null) {
                        String role = r.toString().toUpperCase();
                        authorities.add(new SimpleGrantedAuthority(role.startsWith("ROLE_") ? role : "ROLE_" + role));
                    }
                }
            } else if (rolesClaim instanceof String str) {
                for (String r : str.split("[,\\s]+")) {
                    if (!r.isBlank()) {
                        String role = r.toUpperCase();
                        authorities.add(new SimpleGrantedAuthority(role.startsWith("ROLE_") ? role : "ROLE_" + role));
                    }
                }
            }

            String singleRole = jwt.getClaimAsString("role");
            if (singleRole != null && !singleRole.isBlank()) {
                String role = singleRole.toUpperCase();
                authorities.add(new SimpleGrantedAuthority(role.startsWith("ROLE_") ? role : "ROLE_" + role));
            }

            // Inferencia de roles por prefijo de identidad del sujeto
            String subject = jwt.getSubject();
            if (subject != null && subject.toUpperCase().startsWith("G-")) {
                authorities.add(new SimpleGrantedAuthority("ROLE_GERIATRA"));
            } else if (subject != null && subject.toUpperCase().startsWith("P-")) {
                authorities.add(new SimpleGrantedAuthority("ROLE_PACIENTE"));
            }

            return authorities;
        });

        return converter;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.of("http://localhost:*", "http://127.0.0.1:*"));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public JwtDecoder jwtDecoder() {
        try {
            File keyFile = new File(publicKeyPath);
            if (!keyFile.exists()) {
                keyFile = new File("../tests-geriatricos-microservicios/backend/secrets/public/jwt_public.pem");
            }

            if (keyFile.exists()) {
                String pem = Files.readString(keyFile.toPath())
                        .replace("-----BEGIN PUBLIC KEY-----", "")
                        .replace("-----END PUBLIC KEY-----", "")
                        .replaceAll("\\s+", "");
                byte[] encoded = Base64.getDecoder().decode(pem);
                KeyFactory keyFactory = KeyFactory.getInstance("EC");
                ECPublicKey publicKey = (ECPublicKey) keyFactory.generatePublic(new X509EncodedKeySpec(encoded));

                DefaultJWTProcessor<SecurityContext> jwtProcessor = new DefaultJWTProcessor<>();
                jwtProcessor.setJWSKeySelector(new SingleKeyJWSKeySelector<>(JWSAlgorithm.ES256, publicKey));

                NimbusJwtDecoder decoder = new NimbusJwtDecoder(jwtProcessor);

                OAuth2TokenValidator<Jwt> withIssuer = JwtValidators.createDefaultWithIssuer(expectedIssuer);
                OAuth2TokenValidator<Jwt> withAudience = new JwtClaimValidator<List<String>>(
                        JwtClaimNames.AUD,
                        aud -> aud != null && aud.contains(expectedAudience)
                );
                decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(withIssuer, withAudience));

                return decoder;
            }
        } catch (Exception e) {
            // Permitir arranque condicional en tests
        }

        return token -> {
            throw new org.springframework.security.oauth2.jwt.JwtException("Llave publica ES256 no encontrada en " + publicKeyPath);
        };
    }
}
```

---

### 4.3 Métodos de Validación de Seguridad en el Controlador REST

El controlador REST del microservicio debe incorporar los siguientes métodos de comprobación y gestión de excepciones:

```java
private static final java.util.regex.Pattern OPERATION_ID_PATTERN = java.util.regex.Pattern.compile("^[a-zA-Z0-9_-]{1,64}$");

// API5:2023 - BFLA: Rechaza a pacientes en operaciones de registro clínico (/enqueue)
private void validarRolEvaluador(Jwt jwt) {
    if (jwt != null) {
        String subject = jwt.getSubject();
        List<String> roles = extraerRoles(jwt);

        boolean esGeriatraOAdmin = roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO") ||
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN")
        );

        boolean tienePrefijoGeriatra = subject != null && (
                subject.toUpperCase().startsWith("G-") ||
                subject.toUpperCase().startsWith("MED-") ||
                subject.toUpperCase().startsWith("DOC-")
        );

        boolean esPaciente = (subject != null && subject.toUpperCase().startsWith("P-")) ||
                roles.stream().anyMatch(r -> r.equalsIgnoreCase("PACIENTE") || r.equalsIgnoreCase("ROLE_PACIENTE"));

        if (esPaciente && !esGeriatraOAdmin) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Los pacientes no están autorizados para registrar evaluaciones clínicas"
            );
        }

        if (!tienePrefijoGeriatra && !esGeriatraOAdmin && (subject == null || subject.isBlank())) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Identidad de evaluador inválida para registrar evaluaciones"
            );
        }
    }
}

// API1:2023 - BOLA: Asegura que el llamante solo acceda al paciente autorizado en su token
private void validarPacienteConToken(String idPaciente, Jwt jwt) {
    if (jwt == null) return;

    String tokenPaciente = jwt.getClaimAsString("pac");
    String subject = jwt.getSubject();
    List<String> roles = extraerRoles(jwt);

    // 1. Si el token está delimitado con el claim "pac", debe coincidir exactamente
    if (tokenPaciente != null && !tokenPaciente.isBlank() && !tokenPaciente.equalsIgnoreCase(idPaciente)) {
        throw new org.springframework.security.access.AccessDeniedException(
                "El token no autoriza al paciente indicado: " + idPaciente
        );
    }

    // 2. Si el llamante tiene identidad de paciente, no puede acceder a otros pacientes
    boolean esPaciente = (subject != null && subject.toUpperCase().startsWith("P-")) ||
            roles.stream().anyMatch(r -> r.equalsIgnoreCase("PACIENTE") || r.equalsIgnoreCase("ROLE_PACIENTE"));

    if (esPaciente) {
        String idPacienteToken = (tokenPaciente != null && !tokenPaciente.isBlank()) ? tokenPaciente : subject;
        if (idPacienteToken != null && !idPacienteToken.equalsIgnoreCase(idPaciente)) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Acceso denegado: un paciente solo puede consultar o gestionar su propia información"
            );
        }
    }
}

// API8:2023 - Manejo seguro de errores sin fugar información interna ni stack traces
@ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
public ResponseEntity<Map<String, String>> handleAccessDenied(org.springframework.security.access.AccessDeniedException e) {
    return ResponseEntity.status(HttpStatus.FORBIDDEN)
            .body(Map.of("error", "Acceso denegado", "message", e.getMessage()));
}

@ExceptionHandler(Exception.class)
public ResponseEntity<Map<String, String>> handleGeneralException(Exception e) {
    log.error("Error interno no controlado en controlador REST: {}", e.getMessage(), e);
    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(Map.of(
                    "error", "Error interno del servidor",
                    "message", "Ocurrió un error inesperado al procesar la solicitud. Por favor contacte al administrador."
            ));
}
```

---

### 4.4 Aislamiento Multi-Tenant en Consultas de Datos (Anti-BOLA en Servicio y Repositorio)

En la capa de persistencia (`Service` y `Repository`), **jamás** se debe buscar una entidad clínica solo por su `idTest`:

```java
// Repositorio JPA: Consultas acotadas por identidad
@Repository
public interface TestRepository extends JpaRepository<TestEntity, Long> {
    Optional<TestEntity> findByIdTestAndIdPaciente(Long idTest, String idPaciente);
    Optional<TestEntity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);
    Page<TestEntity> findByIdPacienteOrderByFechaCreacionDescIdTestDesc(String idPaciente, Pageable pageable);
}
```

Y en el servicio, la validación de propiedad en el seguimiento asíncrono (`/track/{operation_id}`):

```java
public TrackResponseDTO track(String idOperacion, String callerSubject, String callerPaciente) {
    return inboxEventRepository.findByIdOperacion(idOperacion)
            .map(inbox -> {
                validarAccesoOperacion(inbox, callerSubject, callerPaciente);
                return new TrackResponseDTO(inbox.getEstado(), inbox.getError(), inbox.getIdOperacion(), inbox.getIdTest());
            })
            .orElse(new TrackResponseDTO("received", null, idOperacion, null));
}

private void validarAccesoOperacion(InboxEventEntity inbox, String callerSubject, String callerPaciente) {
    boolean tieneUsuario = inbox.getIdUsuario() != null && !inbox.getIdUsuario().isBlank();
    boolean tienePaciente = inbox.getIdPaciente() != null && !inbox.getIdPaciente().isBlank();

    if (!tieneUsuario && !tienePaciente) return; // Compatibilidad con eventos históricos

    boolean coincideUsuario = callerSubject != null && tieneUsuario && callerSubject.equalsIgnoreCase(inbox.getIdUsuario());
    boolean coincidePaciente = tienePaciente && (
            (callerPaciente != null && callerPaciente.equalsIgnoreCase(inbox.getIdPaciente())) ||
            (callerSubject != null && callerSubject.equalsIgnoreCase(inbox.getIdPaciente()))
    );

    if (!coincideUsuario && !coincidePaciente) {
        throw new AccessDeniedException("No tiene autorización para consultar el estado de la operación: " + inbox.getIdOperacion());
    }
}
```

---

### 4.5 Protección Anti-DoS y Límites de Consumo (`MAX_PAGE_SIZE`)

```java
public static final int MAX_PAGE_SIZE = 100;

public List<HistorialItemDTO> obtenerHistorial(String idPaciente, int page, int size) {
    int pageIndex = Math.max(0, page - 1);
    int pageSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE); // Previene DoS por size descomunal
    PageRequest pageRequest = PageRequest.of(pageIndex, pageSize);
    Page<TestEntity> tests = testRepository.findByIdPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente, pageRequest);
    return tests.getContent().stream().map(this::toHistorialItemDTO).toList();
}
```

---

### 4.6 DTOs Inmutables y Validación Estricta con Jakarta

```java
public record TestRequestDTO(
        @NotBlank(message = "El campo 'idPaciente' es obligatorio")
        @Size(min = 1, max = 20, message = "idPaciente debe tener entre 1 y 20 caracteres")
        String idPaciente,

        @NotNull(message = "El campo 'fechaCreacion' es obligatorio")
        LocalDate fechaCreacion,

        @Size(max = 255, message = "El campo de observaciones no puede exceder 255 caracteres")
        String observaciones,

        @NotEmpty(message = "La lista de respuestas no puede estar vacía")
        @Valid
        List<RespuestaItemDTO> respuestas
) {}
```

---

### 4.7 Configuración Segura de Actuator (`application.yml`)

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,info  # Solo exponer endpoints inocuos
  endpoint:
    health:
      show-details: when-authorized
```

---

## 5. Frontend: React 18 + Module Federation (`mf-<nombre-test>`)

### 5.1 Buenas Prácticas de Seguridad en el Frontend
1. **Manejo de Tokens en Memoria:** El token JWT se recibe mediante las props del componente `mount({ idGeriatra, idPaciente, token })` provisto por el Shell Angular (`AuthService`). **Nunca** almacenes el token JWT en `localStorage` o `sessionStorage` sin cifrar, ni lo expongas en los parámetros de la URL del navegador.
2. **Sanitización de Salidas:** En React, renderiza texto utilizando JSX estándar (`<span>{item.texto}</span>`). Está terminantemente prohibido usar `dangerouslySetInnerHTML` con datos provistos por el usuario o respuestas de la API.
3. **Cabeceras HTTP en Nginx:** Configurar en el contenedor Nginx cabeceras para prevenir caching de credenciales y tipos MIME estrictos.

### 5.2 Configuración de Webpack 5 (`webpack.config.js`)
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
      'Access-Control-Allow-Headers': 'X-Requested-With, content-type, Authorization, idempotency-key, X-Operation-Id',
    },
  },
};
```

### 5.3 Punto de Montaje (`src/mount.tsx`)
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

### 5.4 Servidor de Producción Nginx (`Dockerfile`)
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
        add_header Access-Control-Allow-Headers "Content-Type, Authorization, idempotency-key, X-Operation-Id"; \
        add_header Cache-Control "no-store, no-cache, must-revalidate"; \
    } \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 420X
CMD ["nginx", "-g", "daemon off;"]
```

### 5.5 Patrones Obligatorios de UI/UX en Microfrontends (`mf-<nombre-test>`)

> [!IMPORTANT]
> **USO OBLIGATORIO DE COMPONENTES BASE (`/componentes-base/`):**
> En la raíz del repositorio se encuentra la carpeta canónica [`/componentes-base/`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/) con los componentes estándar extraídos del microservicio de **Escala de Braden**.
> **Queda estrictamente prohibido que un agente o desarrollador reimplemente la interfaz desde cero**. Todo nuevo microfrontend (`mf-<nombre-test>`) debe copiar y adaptar directamente los archivos de `/componentes-base/`:
> - [`HeaderEvaluacion.tsx`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/HeaderEvaluacion.tsx): Top Bar fija con pleca café + Sub-cabecera arena.
> - [`BottomActionBar.tsx`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/BottomActionBar.tsx): Barra de acción inferior con barra de progreso integrada y puntaje único.
> - [`CriterioCard.tsx`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/CriterioCard.tsx): Tarjeta de reactivo/criterio con la paleta de colores oficial.
> - [`ResumenModal.tsx`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/ResumenModal.tsx): Modal de guardado y resultado clínico normalizado.
> - [`HistorialView.tsx`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/HistorialView.tsx): Vista independiente de historial longitudinal y modal de detalle histórico.
> - [`pacienteService.ts`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/pacienteService.ts): Servicio cliente para precargar datos demográficos (nombre, edad).
> - [`types.base.ts`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/types.base.ts): Tipos e interfaces TypeScript estándar compartidas.

---

### 5.5.0 Checklist Obligatorio de las 15 Reglas Anti-Discrepancia

Antes de entregar cualquier microfrontend o microservicio, el agente debe verificar rigurosamente este checklist:

1. **Top Bar con Altura y Datos Completos:** La barra superior fija debe tener altura idéntica en todos los tests (`py-2.5 px-4 sm:px-6`, con `paddingTop: max(0.625rem, calc(0.625rem + env(safe-area-inset-top, 0px)))`). En el lado derecho debe desplegar el cajetín del paciente con su UID (`P-001`), su nombre y su edad calculada (`Nombre (78 a)`) precargados mediante `PacienteService`, además del cajetín del evaluador.
2. **Prohibido Duplicar ID del Paciente Debajo del Título:** En la sub-cabecera arena, debajo del título del test (`h1`), **únicamente** se muestra la fecha con icono `Calendar`. Nunca colocar `Paciente: P-001` debajo del título.
3. **Altura Uniforme de Botones en Sub-cabecera:** Los botones de "Historial Paciente" y "Auto-llenar" deben tener altura estándar uniforme (`tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-sm font-bold`).
4. **Respuestas con Paleta Oficial:**
   - No seleccionada: `bg-[#FAF7F2] border-2 border-[#DDD0BF] text-[#2B1D14] hover:bg-[#EFE8DC] hover:border-[#8D5B36]`.
   - Seleccionada: `bg-[#3C2415] text-white border-2 border-[#3C2415] shadow-md ring-2 ring-[#3C2415] ring-offset-1`.
   - Radio circular: `border-white bg-[#691C32]` con punto blanco interno al seleccionarse.
   - Badges de opciones: Tonos sobrios café/arena (`bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]` no seleccionado, `bg-[#5A3A25] text-[#FAF7F2] border-[#C8AD8D]` seleccionado). Prohibido inventar colores chillones o arcoíris.
5. **Puntaje Único en Bottom Bar:** En `BottomActionBar`, la puntuación en vivo se muestra **una sola vez** en el bloque de métrica con su badge de clasificación (`{puntuacionTotal} / {maxPuntos} pts`). En el texto de avance sólo se indica el conteo de criterios completados vs pendientes ("X de Y criterios · Completo para guardar").
6. **Modal de Guardado Sobrio sin Exceso de Colores:** `ResumenModal` utiliza fondos arena `#FAF7F2`, bordes `#DDD0BF` y acentos café `#7B4D29`. La severidad o riesgo se destaca con **un solo color semántico** (rojo para alto riesgo, ámbar para moderado, verde/azul para bajo/normal).
7. **Estructura Normalizada del Modal:** 1. Cabecera contextual -> 2. Tarjeta principal de puntaje -> 3. Desglose de reactivos evaluados -> 4. Observaciones clínicas -> 5. Metadatos clínicos de 4 columnas (Paciente, Evaluador, Test #, Folio) -> 6. Pie con "Imprimir Resumen", "Ver en Historial" y "Aceptar".
8. **Puntuación Mostrada una Sola Vez en el Modal:** El puntaje numérico se muestra exclusivamente en la tarjeta principal de puntaje (`text-3xl sm:text-4xl font-extrabold`).
9. **Sin Interpretaciones Clínicas Inventadas ni Pautas de Actuación:** El modal y el microservicio exponen únicamente la clasificación oficial del instrumento según la guía técnica del INGER. Prohibido añadir bloques largos de "interpretación clínica" o "pautas de actuación" inventados.
10. **Botón de Retorno del Historial Adaptativo y Único:**
    - **No debe haber dos botones para volver en el historial**.
    - El botón de retroceso en la Top Bar de `HistorialView` es el único y adapta su texto y acción:
      - Si se consulta desde el Shell (`origen === 'shell'`): dice **"Menú"** y navega a `/sesion`.
      - Si se consulta desde la evaluación (`origen === 'test'`): dice **"Volver a evaluación"** y regresa al formulario.
      - Si se consulta desde el modal (`origen === 'modal'`): dice **"Volver a evaluación"**, regresa al formulario y **reabre automáticamente el modal de resultados**.
    - En la sub-cabecera arena del historial **NO** debe haber ningún botón de volver; sólo "Actualizar" y "Nueva Evaluación".
11. **Top Bar del Historial Idéntica a la del Test:** La barra superior de `HistorialView` es 100% idéntica en dimensiones, colores e información del paciente a la de `HeaderEvaluacion`.
12. **ID del Paciente sin Redundancia:** En el historial el ID del paciente sólo aparece en el cajetín de la Top Bar y una vez en el subtítulo explicativo. Prohibido triplicar el ID.
13. **Estructura Estándar del Historial:** Métricas resumen fijas (3 tarjetas: Total Evaluaciones, Última Valoración, Diagnóstico Reciente) y lista con indicador `TEST #{item.numeroEvaluacion}`, `Folio: {item.folio}`, fecha, puntaje y badge de riesgo.
14. **Modal de Detalle Histórico Idéntico a ResumenModal:** El modal que se abre al dar clic a un test histórico reproduce con exactitud la estructura sobria y los metadatos de 4 columnas de `ResumenModal`.
15. **Formato de Base de Datos Obligatorio:** Toda tabla de test clínico e `inbox_events` debe incluir `numero_evaluacion INT NOT NULL` (secuencial por paciente) y `folio VARCHAR(32)` (ej. `BRAD-0001`, `NORT-0001`), expuestos en `/track/{operation_id}`, `/{idTest}` e `/historial`.

---

#### 5.5.1 Top Bar Institucional y Cabecera de Evaluación (`HeaderEvaluacion.tsx`)

Toda cabecera de evaluación debe estructurarse en dos secciones bien diferenciadas:

1. **Pleca Superior de Identidad Institucional (Top Bar fija en pantalla):**
   - Siempre fija (`sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md`).
   - **Lado Izquierdo (Retorno + Identidad):**
     - Botón accesible para regresar al panel principal: `Menú Principal` (`onClick={() => { window.location.href = '/sesion'; }}`) con icono `ArrowLeft` (`bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] text-xs font-bold text-[#FAF7F2]`).
     - Emblema clínico flotante en recuadro (`w-9 h-9 rounded-lg bg-[#5A3A25] border border-[#C8AD8D] items-center justify-center`).
     - Título del sistema: `SISTEMA DE EVALUACIÓN GERIÁTRICA` (`text-xs sm:text-sm font-extrabold tracking-wider text-white`) y subtítulo de la guía o área clínica (`text-[10px] sm:text-xs font-semibold text-[#E5D5C0]`).
   - **Lado Derecho (Contexto Clínico Unificado):**
     - Insignia del **Paciente**: `<User className="w-3.5 h-3.5 text-[#C8AD8D]" /> Paciente: <span className="font-extrabold text-white">{idPaciente || 'P-001'}</span>` (y opcionalmente nombre/edad).
     - Insignia del **Evaluador**: `Evaluador: <span className="font-extrabold text-white">{idGeriatra || 'G-010'}</span>`.
     - Ambas insignias en contenedor café institucional (`bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm`).

2. **Sub-cabecera Arena / Título y Acciones:**
   - Contenedor color arena institucional (`bg-[#EDE6DC] border-b border-[#DDD3C4] py-3.5 px-4 sm:px-6 mb-6 shadow-xs`).
   - **Lado Izquierdo (Identidad del Instrumento):**
     - Nombre del estándar o metodología (ej. `Valoración Geriátrica Integral · Estándar EC0964` o `Escala de Yesavage y Sheikh`).
     - Título oficial del test (`h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight"`).
     - Metadatos con fecha estandarizada:
       - Ficha paciente (`bg-[#FAF7F2] border border-[#D5C9B8] px-2.5 py-1 rounded-md`).
       - Fecha en formato estándar `YYYY-MM-DD` con **un único icono** de calendario (`<Calendar className="w-3.5 h-3.5 text-[#7B4D29]" />`). Prohibido duplicar iconos de calendario.
   - **Lado Derecho (Acciones Rápidas):**
     - Botón `Historial Paciente` (`onVerHistorial`) con icono `History` (`bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold`).
     - Botón `Auto-llenar Test` (`onAutoLlenar`) con icono `Wand2` para simulación de respuestas en entornos de prueba.

##### Código de Referencia (`HeaderEvaluacion.tsx`)

```tsx
import React from 'react';
import { Calendar, User, History, Wand2, ArrowLeft } from 'lucide-react';

interface Props {
  idPaciente: string;
  idGeriatra: string;
  fecha: string; // Formato YYYY-MM-DD
  totalRespondidas: number;
  totalPreguntas: number;
  puntuacionActual: number;
  cargando: boolean;
  onVerHistorial?: () => void;
  onAutoLlenar?: () => void;
}

export const HeaderEvaluacion: React.FC<Props> = ({
  idPaciente,
  idGeriatra,
  fecha,
  cargando,
  onVerHistorial,
  onAutoLlenar,
}) => {
  return (
    <>
      {/* 1. Pleca Superior de Identidad Institucional (Top Bar siempre fija en pantalla) */}
      <div className="sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between flex-wrap gap-3">
          {/* Lado izquierdo: Botón Menú Principal + Identidad del Sistema */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => { window.location.href = '/sesion'; }}
              className="tap-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF7F2] bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] transition-all cursor-pointer shadow-xs active:scale-[0.98]"
              title="Regresar a la selección de instrumentos (Menú principal)"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#C8AD8D]" />
              <span>Menú Principal</span>
            </button>

            <div className="hidden sm:flex w-9 h-9 rounded-lg bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D] items-center justify-center shrink-0 shadow-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-[#FAF7F2]">
                <path d="M12 4v16M4 12h16" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-xs sm:text-sm font-extrabold tracking-wider text-white">
                SISTEMA DE EVALUACIÓN GERIÁTRICA
              </span>
              <span className="text-[10px] sm:text-xs font-semibold text-[#E5D5C0] tracking-wide">
                GUÍA DE INSTRUMENTOS DE EVALUACIÓN GERIÁTRICA INTEGRAL · ÁREA DE VALORACIÓN
              </span>
            </div>
          </div>

          {/* Lado derecho: Paciente y Evaluador */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <User className="w-3.5 h-3.5 text-[#C8AD8D]" />
              <span className="text-[#D6C2A9]">Paciente:</span>
              <span className="font-extrabold text-white">{idPaciente || 'P-001'}</span>
            </div>

            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <span className="text-[#D6C2A9]">Evaluador:</span>
              <span className="font-extrabold text-white">{idGeriatra || 'G-010'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Sub-cabecera Arena / Título y Acciones */}
      <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-3.5 px-4 sm:px-6 mb-6 shadow-xs">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
              Valoración Geriátrica Integral · Estándar Clínico
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
              Nombre Oficial del Instrumento Clínico
            </h1>
            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#5C4331] mt-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 bg-[#FAF7F2] border border-[#D5C9B8] px-2.5 py-1 rounded-md font-semibold text-[#2B1D14]">
                <User className="w-3.5 h-3.5 text-[#7B4D29]" />
                Paciente: <span className="font-extrabold text-[#2B1D14]">{idPaciente || 'P-001'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#5C4331] font-medium">
                <Calendar className="w-3.5 h-3.5 text-[#7B4D29]" />
                {fecha}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            {onVerHistorial && (
              <button
                type="button"
                onClick={onVerHistorial}
                disabled={cargando}
                className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
                title="Consultar historial de evaluaciones previas de este paciente"
              >
                <History className="w-4 h-4 text-[#7B4D29]" />
                <span className="hidden sm:inline">Historial Paciente</span>
                <span className="sm:hidden">Historial</span>
              </button>
            )}

            {onAutoLlenar && (
              <button
                type="button"
                onClick={onAutoLlenar}
                disabled={cargando}
                className="tap-target px-3 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
                title="Autocompletar respuestas de prueba para simulación rápida"
              >
                <Wand2 className="w-4 h-4 text-[#B38E5D]" />
                <span className="hidden sm:inline">Auto-llenar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
```

---

#### 5.5.2 Barra de Acción Inferior Fija (Bottom Action Bar)

Centraliza el estado de avance, el cálculo en vivo y las acciones principales de guardado y restablecimiento.

1. **Barra de Progreso Integrada (`role="progressbar"`):**
   - En el borde superior del contenedor `<aside>` (`h-2 overflow-hidden bg-[#DDD0BF]`).
   - Porcentaje: `porcentaje = Math.round((totalRespondidas / totalPreguntas) * 100)`.
   - Color dinámico: Café institucional (`bg-[#7B4D29]`) mientras esté en progreso; verde éxito (`bg-[#16A34A]`) al alcanzar el 100%. Nunca usar rojo para el progreso.

2. **Indicador de Avance:** `X de Y preguntas` · `Z pendientes` o `Completo para guardar`. No duplicar píldoras ni porcentajes repetitivos.

3. **Métrica en Tiempo Real (Live Metric):**
   - Tests cuantitativos: Muestra el puntaje acumulado en vivo (ej. `12 / 14 pts`) y su categoría diagnóstica preliminar calculada en el cliente antes de enviar.
   - Tests cualitativos: Muestra el conteo de factores o barreras identificadas (ej. `X factores`).

4. **Botón de Restablecer (`RotateCcw`):**
   - Botón secundario accesible (`bg-[#FAF7F2] border-2 border-[#DDD0BF] text-[#3C2415]`).
   - Restablece el mapa de respuestas y notas tras confirmación.

5. **Botón Guardar Evaluación (`Send` / `CheckCircle2` / `Loader2`):**
   - Mínimo 48px de área táctil (`tap-target`).
   - Deshabilitado mientras falten preguntas requeridas o cuando la evaluación ya fue persistida en la base de datos (`disabled={cargando || !todasRespondidas || Boolean(idTestGuardado)}`).
   - Al habilitarse para guardar, adopta estrictamente el **café institucional** (`bg-[#3C2415] hover:bg-[#4F321F] text-white ring-2 ring-[#B38E5D]/50`). Prohibido usar rojo/guinda para este botón.
   - Mientras guarda: spinner animado (`Loader2`) y texto `Guardando...`.
   - **Una vez guardada en la base de datos (`Boolean(idTestGuardado)`):**
     - Cambia visualmente a estado de confirmación inactivo (`bg-[#2E5339] text-[#E2F7E9] border border-[#1D3B26] cursor-not-allowed opacity-90 shadow-none`).
     - Muestra el ícono `CheckCircle2` y el texto **`Evaluación Guardada`**.
     - Su atributo `title` informa: *"Esta evaluación ya fue registrada en la base de datos"*.
     - Esto previene clics dobles accidentales del médico al explicar los resultados al paciente.

6. **Regla de Maquetación Obligatoria en `App.tsx`:**
   - `<main className="max-w-5xl mx-auto px-4 sm:px-6 pb-32">` (el `pb-32` es obligatorio para que la barra inferior fija no tape las últimas preguntas del formulario).

##### Código de Referencia (`Bottom Action Bar`)

```tsx
<aside className="fixed bottom-0 inset-x-0 bg-[#FAF7F2]/95 backdrop-blur-md border-t-2 border-[#B38E5D] shadow-[0_-8px_24px_rgba(43,29,20,0.12)] z-30 transition-all">
  {/* Barra de progreso integrada */}
  <div
    className="w-full bg-[#DDD0BF] h-2 overflow-hidden"
    role="progressbar"
    aria-valuenow={porcentaje}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-label="Progreso de la evaluación"
  >
    <div
      className={`h-full transition-all duration-300 ease-out ${
        todasRespondidas ? 'bg-[#16A34A]' : 'bg-[#7B4D29]'
      }`}
      style={{ width: `${porcentaje}%` }}
    />
  </div>

  <div className="max-w-5xl mx-auto px-4 py-3 sm:px-6 flex items-center justify-between gap-4">
    {/* Avance y métrica en tiempo real */}
    <div className="flex items-center gap-4 min-w-0">
      <div>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7B4D29] block">
          Avance de Evaluación
        </span>
        <div className="text-xs sm:text-sm font-bold text-[#2B1D14] flex items-center gap-1.5 flex-wrap">
          <span>{totalRespondidas} de {totalPreguntas} preguntas</span>
          <span className="text-[#8C7A6B]">·</span>
          <span className="text-xs font-semibold text-[#5C4331]">
            {todasRespondidas
              ? 'Completo para guardar'
              : `${totalPreguntas - totalRespondidas} pendiente${totalPreguntas - totalRespondidas > 1 ? 's' : ''}`}
          </span>
        </div>
      </div>

      <div className="hidden sm:flex items-center gap-2.5 pl-4 border-l-2 border-[#DDD0BF]">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B4D29]">
            Puntaje Actual
          </span>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-extrabold text-[#2B1D14] tabular-nums">
              {puntajeEnVivo}
            </span>
            <span className="text-xs font-semibold text-[#5C4331]">
              / {totalPreguntas} pts
            </span>
          </div>
        </div>
      </div>
    </div>

    {/* Botones de acción */}
    <div className="flex items-center gap-2.5 shrink-0">
      <button
        type="button"
        onClick={handleReiniciar}
        disabled={cargando}
        className="tap-target px-3.5 py-2.5 bg-[#FAF7F2] hover:bg-[#F3ECE1] border-2 border-[#DDD0BF] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
        title="Restablecer respuestas"
      >
        <RotateCcw className="w-4 h-4 text-[#7B4D29]" />
        <span className="hidden md:inline">Restablecer</span>
      </button>

      <button
        type="button"
        onClick={ejecutarGuardado}
        disabled={cargando || !todasRespondidas || Boolean(idTestGuardado)}
        className={`tap-target px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition-all active:scale-[0.98] shadow-md ${
          idTestGuardado
            ? 'bg-[#2E5339] text-[#E2F7E9] border border-[#1D3B26] cursor-not-allowed opacity-90 shadow-none'
            : todasRespondidas
            ? 'bg-[#3C2415] hover:bg-[#4F321F] text-white ring-2 ring-[#B38E5D]/50 cursor-pointer'
            : 'bg-[#C4B5A0] text-[#5C4331] cursor-not-allowed opacity-75'
        }`}
        title={
          idTestGuardado
            ? 'Esta evaluación ya fue registrada en la base de datos'
            : todasRespondidas
            ? 'Guardar evaluación clínica'
            : `Responda las ${totalPreguntas} preguntas para guardar`
        }
      >
        {cargando ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-white" />
            <span>Guardando...</span>
          </>
        ) : idTestGuardado ? (
          <>
            <CheckCircle2 className="w-4 h-4 text-[#A7F3D0]" />
            <span>Evaluación Guardada</span>
          </>
        ) : (
          <>
            <Send className="w-4 h-4" />
            <span>Guardar Evaluación</span>
          </>
        )}
      </button>
    </div>
  </div>
</aside>
```

---

#### 5.5.3 Modal de Resumen y Resultados Clínicos (`ResumenModal.tsx`)

Despliega el diagnóstico oficial obtenido al guardar. Debe implementar estrictamente las siguientes reglas:

1. **Cabecera Contextual Suave:**
   - Fondo arena claro (`bg-[#FAF7F2] border-b border-[#DDD3C4]`).
   - Icono clínico de severidad en caja redondeada suave (`p-2.5 rounded-xl border`).
   - Título y subtítulo clínicos oficiales (`text-base font-bold text-[#2B1D14]`).

2. **Tarjeta de Puntaje y Diagnóstico (Anti-Slop):**
   - **Prohibido el uso de píldoras (`rounded-full border`)**: La categoría diagnóstica se despliega como texto tipográfico limpio con jerarquía (`text-xs font-bold uppercase tracking-wider block`).
   - **Enfoque directo en el resultado**: Muestra el puntaje cuantitativo (`3xl font-black text-[#2B1D14] / X puntos`) o conteo de factores.
   - **Insignia `Test #{idTest}` obligatoria:**
     - En lugar de decir "Folio de Evaluación", "Número de folio" o etiquetas descriptivas antiguas, debe mostrarse la insignia normalizada monoespaciada:
       ```tsx
       {idTest && (
         <div className="text-left sm:text-right shrink-0">
           <span className="font-mono text-xs sm:text-sm font-bold bg-[#EDE6DC] text-[#3C2415] px-3 py-1.5 rounded-lg border border-[#C9BBA7] inline-block shadow-2xs">
             Test #{idTest}
           </span>
         </div>
       )}
       ```
     - Esta insignia es idéntica a la desplegada en el historial clínico, garantizando consistencia visual instantánea.

3. **Flujo Asíncrono de Resolución del `idTest`:**
   - La petición `POST /enqueue` registra la operación y devuelve `operation_id` y `analisis`.
   - El microfrontend sondea `GET /track/{operation_id}`.
   - **Tolerancia a nombres de campo:** El DTO de respuesta puede serializar `estado` o `status`. El sondeo debe comprobar:
     ```typescript
     const estado = (track as any).estado || track.status;
     if (estado === 'done' && track.idTest) {
       setIdTestGuardado(track.idTest);
     }
     ```
   - Pasar `idTest={idTestGuardado}` a `ResumenModal`.

4. **Acciones del Pie:**
   - Botón `Imprimir Resumen` con icono `Printer`.
   - Botón `Ver en Historial` con icono `History` (`onVerHistorial`).
   - Botón `Aceptar` / `Cerrar` con **café institucional** (`bg-[#3C2415] hover:bg-[#4F321F] text-white`).

##### Código de Referencia (`ResumenModal.tsx`)

```tsx
import React from 'react';
import { PreviewResponse } from '../types/<nombre-test>.types';
import { CheckCircle2, AlertTriangle, X, Printer, History } from 'lucide-react';

interface ResumenModalProps {
  analisis: PreviewResponse;
  idPaciente: string;
  idGeriatra: string;
  idTest?: number | null;
  onClose: () => void;
  onVerHistorial?: () => void;
}

export const ResumenModal: React.FC<ResumenModalProps> = ({
  analisis,
  idPaciente,
  idGeriatra,
  idTest,
  onClose,
  onVerHistorial,
}) => {
  const { resultado, interpretacion, descripcion } = analisis;
  const esNormal = resultado.categoria === 'NORMAL';

  const estilo = esNormal
    ? {
        icon: CheckCircle2,
        containerCls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
        iconCls: 'text-[#16A34A]',
        cardBg: 'bg-[#F0FDF4]/70 border-[#BBF7D0]',
        labelColor: 'text-[#166534]',
      }
    : {
        icon: AlertTriangle,
        containerCls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
        iconCls: 'text-[#DC2626]',
        cardBg: 'bg-[#FEF2F2]/70 border-[#FECACA]',
        labelColor: 'text-[#991B1B]',
      };

  const IconoAlerta = estilo.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-50 bg-[#3C2415]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div className="bg-[#FAF7F2] rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#D5C9B8] overflow-hidden my-auto animate-fadeIn">
        {/* Cabecera */}
        <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between gap-3 bg-[#FAF7F2] sticky top-0 z-10">
          <div className="flex items-center gap-3 min-w-0 pr-1">
            <div className={`p-2.5 rounded-xl border flex items-center justify-center shadow-sm shrink-0 ${estilo.containerCls}`}>
              <IconoAlerta className={`w-5 h-5 ${estilo.iconCls}`} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-[#2B1D14] tracking-tight leading-snug break-words">
                Resultado Clínico de Evaluación
              </h3>
              <p className="text-xs text-[#6A5648] leading-normal break-words">
                Nombre Oficial del Test · Guía INGER
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="tap-target p-2 text-[#6A5648] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-xl transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Tarjeta de Puntaje con Insignia Test #{idTest} */}
          <div className={`p-5 rounded-2xl border-2 ${estilo.cardBg} transition-all`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className={`text-xs font-black uppercase tracking-wider block ${estilo.labelColor}`}>
                  {interpretacion}
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl sm:text-4xl font-black text-[#2B1D14] tabular-nums">
                    {resultado.puntuacionTotal}
                  </span>
                  <span className="text-sm font-bold text-[#5C4331]">
                    / Puntos Totales
                  </span>
                </div>
              </div>

              {idTest && (
                <div className="text-left sm:text-right shrink-0">
                  <span className="font-mono text-xs sm:text-sm font-bold bg-[#EDE6DC] text-[#3C2415] px-3 py-1.5 rounded-lg border border-[#C9BBA7] inline-block shadow-2xs">
                    Test #{idTest}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Desglose de reactivos o dimensiones */}
          {/* ... */}
        </div>

        {/* Pie */}
        <div className="p-4 bg-[#EDE6DC] border-t border-[#DDD3C4] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="tap-target inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-xs font-bold text-[#3C2415] transition-colors cursor-pointer shadow-xs"
          >
            <Printer className="w-4 h-4 text-[#7B4D29]" />
            <span>Imprimir Resumen</span>
          </button>

          <div className="flex items-center gap-2.5 ml-auto">
            {onVerHistorial && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onVerHistorial();
                }}
                className="tap-target inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] font-bold rounded-xl text-xs sm:text-sm leading-none transition-all active:scale-[0.98] cursor-pointer shadow-sm"
              >
                <History className="w-4 h-4 text-[#7B4D29]" />
                <span>Ver en Historial</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="tap-target inline-flex items-center justify-center px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white font-bold rounded-xl text-xs sm:text-sm leading-none transition-all active:scale-[0.98] cursor-pointer shadow-sm"
            >
              Aceptar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
```

---

#### 5.5.4 Vista de Historial Clínico Completo (`HistorialView.tsx`)

El historial es una vista independiente (`vista === 'historial'`) diseñada para análisis longitudinal:

1. **Top Bar Institucional en el Historial (Nuevo Estándar):**
   - Implementa la misma barra fija superior institucional (`sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md`).
   - **Lado Izquierdo:**
     - Botón `Menú Principal` (`onClick={() => { window.location.href = '/sesion'; }}`) con icono `ArrowLeft`.
     - Título institucional: `SISTEMA DE EVALUACIÓN GERIÁTRICA` y guía clínica.
     - **Regla anti-logo:** Prohibido colocar recuadros de logos o iconos gigantes (`w-10 h-10 <History />`) que saturen la barra superior.
   - **Lado Derecho:**
     - Fichas conjuntas de **Paciente** (`<User /> Paciente: {idPaciente}`) y **Evaluador** (`Evaluador: {idGeriatra}`).

2. **Sub-cabecera Arena:**
   - Título oficial: `Historial Clínico: <Nombre del Test>`.
   - Botón `Actualizar` (`RotateCw`, recarga el historial del servidor con animación `animate-spin` si está cargando).
   - Botón `Nueva Evaluación` (`PlusCircle`, llama a `onNuevaEvaluacion()` para alternar de regreso al formulario).

3. **Grilla de 3 Métricas Resumen:**
   Despliega tres tarjetas resumen en grilla responsiva (`grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6`):
   - **Tarjeta 1 (Total):** Conteo acumulado de evaluaciones históricas (`{historial.length}`).
   - **Tarjeta 2 (Última Valoración):** Fecha del test más reciente (`{historial[0]?.fechaCreacion || 'Sin registros'}`).
   - **Tarjeta 3 (Diagnóstico Reciente):** Badge con icono, texto y puntaje de la última evaluación registrada.

4. **Estados Clínicos de la Vista:**
   - **Cargando:** Spinner centrado con texto `Consultando expediente clínico...`.
   - **Error:** Caja de alerta roja (`bg-[#FEF2F2] border-[#FCA5A5]`) con mensaje claro y botón `Reintentar Consulta`.
   - **Vacío:** Ilustración amigable con icono temático, título `No hay evaluaciones registradas`, mensaje explicativo y botón destacado `Iniciar Primera Evaluación`.

5. **Tarjetas de Evaluaciones del Listado:**
   - Distintivo monoespaciado del test: `Test #{item.idTest}` (`bg-[#EDE6DC] text-[#3C2415] border border-[#C9BBA7] px-2.5 py-1 rounded-md`).
   - Fecha de creación (`YYYY-MM-DD` con icono `Calendar`).
   - Badge de categoría clínica y puntaje (ej. `Normal (13/15 pts)`).
   - Botón de acción `Ver Detalle Completo` con icono `ChevronRight` para abrir el modal de desglose.

6. **Pie Institucional:** Footer inferior con créditos oficiales a las metodologías del INGER y el identificador de expediente en consulta.

##### Código de Referencia (`HistorialView.tsx`)

```tsx
import React, { useEffect, useState } from 'react';
import {
  Calendar,
  User,
  PlusCircle,
  RotateCw,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  X,
  Printer,
  Heart
} from 'lucide-react';
import { ApiService } from '../services/apiService';
import { HistorialItem, TestDetalleResponse } from '../types/<nombre-test>.types';

interface HistorialViewProps {
  idPaciente: string;
  idGeriatra?: string;
  token: string;
  onNuevaEvaluacion: () => void;
}

export const HistorialView: React.FC<HistorialViewProps> = ({
  idPaciente,
  idGeriatra = 'G-010',
  token,
  onNuevaEvaluacion,
}) => {
  const [historial, setHistorial] = useState<HistorialItem[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [testSeleccionado, setTestSeleccionado] = useState<TestDetalleResponse | null>(null);

  const cargarHistorial = async () => {
    try {
      setCargando(true);
      setError(null);
      const data = await ApiService.obtenerHistorial(idPaciente, token);
      setHistorial(data || []);
    } catch (err: any) {
      setError(err.message || 'No se pudo cargar el historial del paciente');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarHistorial();
  }, [idPaciente, token]);

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col justify-between font-sans antialiased">
      <div>
        {/* 1. Pleca Superior Fija (Top Bar sin logo, con botón Menú, paciente y evaluador) */}
        <header className="mb-6 shadow-sm">
          <div className="sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md">
            <div className="max-w-5xl mx-auto flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => { window.location.href = '/sesion'; }}
                  className="tap-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF7F2] bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] transition-all cursor-pointer shadow-xs active:scale-[0.98]"
                  title="Regresar a la selección de instrumentos"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#C8AD8D]" />
                  <span>Menú Principal</span>
                </button>

                <div className="flex flex-col">
                  <span className="text-xs sm:text-sm font-extrabold tracking-wider text-white">
                    SISTEMA DE EVALUACIÓN GERIÁTRICA
                  </span>
                  <span className="text-[10px] sm:text-xs font-semibold text-[#E5D5C0] tracking-wide">
                    GUÍA DE INSTRUMENTOS DE EVALUACIÓN GERIÁTRICA INTEGRAL
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
                  <User className="w-3.5 h-3.5 text-[#C8AD8D]" />
                  <span className="text-[#D6C2A9]">Paciente:</span>
                  <span className="font-extrabold text-white">{idPaciente || 'P-001'}</span>
                </div>

                <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
                  <span className="text-[#D6C2A9]">Evaluador:</span>
                  <span className="font-extrabold text-white">{idGeriatra || 'G-010'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Sub-cabecera Arena */}
          <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-4 px-4 sm:px-6">
            <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
                  Expediente Clínico · Valoración Longitudinal
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
                  Historial Clínico: Nombre del Test
                </h1>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={cargarHistorial}
                  disabled={cargando}
                  className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
                >
                  <RotateCw className={`w-4 h-4 text-[#7B4D29] ${cargando ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Actualizar</span>
                </button>

                <button
                  type="button"
                  onClick={onNuevaEvaluacion}
                  className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-lg text-sm font-bold flex items-center gap-2 shadow-md transition-all active:scale-[0.98] cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4 text-[#E5D5C0]" />
                  <span>Nueva Evaluación</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* 3. Contenido Principal */}
        <main className="max-w-5xl mx-auto px-4 sm:px-6">
          {/* Métricas Resumen */}
          {!cargando && !error && historial.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 shadow-sm">
                <span className="text-[11px] font-extrabold text-[#7B4D29] uppercase tracking-wider block">
                  Total Evaluaciones
                </span>
                <p className="text-3xl font-extrabold text-[#2B1D14] mt-1 tabular-nums">{historial.length}</p>
                <span className="text-xs text-[#6A5648] mt-0.5 block">Registros en el expediente</span>
              </div>

              <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 shadow-sm">
                <span className="text-[11px] font-extrabold text-[#7B4D29] uppercase tracking-wider block">
                  Última Valoración
                </span>
                <div className="flex items-center gap-2 mt-1.5">
                  <Calendar className="w-4 h-4 text-[#7B4D29] shrink-0" />
                  <p className="text-base sm:text-lg font-bold text-[#2B1D14]">
                    {historial[0]?.fechaCreacion || 'Sin registros'}
                  </p>
                </div>
                <span className="text-xs text-[#6A5648] mt-0.5 block">Evaluación más reciente</span>
              </div>

              <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 shadow-sm">
                <span className="text-[11px] font-extrabold text-[#7B4D29] uppercase tracking-wider block">
                  Diagnóstico Reciente
                </span>
                <div className="mt-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-md border bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Normal ({historial[0]?.puntuacionTotal} pts)</span>
                  </span>
                </div>
                <span className="text-xs text-[#6A5648] mt-1 block">Estado clínico actual</span>
              </div>
            </div>
          )}

          {/* Listado de Evaluaciones con Distintivo Test #{item.idTest} */}
          {!cargando && !error && historial.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#7B4D29]">
                  Registros Históricos ({historial.length})
                </h2>
                <span className="text-xs text-[#6A5648] font-medium">
                  Ordenado del más reciente al más antiguo
                </span>
              </div>

              {historial.map((item) => (
                <div
                  key={item.idTest}
                  className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 sm:p-5 shadow-sm transition-all hover:border-[#8D5B36] hover:shadow-md"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-xs font-bold bg-[#EDE6DC] text-[#3C2415] px-2.5 py-1 rounded-md border border-[#C9BBA7]">
                        Test #{item.idTest}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B1D14] bg-white border border-[#D5C9B8] px-2.5 py-1 rounded-md">
                        <Calendar className="w-3.5 h-3.5 text-[#7B4D29]" />
                        {item.fechaCreacion}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-md border bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Clasificación ({item.puntuacionTotal} pts)</span>
                      </span>
                    </div>

                    <div className="shrink-0 flex items-center">
                      <button
                        type="button"
                        onClick={() => setTestSeleccionado(item as any)}
                        className="tap-target w-full sm:w-auto px-4 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-[0.98] cursor-pointer"
                      >
                        <span>Ver Detalle Completo</span>
                        <ChevronRight className="w-4 h-4 text-[#7B4D29]" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* 4. Pie Institucional */}
      <footer className="mt-12 bg-[#EDE6DC] border-t-2 border-[#C9BBA7] py-4 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-[#5C4331] gap-2">
          <div>
            <strong className="text-[#2B1D14]">Plataforma de Valoración Geriátrica Integral</strong>
            <p className="text-[11px] text-[#6A5648] mt-0.5">
              Alineada a los criterios y metodologías de la Guía de Instrumentos de Evaluación Geriátrica Integral (INGER).
            </p>
          </div>
          <div>
            <span>Expediente en consulta: <strong className="text-[#2B1D14]">{idPaciente}</strong></span>
          </div>
        </div>
      </footer>
    </div>
  );
};
```

---

#### 5.5.5 Orquestación y Estados del Test en `App.tsx`

La vista principal `App.tsx` integra y coordina el ciclo completo de la evaluación:

1. **Fecha Homologada:**
   ```typescript
   const fechaActual = useMemo(() => new Date().toISOString().split('T')[0], []);
   ```
   Siempre en formato `YYYY-MM-DD`. Nunca utilizar cadenas localizadas largas en las peticiones o metadatos de cabecera.

2. **Alternancia de Vistas:**
   El componente conmuta limpiamente entre el formulario activo y el expediente histórico:
   ```typescript
   const [vista, setVista] = useState<'form' | 'historial'>(modo);
   ```

3. **Ciclo de Guardado Asíncrono con Protección Anti-Duplicados:**
   ```typescript
   const ejecutarGuardado = async () => {
     // Salvaguarda: si ya fue guardada en la DB, evitar peticiones duplicadas
     if (idTestGuardado) {
       toast.info('Esta evaluación ya ha sido guardada en la base de datos');
       return;
     }

     if (!todasRespondidas) {
       toast.error('Complete todas las preguntas antes de guardar');
       return;
     }

     setCargando(true);
     try {
       const idempotencyKey = `idemp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
       const resp = await ApiService.encolarTest(payload, token, idempotencyKey);
       const operation_id = resp.operation_id;
       const analisis = resp.analisis;

       toast.success('Evaluación registrada y encolada con éxito');

       // Espera inicial breve (el worker suele procesar en < 200ms)
       await new Promise((res) => setTimeout(res, 350));

       let completado = false;
       let intentos = 0;
       const maxIntentos = 20;

       while (!completado && intentos < maxIntentos) {
         intentos++;
         try {
           const track = await ApiService.consultarTrack(operation_id, token);
           const estado = (track as any).estado || track.status;
           if (estado === 'done') {
             completado = true;
             if (track.idTest) {
               setIdTestGuardado(track.idTest);
             }
             if (track.folio) {
               setFolioGuardado(track.folio);
             }
             if (track.numeroEvaluacion) {
               setNumeroEvaluacionGuardado(track.numeroEvaluacion);
             }
             break;
           } else if (estado === 'failed') {
             break;
           }
         } catch {
           // Reintentar en siguiente ciclo
         }
         await new Promise((res) => setTimeout(res, 400));
       }

       if (analisis) {
         setModalResumen(analisis);
         setModalAbierto(true);
       }
     } catch (err: any) {
       toast.error(err.message || 'Error al guardar evaluación');
     } finally {
       setCargando(false);
     }
   };
   ```

4. **Banner Informativo Post-Guardado en el Formulario:**
   Al registrarse exitosamente un test, se despliega una alerta visual superior en el formulario.
   **Regla obligatoria:** Mantener exclusivamente el botón **"Ver Resumen"** para que el médico pueda consultar el resultado diagnóstico cuantas veces requiera mientras atiende al paciente. **No colocar "Ver en Historial"** en este banner (el historial se consulta desde la cabecera o el modal).
   ```tsx
   {idTestGuardado && (
     <section className="p-4 bg-[#F0FDF4] border-2 border-[#BBF7D0] rounded-xl flex items-center justify-between gap-3 text-[#166534] shadow-sm animate-fadeIn mb-5">
       <div className="flex items-center gap-3">
         <CheckCircle2 className="w-6 h-6 text-[#16A34A] shrink-0" />
         <div>
           <p className="font-bold text-sm">Evaluación Registrada con Éxito</p>
           <p className="text-xs text-[#166534]/90">
             Test #{numeroEvaluacionGuardado ?? idTestGuardado}
             {folioGuardado && ` · Folio oficial: ${folioGuardado}`}
           </p>
         </div>
       </div>
       <div className="flex items-center gap-2">
         {modalResumen && (
           <button
             type="button"
             onClick={() => setModalAbierto(true)}
             className="tap-target px-3 py-1.5 bg-white border border-[#BBF7D0] hover:bg-[#F0FDF4] text-[#166534] rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
           >
             Ver Resumen
           </button>
         )}
       </div>
     </section>
   )}
   ```

5. **Reseteo Dinámico del Estado y Desbloqueo Automático:**
   Para evitar que el botón de guardar se quede bloqueado cuando el evaluador desea realizar otra prueba o cambiar respuestas:
   - **En `handleReiniciar`:** Se limpian `idTestGuardado`, folios y modal de resumen. Si ya está guardada la prueba, **no solicitar confirmación modal innecesaria**, restablecer de inmediato:
     ```typescript
     const handleReiniciar = () => {
       if (!idTestGuardado && itemsRespondidos > 0 && !window.confirm('¿Desea restablecer todas las respuestas?')) {
         return;
       }
       setRespuestasMap({});
       setNotasMap({});
       setObservaciones('');
       setIdTestGuardado(undefined);
       setFolioGuardado(undefined);
       setNumeroEvaluacionGuardado(undefined);
       setModalResumen(null);
       toast.info('Formulario restablecido');
     };
     ```
   - **Al modificar cualquier respuesta (`handleSelectOpcion` / `handleNotaChange`):** Si `idTestGuardado` estaba activo, se limpia de inmediato para que el evaluador pueda guardar la nueva modificación:
     ```typescript
     const handleSelectOpcion = (idPregunta: string, valor: number) => {
       if (idTestGuardado) {
         setIdTestGuardado(undefined);
         setFolioGuardado(undefined);
         setNumeroEvaluacionGuardado(undefined);
       }
       setRespuestasMap((prev) => ({ ...prev, [idPregunta]: valor }));
     };
     ```
   - **En `handleAutoLlenar`:** Siempre limpiar `idTestGuardado`, `folioGuardado`, `numeroEvaluacionGuardado` y `modalResumen` al inicio.

---

## 6. Checklist de Integración en el Ecosistema Base

Cuando crees un nuevo test, debes realizar estas 5 conexiones en `tests-geriatricos-microservicios`:

### Paso 1: Registrar en el Gateway (`backend/gateway/app/config.py`)
1. Agregar el puerto en `PUERTOS_SERVICIOS`:
   ```python
   '<nombre-test>': 800X,
   ```
2. Agregar las rutas del microservicio en `RUTAS_SERVICIOS`:
   ```python
   '<nombre-test>': {
       'enqueue': '/api/<nombre-test>/enqueue',
       'track': '/api/<nombre-test>/track/{operation_id}',
       'detalle': '/api/<nombre-test>/{idTest}',
       'historial': '/api/<nombre-test>/pacientes/{idPaciente}/historial',
       'info': '/api/<nombre-test>/paciente/{idPaciente}/info',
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

## 7. Verificación de Seguridad y Pruebas Automatizadas

Cada microservicio nuevo **debe** incluir pruebas automatizadas de seguridad que certifiquen el cumplimiento del estándar:

### 7.1 Batería de Pruebas Unitarias JUnit 5 (`src/test/java/.../security/`)
- `testEnqueueRechazaPaciente()`: Comprueba que un token con rol `PACIENTE` recibe `403 Forbidden` al invocar `/enqueue` (BFLA).
- `testHistorialRechazaPacienteAjeno()`: Comprueba que si el claim `pac` o el sujeto no coincide con `{idPaciente}`, se bloquea el acceso con `403 Forbidden` en `/historial` e `/info` (BOLA).
- `testTrackDeniegaUsuarioAjeno()`: Comprueba que una consulta a `/track/{operation_id}` realizada con un token que no pertenece al usuario ni al paciente creador devuelve `403 Forbidden`.
- `testHistorialLimitaTamanioMaximo()`: Comprueba que `obtenerHistorial("P-001", 1, 999999)` limita la consulta a `MAX_PAGE_SIZE = 100` registros (Anti-DoS).
- `testEvitaBolaEnDetalle()`: Comprueba que `obtenerDetalle(idTest, idPaciente)` no devuelve registros si el test no pertenece al paciente indicado.

### 7.2 Validación con la Suite OWASP (`test_api_security_owasp.py`)
Ejecuta la suite contra el nuevo microservicio ajustando la URL o puerto:
```bash
python test_api_security_owasp.py
```
Deben pasar con `[PASS]` todas las pruebas de BOLA, Autenticación ES256, Mass Assignment, Cota Anti-DoS (size=999999), BFLA, SSRF, Headers y Actuator.

---

## 8. Prompt para Dar Instrucciones al Agente de IA

Cuando vayas a solicitar el desarrollo de un nuevo test, puedes copiar y pegar la siguiente plantilla de prompt:

```markdown
Actúa como Arquitecto de Software y Desarrollador Full-Stack Senior en Spring Boot 3 y React.

### Objetivo:
Desarrollar el nuevo test geriátrico: [NOMBRE DEL TEST, ej. "SARC-F: Tamizaje de Sarcopenia"]
Sigue estrictamente la plantilla de arquitectura y seguridad documentada en `PLANTILLA_NUEVO_TEST.md`.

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

### Requisitos de Seguridad Innegociables (OWASP API Security Top 10):
1. **Autenticación Nimbus ES256:** Decodificador con `SingleKeyJWSKeySelector` (curva `secp256r1`), validación estricta de `iss` (`tests-geriatricos-auth`) y `aud` (`tests-geriatricos-api`).
2. **Protección Anti-BOLA / IDOR:** 
   - En `/historial` e `/info`, validar que el claim `pac` del token coincida con `{idPaciente}` de la URL.
   - En `/track/{operation_id}`, validar que quien consulta sea el `id_usuario` o `id_paciente` registrado en `inbox_event`.
   - En `/{idTest}`, buscar en base de datos mediante `findByIdTestAndIdPaciente` o `findByIdTestAndIdGeriatra` (nunca `findById` abierto).
3. **Protección Anti-BFLA:**
   - Pacientes (rol `PACIENTE` o sujeto `P-xxx`) tienen bloqueado con HTTP 403 el acceso a `/enqueue`.
4. **Protección Anti-DoS y Validación:**
   - Techo estricto de paginación en historial: `MAX_PAGE_SIZE = 100`.
   - Records inmutables para Request DTOs, con anotaciones `@Size(max=255)`, `@NotBlank`, `@Valid`.
   - Validación regex en `operation_id`: `^[a-zA-Z0-9_-]{1,64}$`.
5. **Hardening y Configuración:**
   - Manejador `@ExceptionHandler` que enmascare errores 500 sin fugar stack traces.
   - Headers `X-Content-Type-Options: nosniff` y `X-Frame-Options: DENY`.
   - Actuator restringido exclusivamente a `health,info`.

### Requisitos de Consistencia Visual y Base de Datos (15 Reglas Anti-Discrepancia):
1. **Uso Obligatorio de Componentes Base (`/componentes-base/`):**
   - NO reimplementar la interfaz desde cero. Copia directamente los archivos de `tests-geriatricos-sergio-jovany/componentes-base/` a `mf-[slug-test]/src/components/`:
     - `HeaderEvaluacion.tsx` (Top Bar fija + Sub-cabecera)
     - `BottomActionBar.tsx` (Barra fija inferior con progreso y puntaje único)
     - `CriterioCard.tsx` (Tarjetas de reactivos con paleta oficial)
     - `ResumenModal.tsx` (Modal de resultados clínicos)
     - `HistorialView.tsx` (Historial longitudinal con retorno adaptativo)
     - `pacienteService.ts` (Servicio demográfico de pacientes)
2. **Top Bar y Sub-cabecera:**
   - La Top bar fija debe tener la altura estándar y mostrar el ID del paciente, su nombre y edad `(78 a)`.
   - Debajo del título en la sub-cabecera arena sólo va la fecha con icono `Calendar`. PROHIBIDO duplicar el ID del paciente debajo del título.
   - Altura estándar uniforme en botones de acción (`px-3.5 py-2`, `text-sm font-bold`).
3. **Respuestas y Paleta Oficial:**
   - Fondo `#FAF7F2`, borde `#DDD0BF`/`#8D5B36`, seleccionado `#3C2415` con radio `#691C32`, badges café/arena discretos. Prohibido exceso de colores o paletas no oficiales.
4. **Bottom Bar y Modal:**
   - Puntaje en vivo mostrado UNA SOLA VEZ en la bottom bar (en el bloque de métrica con su badge).
   - Modal de guardado sobrio (sin arcoíris): puntaje mostrado una sola vez en la tarjeta principal, metadatos clínicos de 4 columnas (Paciente, Evaluador, Test #, Folio) y SIN inventar textos de interpretación clínica ni pautas de actuación.
5. **Historial Longitudinal:**
   - Botón de retorno único y adaptativo en la Top bar: "Menú" si viene de Shell, "Volver a evaluación" si viene de test o modal (si viene de modal, reabre el modal).
   - En la sub-cabecera del historial NO debe haber botón de volver (sólo "Actualizar" y "Nueva Evaluación").
   - Métricas resumen (3 tarjetas fijas) y listado con badge `TEST #{item.numeroEvaluacion}` y `Folio: {item.folio}`.
6. **Formato de Base de Datos Obligatorio:**
   - Incluir `numero_evaluacion INT NOT NULL` (secuencial por paciente) y `folio VARCHAR(32)` (ej. `[SIGLAS]-0001`) tanto en tabla del test como en `inbox_events`, DTOs de rastreo y servicios.

### Pasos de entrega:
1. Microservicio en Spring Boot 3 (Java 21) con los 5 endpoints obligatorios (`/enqueue` con análisis clínico inmediato en `OperationResponseDTO`, `/track`, `/{idTest}`, `/pacientes/{idPaciente}/historial`, `/paciente/{idPaciente}/info`), persistencia con `numero_evaluacion` y `folio`, validación Nimbus ES256, persistencia compacta (máscara de bits + tabla pacientes), migración Flyway y suite completa de tests de seguridad JUnit.
2. Microfrontend en React 18 con Module Federation (`outputModule: true`, `library: { type: 'module' }`, polyfill de `process`), construido utilizando obligatoriamente los componentes base de `/componentes-base/` cumpliendo al 100% las 15 reglas de diseño e interfaz.
3. Actualización de `docker-compose.yml`.
4. Integración completa en el ecosistema (`gateway`, `manifest.json`, `app-routing.module.ts`, `sesion.component.ts`).
5. Scripts de prueba E2E (`probar_flujo_completo.py`) y de seguridad OWASP (`test_api_security_owasp.py`) pasando al 100%.
```
