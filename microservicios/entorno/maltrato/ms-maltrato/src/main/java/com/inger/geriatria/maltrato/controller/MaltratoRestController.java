package com.inger.geriatria.maltrato.controller;

import com.inger.geriatria.maltrato.dto.request.TestRequestDTO;
import com.inger.geriatria.maltrato.dto.response.*;
import com.inger.geriatria.maltrato.service.MaltratoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/maltrato")
@Validated
@RequiredArgsConstructor
@Slf4j
public class MaltratoRestController {

    private final MaltratoService maltratoService;

    @PostMapping("/preview")
    public ResponseEntity<PreviewResponseDTO> preview(
            @Valid @RequestBody TestRequestDTO payload,
            @AuthenticationPrincipal Jwt jwt) {
        validarRolEvaluador(jwt);
        validarPacienteConToken(payload.idPaciente(), jwt);
        PreviewResponseDTO response = maltratoService.previsualizar(payload);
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

        String idGeriatra = (jwt != null && jwt.getSubject() != null) ? jwt.getSubject() : "G-010";
        String operationId = (xOperationId != null && !xOperationId.isBlank())
                ? xOperationId
                : ((idempotencyKeyHeader != null && !idempotencyKeyHeader.isBlank())
                ? idempotencyKeyHeader
                : java.util.UUID.randomUUID().toString());

        OperationResponseDTO response = maltratoService.encolar(payload, idGeriatra, operationId);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(response);
    }

    @GetMapping("/track/{operation_id}")
    public ResponseEntity<TrackResponseDTO> track(
            @PathVariable("operation_id") String operationId,
            @AuthenticationPrincipal Jwt jwt) {
        String callerSubject = (jwt != null) ? jwt.getSubject() : null;
        String callerPaciente = (jwt != null) ? jwt.getClaimAsString("pac") : null;

        return maltratoService.consultarTrack(operationId, callerSubject, callerPaciente)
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

        boolean esPaciente = (callerSubject != null && callerSubject.toUpperCase().startsWith("P-")) ||
                roles.stream().anyMatch(r -> r.equalsIgnoreCase("PACIENTE") || r.equalsIgnoreCase("ROLE_PACIENTE"));

        String idPaciente = esPaciente
                ? (claimPac != null && !claimPac.isBlank() ? claimPac : callerSubject)
                : claimPac;
        String idGeriatra = (!esPaciente) ? callerSubject : null;

        return maltratoService.obtenerDetalle(idTest, idPaciente, idGeriatra, roles)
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
        List<HistorialItemDTO> list = maltratoService.obtenerHistorial(idPaciente, page, size);
        return ResponseEntity.ok(list);
    }

    @GetMapping({ "/paciente/{idPaciente}/info", "/pacientes/{idPaciente}/info" })
    public ResponseEntity<PacienteInfoResponseDTO> infoPaciente(
            @PathVariable("idPaciente") String idPaciente,
            @AuthenticationPrincipal Jwt jwt) {
        validarPacienteConToken(idPaciente, jwt);
        PacienteInfoResponseDTO info = maltratoService.obtenerInfoPaciente(idPaciente);
        return ResponseEntity.ok(info);
    }

    private void validarRolEvaluador(Jwt jwt) {
        if (jwt != null) {
            String subject = jwt.getSubject();
            List<String> roles = extraerRoles(jwt);

            boolean esGeriatraOAdmin = roles.stream().anyMatch(r ->
                    r.equalsIgnoreCase("GERIATRA") ||
                    r.equalsIgnoreCase("ROLE_GERIATRA") ||
                    r.equalsIgnoreCase("MEDICO") ||
                    r.equalsIgnoreCase("ROLE_MEDICO") ||
                    r.equalsIgnoreCase("ADMIN") ||
                    r.equalsIgnoreCase("ROLE_ADMIN"));

            boolean tienePrefijoGeriatra = subject != null && (
                    subject.toUpperCase().startsWith("G-") ||
                    subject.toUpperCase().startsWith("MED-") ||
                    subject.toUpperCase().startsWith("DOC-"));

            boolean esPaciente = (subject != null && subject.toUpperCase().startsWith("P-")) ||
                    roles.stream().anyMatch(r -> r.equalsIgnoreCase("PACIENTE") || r.equalsIgnoreCase("ROLE_PACIENTE"));

            if (esPaciente && !esGeriatraOAdmin) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "Los pacientes no están autorizados para registrar o previsualizar evaluaciones clínicas");
            }

            if (!esGeriatraOAdmin && !tienePrefijoGeriatra) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "Identidad de evaluador invalida: se requiere rol de evaluador (GERIATRA, MEDICO, ADMIN)");
            }
        }
    }

    private void validarPacienteConToken(String idPaciente, Jwt jwt) {
        if (jwt == null) {
            return;
        }

        String tokenPaciente = jwt.getClaimAsString("pac");
        String subject = jwt.getSubject();

        if (tokenPaciente != null && !tokenPaciente.isBlank()) {
            if (!tokenPaciente.equalsIgnoreCase(idPaciente)) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "El token no autoriza operaciones sobre el paciente indicado");
            }
        } else if (subject != null && subject.toUpperCase().startsWith("P-")) {
            if (!subject.equalsIgnoreCase(idPaciente)) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "El paciente autenticado solo puede consultar su propio expediente");
            }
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

    @ExceptionHandler(org.springframework.web.bind.MethodArgumentNotValidException.class)
    public ResponseEntity<java.util.Map<String, String>> handleMethodArgumentNotValid(
            org.springframework.web.bind.MethodArgumentNotValidException e) {
        String mensaje = e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .findFirst()
                .orElse("Error de validacion en la solicitud");
        return ResponseEntity.badRequest()
                .body(java.util.Map.of("error", "Solicitud invalida", "message", mensaje, "detail", mensaje));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<java.util.Map<String, String>> handleIllegalArgument(IllegalArgumentException e) {
        return ResponseEntity.badRequest()
                .body(java.util.Map.of("error", "Datos invalidos", "message", e.getMessage(), "detail", e.getMessage()));
    }

    @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
    public ResponseEntity<java.util.Map<String, String>> handleAccessDenied(org.springframework.security.access.AccessDeniedException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(java.util.Map.of("error", "Acceso denegado", "message", e.getMessage(), "detail", e.getMessage()));
    }
}

