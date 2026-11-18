package com.inger.geriatria.frail.controller;

import com.inger.geriatria.frail.dto.request.TestRequestDTO;
import com.inger.geriatria.frail.dto.response.*;
import com.inger.geriatria.frail.service.FrailService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/frail")
@Validated
@RequiredArgsConstructor
@Slf4j
public class FrailRestController {

    private final FrailService frailService;

    @PostMapping("/preview")
    public ResponseEntity<PreviewResponseDTO> preview(
            @Valid @RequestBody TestRequestDTO payload,
            @AuthenticationPrincipal Jwt jwt) {
        validarRolEvaluador(jwt);
        validarPacienteConToken(payload.idPaciente(), jwt);
        PreviewResponseDTO response = frailService.previsualizar(payload);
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

        String idGeriatra = (jwt != null && jwt.getSubject() != null && !jwt.getSubject().isBlank())
                ? jwt.getSubject()
                : "G-EVALUADOR";

        String candidateOpId = (xOperationId != null && !xOperationId.isBlank())
                ? xOperationId.trim()
                : ((idempotencyKeyHeader != null && !idempotencyKeyHeader.isBlank())
                ? idempotencyKeyHeader.trim()
                : null);

        String operationId;
        if (candidateOpId != null) {
            if (!candidateOpId.matches("^[a-zA-Z0-9_-]{1,64}$")) {
                throw new IllegalArgumentException("El formato del identificador de operacion es invalido (debe ser alfanumerico, guion o guion bajo, max 64 caracteres)");
            }
            operationId = candidateOpId;
        } else {
            operationId = java.util.UUID.randomUUID().toString();
        }

        OperationResponseDTO response = frailService.encolar(payload, idGeriatra, operationId);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(response);
    }

    @GetMapping("/track/{operation_id}")
    public ResponseEntity<TrackResponseDTO> track(
            @PathVariable("operation_id") String operationId,
            @AuthenticationPrincipal Jwt jwt) {
        String callerSubject = (jwt != null) ? jwt.getSubject() : null;
        String callerPaciente = (jwt != null) ? jwt.getClaimAsString("pac") : null;

        return frailService.consultarTrack(operationId, callerSubject, callerPaciente)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping({ "/{idTest}", "/evaluacion/{idTest}" })
    public ResponseEntity<TestDetalleResponseDTO> detalle(
            @PathVariable("idTest") Long idTest,
            @AuthenticationPrincipal Jwt jwt) {
        String callerSubject = (jwt != null) ? jwt.getSubject() : null;
        String claimPac = (jwt != null) ? jwt.getClaimAsString("pac") : null;
        List<String> roles = extraerRoles(jwt);

        boolean esPaciente = roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("PACIENTE") || r.equalsIgnoreCase("ROLE_PACIENTE"));

        String idPaciente = esPaciente
                ? (claimPac != null && !claimPac.isBlank() ? claimPac : callerSubject)
                : claimPac;
        String idGeriatra = (!esPaciente) ? callerSubject : null;

        return frailService.obtenerDetalle(idTest, idPaciente, idGeriatra, roles)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping({ "/paciente/{idPaciente}/historial", "/pacientes/{idPaciente}/historial" })
    public ResponseEntity<List<HistorialItemDTO>> historial(
            @PathVariable("idPaciente") String idPaciente,
            @RequestParam(name = "page", defaultValue = "1") int page,
            @RequestParam(name = "size", defaultValue = "50") int size,
            @AuthenticationPrincipal Jwt jwt) {
        validarPacienteConToken(idPaciente, jwt);
        List<HistorialItemDTO> list = frailService.obtenerHistorial(idPaciente, page, size);
        return ResponseEntity.ok(list);
    }

    @GetMapping({ "/paciente/{idPaciente}/info", "/pacientes/{idPaciente}/info" })
    public ResponseEntity<PacienteInfoResponseDTO> infoPaciente(
            @PathVariable("idPaciente") String idPaciente,
            @AuthenticationPrincipal Jwt jwt) {
        validarPacienteConToken(idPaciente, jwt);
        PacienteInfoResponseDTO info = frailService.obtenerInfoPaciente(idPaciente);
        return ResponseEntity.ok(info);
    }

    // API5:2023 - BFLA: Rechaza a usuarios sin rol clinico explicito en operaciones de registro o evaluacion
    private void validarRolEvaluador(Jwt jwt) {
        if (jwt == null) {
            throw new AccessDeniedException("Autenticacion requerida para evaluar o registrar en escala FRAIL");
        }

        String subject = jwt.getSubject();
        List<String> roles = extraerRoles(jwt);

        boolean esGeriatraOAdmin = roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") ||
                r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") ||
                r.equalsIgnoreCase("ROLE_MEDICO") ||
                r.equalsIgnoreCase("ADMIN") ||
                r.equalsIgnoreCase("ROLE_ADMIN"));

        boolean esPaciente = roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("PACIENTE") || r.equalsIgnoreCase("ROLE_PACIENTE"));

        if (esPaciente && !esGeriatraOAdmin) {
            log.warn("API5 BFLA: Intento de registro clinico denegado a paciente {}", subject);
            throw new AccessDeniedException("Los pacientes no tienen permiso para registrar ni evaluar la escala FRAIL");
        }

        if (!esGeriatraOAdmin) {
            log.warn("API5 BFLA: Intento de evaluacion sin rol clinico explicito por {}", subject);
            throw new AccessDeniedException("Se requiere rol de profesional clinico verificado (GERIATRA/MEDICO/ADMIN)");
        }
    }

    // API1:2023 - BOLA: Valida que el token autorice el acceso al idPaciente
    private void validarPacienteConToken(String idPaciente, Jwt jwt) {
        if (idPaciente == null || idPaciente.trim().isEmpty()) {
            throw new IllegalArgumentException("El identificador de paciente es obligatorio");
        }

        if (jwt == null) {
            throw new AccessDeniedException("Autenticacion requerida para consultar o registrar datos del paciente");
        }

        String claimPac = jwt.getClaimAsString("pac");
        String subject = jwt.getSubject();
        List<String> roles = extraerRoles(jwt);

        boolean esPersonalClinico = roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") ||
                r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") ||
                r.equalsIgnoreCase("ROLE_MEDICO") ||
                r.equalsIgnoreCase("ADMIN") ||
                r.equalsIgnoreCase("ROLE_ADMIN"));

        if (esPersonalClinico) {
            return;
        }

        boolean coincideClaim = claimPac != null && claimPac.equalsIgnoreCase(idPaciente.trim());
        boolean coincideSubject = subject != null && subject.equalsIgnoreCase(idPaciente.trim());

        if (!coincideClaim && !coincideSubject) {
            log.warn("API1 BOLA: Token de {} no autorizado para operar con paciente {}", subject, idPaciente);
            throw new AccessDeniedException("No esta autorizado para consultar o registrar datos del paciente: " + idPaciente);
        }
    }

    private List<String> extraerRoles(Jwt jwt) {
        if (jwt == null) return List.of();
        Object rolesObj = jwt.getClaims().get("roles");
        if (rolesObj instanceof List<?> list) {
            return list.stream().map(Object::toString).toList();
        } else if (rolesObj instanceof String str) {
            return List.of(str.split("[,\\s]+"));
        }
        String singleRole = jwt.getClaimAsString("role");
        if (singleRole != null) {
            return List.of(singleRole);
        }
        return List.of();
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, Object>> handleAccessDenied(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                "error", "Acceso denegado",
                "mensaje", ex.getMessage(),
                "status", HttpStatus.FORBIDDEN.value()
        ));
    }

    @ExceptionHandler({
            IllegalArgumentException.class,
            org.springframework.web.bind.MethodArgumentNotValidException.class,
            jakarta.validation.ValidationException.class
    })
    public ResponseEntity<Map<String, Object>> handleBadRequest(Exception ex) {
        String msg = ex.getMessage();
        if (ex instanceof org.springframework.web.bind.MethodArgumentNotValidException manv) {
            msg = manv.getBindingResult().getAllErrors().stream()
                    .map(org.springframework.context.support.DefaultMessageSourceResolvable::getDefaultMessage)
                    .filter(java.util.Objects::nonNull)
                    .findFirst()
                    .orElse("Datos de solicitud clinica invalidos");
        }
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "error", "Solicitud invalida",
                "mensaje", msg,
                "status", HttpStatus.BAD_REQUEST.value()
        ));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleGenericException(Exception ex) {
        log.error("Excepcion no controlada en controlador FRAIL: {}", ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                "error", "Error interno del servidor",
                "mensaje", "Ocurrio un error procesando la solicitud clinica de FRAIL",
                "status", HttpStatus.INTERNAL_SERVER_ERROR.value()
        ));
    }
}

