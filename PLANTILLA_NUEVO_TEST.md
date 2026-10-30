# Guía y Plantilla de Arquitectura: Creación de Nuevos Tests Geriátricos

Este documento define la estructura estándar, convenciones de nombres, configuraciones críticas, **requisitos innegociables de seguridad (OWASP API Security Top 10)** y pasos de integración para replicar con exactitud el patrón de arquitectura en futuros tests geriátricos (como SARC-F, MNA, Barthel, etc.) dentro del ecosistema INGER.

---

## 1. Estructura de Directorios

Cada nuevo test geriátrico se organiza dentro de la carpeta `microservicios/<nombre-test>/`, y sus suites de prueba automatizadas en `tests/<nombre-test>/`:

```text
tests-geriatricos-sergio-jovany/
├── microservicios/
│   └── <nombre-test>/
│       ├── ms-<nombre-test>/         # Backend: Spring Boot 3.4.x + Java 21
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
│   └── <nombre-test>/
│       ├── probar_flujo_<nombre_test>.py # Plantilla de validación E2E de los 5 endpoints
│       └── test_<nombre_test>_owasp.py   # Suite automatizada de verificación OWASP API Security
│
├── docker-compose.yml            # Orquestador con los servicios de cada test
├── abrir_test.py                 # Acceso rápido en navegador
└── integrar_en_ecosistema.ps1    # Script de integración automática con el ecosistema global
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

### 5.5 Patrón Obligatorio de UI: Barra de Acción Inferior Fija (Bottom Action Bar)

> [!IMPORTANT]
> **Estándar Visual Obligatorio:** Todos los microfrontends (`mf-<nombre-test>`) deben implementar esta barra fija en la parte inferior (`fixed bottom-0 inset-x-0`). Este componente centraliza el progreso y las acciones de guardado/restablecimiento del test clínico, eliminando barras de progreso redundantes y botones dispersos en la cabecera superior.

#### 5.5.1 Anatomía y Funcionalidad de la Barra
1. **Barra de Progreso Integrada (`role="progressbar"`):**
   - Se ubica en el borde superior del contenedor `<aside>`.
   - Posee un ancho dinámico porcentual (`porcentaje = Math.round((totalRespondidas / totalPreguntas) * 100)`).
   - Utiliza transición fluida (`transition-all duration-300 ease-out`).
   - Color dinámico: Café institucional (`bg-[#7B4D29]`) mientras esté incompleto; cambia automáticamente a verde éxito (`bg-[#16A34A]`) al alcanzar el 100% de las preguntas requeridas. Nunca usar rojo para el progreso.

2. **Indicador de Avance de Evaluación:**
   - Detalle claro de avance: `X de Y preguntas` · `Z pendientes` o `Completo para guardar`.
   - **Regla Anti-Slop (No triplicar indicadores):** No colocar píldoras con `%` ni badges redundantes de avance que repitan la misma información de la barra superior.

3. **Métrica Clínica en Tiempo Real (Live Metric):**
   - **En tests cuantitativos** (ej. MNA®-SF, Barthel, Katz, SPPB): Muestra el puntaje acumulado en vivo (ej. `12 / 14 pts`) y su clasificación clínica dinámica en tiempo real (`Normal`, `Riesgo`, `Desnutrición`) a medida que el clínico responde, sin esperar al guardado.
   - **En tests cualitativos o de detección** (ej. Barreras del Entorno): Muestra el conteo de factores detectados en tiempo real (ej. `X factores`).

4. **Botón de Restablecer (`RotateCcw`):**
   - Permite al clínico reiniciar las respuestas tras una confirmación con `window.confirm('¿Desea restablecer todas las respuestas del test?')`.
   - Limpia el estado de respuestas, notas y observaciones, emitiendo una notificación informativa con `toast.info('Formulario restablecido')`.

5. **Botón de Guardar Evaluación (`Send` / `Loader2`):**
   - Altura mínima táctil accesible (mínimo 48px / `tap-target`).
   - Permanece deshabilitado mientras falten preguntas por contestar (`disabled={cargando || !todasRespondidas}`).
   - Al estar habilitado, adopta estrictamente el **color café institucional** (`bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] ring-2 ring-[#B38E5D]/50 text-white`). Prohibido usar rojo/guinda para este botón.
   - Durante la petición asíncrona a la API, muestra spinner animado (`Loader2`) y el texto `Guardando...`.

#### 5.5.2 Reglas de Maquetación y Espaciado en `App.tsx`
Para evitar que la barra fija tape elementos del formulario al final del scroll:
- El elemento `<main>` debe incluir acolchado inferior suficiente: `pb-32`.
- El `<footer>` debe incluir margen inferior responsivo: `mb-20 sm:mb-16`.
- El componente `HeaderEvaluacion.tsx` debe quedar limpio: no debe incluir barra de progreso ni botón de guardado duplicados; únicamente los botones de cabecera como `Historial Paciente` y `Auto-llenar Test`.

#### 5.5.3 Código de Referencia (`App.tsx`)

```tsx
{/* Barra de acción fija inferior con estilo institucional y barra de progreso */}
<aside className="fixed bottom-0 inset-x-0 bg-[#FAF7F2]/95 backdrop-blur-md border-t-2 border-[#B38E5D] shadow-[0_-8px_24px_rgba(43,29,20,0.12)] z-30 transition-all">
  {/* 1. Barra de progreso integrada en el borde superior */}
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
    {/* 2. Indicadores de avance clínico y métrica en vivo */}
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

      {/* Métrica / Contador en vivo */}
      <div className="hidden sm:flex items-center gap-2.5 pl-4 border-l-2 border-[#DDD0BF]">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B4D29]">
            {/* 'Puntaje' o 'Barreras' según el test */}
            Barreras
          </span>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-extrabold text-[#2B1D14] tabular-nums">
              {totalBarreras}
            </span>
            <span className="text-xs font-semibold text-[#5C4331]">
              factores
            </span>
          </div>
        </div>
      </div>
    </div>

    {/* 3. Botones de acción */}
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
        disabled={cargando || !todasRespondidas}
        className={`tap-target px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition-all active:scale-[0.98] shadow-md cursor-pointer ${
          todasRespondidas
            ? 'bg-[#3C2415] hover:bg-[#4F321F] text-white ring-2 ring-[#B38E5D]/50'
            : 'bg-[#C4B5A0] text-[#5C4331] cursor-not-allowed opacity-75'
        }`}
        title={
          todasRespondidas
            ? 'Guardar evaluación clínica'
            : `Responda las ${totalPreguntas} preguntas para guardar`
        }
      >
        {cargando ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-white" />
            <span>Guardando...</span>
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

#### 5.5.4 Modal de Resumen y Resultados Clínicos (`ResumenModal.tsx`)
Todo modal que expone el diagnóstico o análisis clínico post-guardado debe respetar las siguientes directrices de diseño institucional y anti-slop:

1. **Cabecera Contextual Suave:**
   - Fondo arena claro (`bg-[#FAF7F2] border-b border-[#DDD3C4]`).
   - Icono clínico de severidad en caja redondeada con bordes suaves (`p-2.5 rounded-xl border`).
   - Título y subtítulo clínicos oficiales (`text-base font-bold text-[#2B1D14]` y `text-xs text-[#6A5648]`).

2. **Tarjeta de Puntaje Limpia (Anti-AI Slop):**
   - **Prohibido el uso de cápsulas/píldoras (`rounded-full border`)** sobre el puntaje: La categoría diagnóstica se despliega como texto tipográfico limpio con jerarquía (`text-xs font-bold uppercase tracking-wider block`).
   - **Enfoque directo en el puntaje:** Mostrar únicamente el puntaje cuantitativo (`3xl font-black text-[#2B1D14] / 14 puntos`) y el folio de evaluación.
   - **Eliminar textos descriptivos redundantes debajo del puntaje**: Evitar párrafos largos debajo del puntaje principal para mantener el foco en las métricas clínicas.

3. **Acciones del Pie:**
   - Botón de impresión directa accesible (`Printer`).
   - Botón de navegación al historial con icono `History` (`Ver en Historial`).
   - Botón principal "Aceptar" con **color café institucional** (`bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white`).

```tsx
<div className="p-4 bg-[#EDE6DC] border-t border-[#DDD3C4] flex flex-wrap items-center justify-between gap-3">
  {/* Botón de Impresión Directa */}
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
          onCerrar();
          onVerHistorial();
        }}
        className="tap-target inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] font-bold rounded-xl text-xs sm:text-sm leading-none transition-all active:scale-[0.98] cursor-pointer shadow-sm"
      >
        <History className="w-4 h-4 text-[#7B4D29]" aria-hidden="true" />
        <span>Ver en Historial</span>
      </button>
    )}
    <button
      type="button"
      onClick={onCerrar}
      className="tap-target inline-flex items-center justify-center px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white font-bold rounded-xl text-xs sm:text-sm leading-none transition-all active:scale-[0.98] cursor-pointer shadow-sm"
    >
      Aceptar
    </button>
  </div>
</div>
```

#### 5.5.5 Vista de Historial Clínico Completo (`HistorialView.tsx`)
El historial debe diseñarse como una página/vista independiente completa (no como un modal reducido dentro del formulario):

1. **Cabecera de Historial Homogénea:**
   - La fila superior contiene el botón de retorno y la identidad del paciente juntos:
     ```tsx
     <div className="flex items-center gap-2.5 mb-2 flex-wrap">
       <button
         type="button"
         onClick={() => (window.location.href = '/sesion')}
         className="tap-target inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-md text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-[0.98]"
       >
         <ArrowLeft className="w-3.5 h-3.5 text-[#7B4D29]" />
         <span>Volver a Sesión</span>
       </button>
       <span className="inline-flex items-center gap-1.5 bg-[#FAF7F2] border border-[#D5C9B8] px-2.5 py-1 rounded-md text-xs font-semibold text-[#2B1D14]">
         <User className="w-3.5 h-3.5 text-[#7B4D29]" />
         Paciente: <strong className="font-extrabold text-[#2B1D14]">{idPaciente}</strong>
       </span>
     </div>
     ```
   - El título principal (`Historial Clínico: <Nombre del Test>`) debe estar despejado de píldoras o frases redundantes de progreso como "Evaluaciones registradas" debajo del mismo.

2. **Tarjetas de Evaluaciones Históricas:**
   - Diseño limpio y directo: Cada tarjeta contiene únicamente:
     - `Test #ID` (folio monospace)
     - `Fecha de Creación` con icono de calendario (`Calendar`)
     - `Badge de Categoría + Puntaje` (ej. `Normal (13/14 pts)`)
     - Botón `Ver Detalle Completo` con icono `ChevronRight`
   - No saturar la tarjeta del listado con chips de reactivos (`A: 2p, B: 3p...`) ni etiquetas como `Dr(a):`. Toda la inspección exhaustiva se traslada al modal de detalle.

3. **Modal de Detalle Completo:**
   - Se abre al pulsar "Ver Detalle Completo", donde el evaluador puede consultar la ficha completa, notas del geriatra y respuestas específicas a cada ítem clínico.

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

### Pasos de entrega:
1. Microservicio en Spring Boot 3 (Java 21) con los 5 endpoints obligatorios (`/enqueue` con análisis clínico inmediato en `OperationResponseDTO`, `/track`, `/{idTest}`, `/pacientes/{idPaciente}/historial`, `/paciente/{idPaciente}/info`), validación Nimbus ES256, persistencia compacta (máscara de bits + tabla pacientes), migración Flyway y suite completa de tests de seguridad JUnit.
2. Microfrontend en React 18 con Module Federation (`outputModule: true`, `library: { type: 'module' }`, polyfill de `process`), **barra de acción inferior fija obligatoria (`Bottom Action Bar` según sección 5.5)** con barra de progreso integrada, métrica en tiempo real, restablecimiento y botón de guardado accesible (48px tap targets).
3. Actualización de `docker-compose.yml`.
4. Integración completa en el ecosistema (`gateway`, `manifest.json`, `app-routing.module.ts`, `sesion.component.ts`).
5. Scripts de prueba E2E (`probar_flujo_completo.py`) y de seguridad OWASP (`test_api_security_owasp.py`) pasando al 100%.
```
