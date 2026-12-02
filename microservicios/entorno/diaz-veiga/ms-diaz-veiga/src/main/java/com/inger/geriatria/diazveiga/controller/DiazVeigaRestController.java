package com.inger.geriatria.diazveiga.controller;

import com.inger.geriatria.diazveiga.dto.request.TestRequestDTO;
import com.inger.geriatria.diazveiga.dto.response.*;
import com.inger.geriatria.diazveiga.service.DiazVeigaService;
import jakarta.validation.Valid;
import jakarta.validation.ValidationException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.support.DefaultMessageSourceResolvable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

@RestController
@RequestMapping("/api/diaz-veiga")
@Validated
@RequiredArgsConstructor
@Slf4j
public class DiazVeigaRestController {

    private final DiazVeigaService diazVeigaService;

    @PostMapping("/preview")
    public ResponseEntity<PreviewResponseDTO> preview(
            @Valid @RequestBody TestRequestDTO payload,
            @AuthenticationPrincipal Jwt jwt) {
        validarRolEvaluador(jwt);
        validarPacienteConToken(payload.idPaciente(), jwt);
        PreviewResponseDTO response = diazVeigaService.previsualizar(payload);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/enqueue")
    public ResponseEntity<OperationResponseDTO> enqueue(
            @Valid @RequestBody TestRequestDTO payload,
            @RequestHeader(name = "idempotency-key", required = false) String idempotencyKeyHeader,
            @RequestHeader(name = "X-Operation-Id", required = false) String xOperationId,
            @AuthenticationPrincipal Jwt jwt) {
        validarRolEvaluador(jwt);
        validarPacienteConToken(payload.idPaciente(), jwt);

        String idGeriatra = resolverIdGeriatra(jwt);
        String operationId = resolverOperationId(xOperationId, idempotencyKeyHeader);

        OperationResponseDTO response = diazVeigaService.encolar(payload, idGeriatra, operationId);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(response);
    }

    @GetMapping("/track/{operation_id}")
    public ResponseEntity<TrackResponseDTO> track(
            @PathVariable("operation_id") String operationId,
            @AuthenticationPrincipal Jwt jwt) {
        if (jwt == null) {
            throw new org.springframework.security.access.AccessDeniedException("Token de autenticacion requerido");
        }
        if (operationId == null || !OPERATION_ID_PATTERN.matcher(operationId).matches()) {
            throw new IllegalArgumentException("operation_id invalido");
        }
        String callerSubject = (jwt != null) ? jwt.getSubject() : null;
        String callerPaciente = (jwt != null) ? jwt.getClaimAsString("pac") : null;

        return diazVeigaService.consultarTrack(operationId, callerSubject, callerPaciente)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping({ "/{idTest}", "/evaluacion/{idTest}" })
    public ResponseEntity<TestDetalleResponseDTO> detalle(
            @PathVariable("idTest") Long idTest,
            @AuthenticationPrincipal Jwt jwt) {
        if (jwt == null) {
            throw new org.springframework.security.access.AccessDeniedException("Token de autenticacion requerido");
        }
        String callerSubject = (jwt != null) ? jwt.getSubject() : null;
        String claimPac = (jwt != null) ? jwt.getClaimAsString("pac") : null;
        List<String> roles = extraerRoles(jwt);

        boolean esPaciente = (callerSubject != null && callerSubject.toUpperCase().startsWith("P-")) ||
                roles.stream().anyMatch(r -> r.equalsIgnoreCase("PACIENTE") || r.equalsIgnoreCase("ROLE_PACIENTE"));

        String idPaciente = esPaciente
                ? (claimPac != null && !claimPac.isBlank() ? claimPac : callerSubject)
                : claimPac;
        String idGeriatra = (!esPaciente) ? callerSubject : null;

        return diazVeigaService.obtenerDetalle(idTest, idPaciente, idGeriatra, roles)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping({ "/paciente/{idPaciente}/historial", "/pacientes/{idPaciente}/historial" })
    public ResponseEntity<List<HistorialItemDTO>> historial(
            @PathVariable("idPaciente") String idPaciente,
            @RequestParam(name = "page", defaultValue = "1") int page,
            @RequestParam(name = "size", defaultValue = "50") int size,
            @AuthenticationPrincipal Jwt jwt) {
        validarAccesoHistorial(idPaciente, jwt);
        List<HistorialItemDTO> list = diazVeigaService.obtenerHistorial(idPaciente, page, size);
        return ResponseEntity.ok(list);
    }

    @GetMapping({ "/paciente/{idPaciente}/info", "/pacientes/{idPaciente}/info" })
    public ResponseEntity<PacienteInfoResponseDTO> infoPaciente(
            @PathVariable("idPaciente") String idPaciente,
            @AuthenticationPrincipal Jwt jwt) {
        validarAccesoHistorial(idPaciente, jwt);
        PacienteInfoResponseDTO info = diazVeigaService.obtenerInfoPaciente(idPaciente);
        return ResponseEntity.ok(info);
    }

    private static final java.util.regex.Pattern OPERATION_ID_PATTERN = java.util.regex.Pattern.compile("^[a-zA-Z0-9_-]{1,64}$");

    private void validarRolEvaluador(Jwt jwt) {
        if (jwt == null) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Token de autenticacion requerido para registrar o previsualizar evaluaciones");
        }
        List<String> roles = extraerRoles(jwt);
        boolean esEvaluadorAutorizado = tieneRolEvaluador(roles);
        boolean esPaciente = roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("PACIENTE") || r.equalsIgnoreCase("ROLE_PACIENTE"));

        if (esPaciente && !esEvaluadorAutorizado) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Los pacientes no estan autorizados para registrar o previsualizar evaluaciones clinicas");
        }
        if (!esEvaluadorAutorizado) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Identidad de evaluador invalida: se requiere rol explicito (GERIATRA, MEDICO, EVALUADOR, ADMIN)");
        }
    }

    private void validarAccesoHistorial(String idPaciente, Jwt jwt) {
        validarPacienteConToken(idPaciente, jwt);

        String subject = jwt.getSubject();
        List<String> roles = extraerRoles(jwt);
        boolean esPaciente = (subject != null && subject.toUpperCase().startsWith("P-")) ||
                roles.stream().anyMatch(r -> r.equalsIgnoreCase("PACIENTE") || r.equalsIgnoreCase("ROLE_PACIENTE"));

        if (!esPaciente && !tieneRolEvaluador(roles)) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Acceso denegado: se requiere rol de evaluador clinico (GERIATRA, MEDICO, EVALUADOR, ADMIN)");
        }
    }

    private void validarPacienteConToken(String idPaciente, Jwt jwt) {
        if (jwt == null) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Token de autenticacion requerido");
        }
        if (idPaciente == null || idPaciente.isBlank()) {
            throw new IllegalArgumentException("El identificador de paciente es obligatorio");
        }

        String idPac = idPaciente.trim();
        String tokenPaciente = jwt.getClaimAsString("pac");
        String subject = jwt.getSubject();
        List<String> roles = extraerRoles(jwt);

        // 1. API1:2023 - BOLA: Si el token esta delimitado con el claim "pac", debe coincidir exactamente
        if (tokenPaciente != null && !tokenPaciente.isBlank() && !tokenPaciente.equalsIgnoreCase(idPac)) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "El token no autoriza al paciente indicado: " + idPac);
        }

        // 2. Si el llamante tiene identidad de paciente, solo puede acceder a su propio expediente
        boolean esPaciente = (subject != null && subject.toUpperCase().startsWith("P-")) ||
                roles.stream().anyMatch(r -> r.equalsIgnoreCase("PACIENTE") || r.equalsIgnoreCase("ROLE_PACIENTE"));

        if (esPaciente) {
            String idPacienteToken = (tokenPaciente != null && !tokenPaciente.isBlank()) ? tokenPaciente.trim() : subject;
            if (idPacienteToken == null || !idPacienteToken.equalsIgnoreCase(idPac)) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "Acceso denegado: un paciente solo puede consultar o gestionar su propia informacion");
            }
        }

        // 3. Verificar que exista un sujeto o pac
        if ((subject == null || subject.isBlank()) && (tokenPaciente == null || tokenPaciente.isBlank())) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Token sin identidad valida (subject o pac requerido)");
        }
    }

    private boolean tieneRolEvaluador(List<String> roles) {
        return roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO") ||
                r.equalsIgnoreCase("EVALUADOR") || r.equalsIgnoreCase("ROLE_EVALUADOR") ||
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN"));
    }

    private String resolverIdGeriatra(Jwt jwt) {
        if (jwt == null) {
            throw new org.springframework.security.access.AccessDeniedException("Token de autenticacion requerido");
        }
        String sub = jwt.getSubject();
        if (sub != null && !sub.isBlank()) {
            return sub;
        }
        String username = jwt.getClaimAsString("username");
        if (username != null && !username.isBlank()) {
            return username;
        }
        throw new org.springframework.security.access.AccessDeniedException("Identidad de evaluador no encontrada en el token");
    }

    private String resolverOperationId(String xOperationId, String idempotencyKeyHeader) {
        if (xOperationId != null && !xOperationId.isBlank()) {
            String trimmed = xOperationId.trim();
            if (!OPERATION_ID_PATTERN.matcher(trimmed).matches()) {
                throw new IllegalArgumentException(
                        "El encabezado X-Operation-Id debe contener entre 1 y 64 caracteres alfanumericos, guiones o guiones bajos");
            }
            return trimmed;
        }
        if (idempotencyKeyHeader != null && !idempotencyKeyHeader.isBlank()) {
            String trimmed = idempotencyKeyHeader.trim();
            if (!OPERATION_ID_PATTERN.matcher(trimmed).matches()) {
                throw new IllegalArgumentException(
                        "El encabezado idempotency-key debe contener entre 1 y 64 caracteres alfanumericos, guiones o guiones bajos");
            }
            return trimmed;
        }
        return java.util.UUID.randomUUID().toString();
    }

    private List<String> extraerRoles(Jwt jwt) {
        if (jwt == null) {
            return java.util.Collections.emptyList();
        }
        List<String> roles = new java.util.ArrayList<>();

        Object rolesClaim = jwt.getClaims().get("roles");
        if (rolesClaim instanceof List<?> list) {
            for (Object item : list) {
                if (item != null && !item.toString().isBlank()) {
                    roles.add(item.toString().trim());
                }
            }
        } else if (rolesClaim instanceof String str && !str.isBlank()) {
            roles.addAll(java.util.Arrays.asList(str.trim().split("[,\s]+")));
        }

        String singleRole = jwt.getClaimAsString("role");
        if (singleRole != null && !singleRole.isBlank()) {
            roles.add(singleRole.trim());
        }

        Object authClaim = jwt.getClaims().get("authorities");
        if (authClaim instanceof List<?> list) {
            for (Object item : list) {
                if (item != null && !item.toString().isBlank()) {
                    roles.add(item.toString().trim());
                }
            }
        }

        String scopeClaim = jwt.getClaimAsString("scope");
        if (scopeClaim == null) {
            scopeClaim = jwt.getClaimAsString("scp");
        }
        if (scopeClaim != null && !scopeClaim.isBlank()) {
            roles.addAll(java.util.Arrays.asList(scopeClaim.trim().split("\s+")));
        }

        return roles;
    }

    @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
    public ResponseEntity<java.util.Map<String, Object>> handleAccessDenied(
            org.springframework.security.access.AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(java.util.Map.of(
                "error", "Acceso denegado",
                "message", ex.getMessage() != null ? ex.getMessage() : "Acceso denegado",
                "mensaje", ex.getMessage() != null ? ex.getMessage() : "Acceso denegado",
                "detail", ex.getMessage() != null ? ex.getMessage() : "Acceso denegado",
                "status", HttpStatus.FORBIDDEN.value()
        ));
    }

    @ExceptionHandler({
            IllegalArgumentException.class,
            org.springframework.web.bind.MethodArgumentNotValidException.class,
            jakarta.validation.ValidationException.class,
            org.springframework.http.converter.HttpMessageNotReadableException.class
    })
    public ResponseEntity<java.util.Map<String, Object>> handleBadRequest(Exception ex) {
        String msg = ex.getMessage();
        if (ex instanceof org.springframework.web.bind.MethodArgumentNotValidException manv) {
            msg = manv.getBindingResult().getFieldErrors().stream()
                    .map(err -> err.getField() + ": " + err.getDefaultMessage())
                    .findFirst()
                    .orElse("Error de validacion en la solicitud");
        } else if (ex instanceof org.springframework.http.converter.HttpMessageNotReadableException) {
            msg = "Formato JSON o tipos de datos invalidos en la solicitud";
        }
        String safeMsg = msg != null ? msg : "Solicitud invalida";
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(java.util.Map.of(
                "error", "Solicitud invalida",
                "message", safeMsg,
                "mensaje", safeMsg,
                "detail", safeMsg,
                "status", HttpStatus.BAD_REQUEST.value()
        ));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<java.util.Map<String, Object>> handleGenericException(Exception ex) {
        log.error("Error interno no controlado en controlador REST: {}", ex.getMessage(), ex);
        String safeMsg = "Ocurrio un error inesperado al procesar la solicitud.";
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(java.util.Map.of(
                "error", "Error interno del servidor",
                "message", safeMsg,
                "mensaje", safeMsg,
                "status", HttpStatus.INTERNAL_SERVER_ERROR.value()
        ));
    }
}
