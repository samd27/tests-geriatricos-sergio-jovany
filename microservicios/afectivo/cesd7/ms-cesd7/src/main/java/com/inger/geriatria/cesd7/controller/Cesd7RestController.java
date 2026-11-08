package com.inger.geriatria.cesd7.controller;

import com.inger.geriatria.cesd7.dto.request.TestRequestDTO;
import com.inger.geriatria.cesd7.dto.response.*;
import com.inger.geriatria.cesd7.service.Cesd7Service;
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
import java.util.Map;

@RestController
@RequestMapping("/api/cesd7")
@Validated
@RequiredArgsConstructor
@Slf4j
public class Cesd7RestController {

    private final Cesd7Service cesd7Service;

    @PostMapping("/preview")
    public ResponseEntity<PreviewResponseDTO> preview(
            @Valid @RequestBody TestRequestDTO payload,
            @AuthenticationPrincipal Jwt jwt) {
        validarRolEvaluador(jwt);
        validarPacienteConToken(payload.idPaciente(), jwt);
        PreviewResponseDTO response = cesd7Service.previsualizar(payload);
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

        OperationResponseDTO response = cesd7Service.encolar(payload, idGeriatra, operationId);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(response);
    }

    @GetMapping("/track/{operation_id}")
    public ResponseEntity<TrackResponseDTO> track(
            @PathVariable("operation_id") String operationId,
            @AuthenticationPrincipal Jwt jwt) {
        String callerSubject = (jwt != null) ? jwt.getSubject() : null;
        String callerPaciente = (jwt != null) ? jwt.getClaimAsString("pac") : null;

        return cesd7Service.consultarTrack(operationId, callerSubject, callerPaciente)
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

        return cesd7Service.obtenerDetalle(idTest, idPaciente, idGeriatra, roles)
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
        List<HistorialItemDTO> list = cesd7Service.obtenerHistorial(idPaciente, page, size);
        return ResponseEntity.ok(list);
    }

    @GetMapping({ "/paciente/{idPaciente}/info", "/pacientes/{idPaciente}/info" })
    public ResponseEntity<PacienteInfoResponseDTO> infoPaciente(
            @PathVariable("idPaciente") String idPaciente,
            @AuthenticationPrincipal Jwt jwt) {
        validarPacienteConToken(idPaciente, jwt);
        PacienteInfoResponseDTO info = cesd7Service.obtenerInfoPaciente(idPaciente);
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
                        "Identidad de evaluador invalida para registrar evaluaciones: se requiere rol de evaluador (GERIATRA, MEDICO, ADMIN)");
            }
        }
    }

    private void validarPacienteConToken(String idPaciente, Jwt jwt) {
        if (jwt == null) {
            return;
        }

        String tokenPaciente = jwt.getClaimAsString("pac");
        String subject = jwt.getSubject();
        List<String> roles = extraerRoles(jwt);

        // 1. Si el token está delimitado con el claim "pac", debe coincidir exactamente
        if (tokenPaciente != null && !tokenPaciente.isBlank() && !tokenPaciente.equalsIgnoreCase(idPaciente)) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "El token no autoriza al paciente indicado: " + idPaciente);
        }

        // 2. Si el llamante tiene identidad de paciente, no puede acceder a otros pacientes
        boolean esPaciente = (subject != null && subject.toUpperCase().startsWith("P-")) ||
                roles.stream().anyMatch(r -> r.equalsIgnoreCase("PACIENTE") || r.equalsIgnoreCase("ROLE_PACIENTE"));

        if (esPaciente) {
            String idPacienteToken = (tokenPaciente != null && !tokenPaciente.isBlank()) ? tokenPaciente : subject;
            if (idPacienteToken != null && !idPacienteToken.equalsIgnoreCase(idPaciente)) {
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

    private List<String> extraerRoles(Jwt jwt) {
        if (jwt == null) {
            return java.util.Collections.emptyList();
        }
        List<String> roles = new java.util.ArrayList<>();

        Object rolesClaim = jwt.getClaims().get("roles");
        if (rolesClaim instanceof List<?> list) {
            for (Object item : list) {
                if (item != null)
                    roles.add(item.toString());
            }
        } else if (rolesClaim instanceof String str) {
            roles.addAll(java.util.Arrays.asList(str.split("[,\\s]+")));
        }

        String singleRole = jwt.getClaimAsString("role");
        if (singleRole != null && !singleRole.isBlank()) {
            roles.add(singleRole);
        }

        Object authClaim = jwt.getClaims().get("authorities");
        if (authClaim instanceof List<?> list) {
            for (Object item : list) {
                if (item != null)
                    roles.add(item.toString());
            }
        }

        String scopeClaim = jwt.getClaimAsString("scope");
        if (scopeClaim == null) {
            scopeClaim = jwt.getClaimAsString("scp");
        }
        if (scopeClaim != null && !scopeClaim.isBlank()) {
            roles.addAll(java.util.Arrays.asList(scopeClaim.split("\\s+")));
        }

        return roles;
    }

    @ExceptionHandler(org.springframework.web.bind.MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleMethodArgumentNotValid(
            org.springframework.web.bind.MethodArgumentNotValidException e) {
        String mensaje = e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .findFirst()
                .orElse("Error de validacion en la solicitud");
        return ResponseEntity.badRequest()
                .body(Map.of("error", "Solicitud invalida", "message", mensaje, "detail", mensaje));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(IllegalArgumentException e) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", "Datos invalidos", "message", e.getMessage(), "detail", e.getMessage()));
    }

    @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
    public ResponseEntity<Map<String, String>> handleAccessDenied(org.springframework.security.access.AccessDeniedException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("error", "Acceso denegado", "message", e.getMessage(), "detail", e.getMessage()));
    }
}

