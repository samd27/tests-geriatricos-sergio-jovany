package com.inger.geriatria.oars.controller;

import com.inger.geriatria.oars.dto.request.TestRequestDTO;
import com.inger.geriatria.oars.dto.response.*;
import com.inger.geriatria.oars.service.OarsService;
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
@RequestMapping("/api/oars")
@Validated
@RequiredArgsConstructor
@Slf4j
public class OarsRestController {

    private final OarsService oarsService;

    @PostMapping("/preview")
    public ResponseEntity<PreviewResponseDTO> preview(
            @Valid @RequestBody TestRequestDTO payload,
            @AuthenticationPrincipal Jwt jwt) {
        validarRolEvaluador(jwt);
        validarPacienteConToken(payload.idPaciente(), jwt);
        PreviewResponseDTO response = oarsService.previsualizar(payload);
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
                : null;
        if (idGeriatra == null) {
            throw new AccessDeniedException("No se encontró el identificador del profesional en el token");
        }

        String rawOpId = (xOperationId != null && !xOperationId.isBlank())
                ? xOperationId
                : ((idempotencyKeyHeader != null && !idempotencyKeyHeader.isBlank())
                ? idempotencyKeyHeader
                : java.util.UUID.randomUUID().toString());

        if (rawOpId.length() > 64 || !rawOpId.matches("^[a-zA-Z0-9_-]+$")) {
            throw new IllegalArgumentException("Identificador de operacion invalido: debe ser alfanumerico con maximo 64 caracteres");
        }
        String operationId = rawOpId;

        OperationResponseDTO response = oarsService.encolar(payload, idGeriatra, operationId);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(response);
    }

    @GetMapping("/track/{operation_id}")
    public ResponseEntity<TrackResponseDTO> track(
            @PathVariable("operation_id") String operationId,
            @AuthenticationPrincipal Jwt jwt) {
        if (operationId == null || operationId.length() > 64 || !operationId.matches("^[a-zA-Z0-9_-]+$")) {
            throw new IllegalArgumentException("Identificador de operacion invalido");
        }
        String callerSubject = (jwt != null) ? jwt.getSubject() : null;
        String callerPaciente = (jwt != null) ? jwt.getClaimAsString("pac") : null;

        return oarsService.consultarTrack(operationId, callerSubject, callerPaciente)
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

        return oarsService.obtenerDetalle(idTest, idPaciente, idGeriatra, roles)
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
        List<HistorialItemDTO> list = oarsService.obtenerHistorial(idPaciente, page, size);
        return ResponseEntity.ok(list);
    }

    @GetMapping({ "/paciente/{idPaciente}/info", "/pacientes/{idPaciente}/info" })
    public ResponseEntity<PacienteInfoResponseDTO> infoPaciente(
            @PathVariable("idPaciente") String idPaciente,
            @AuthenticationPrincipal Jwt jwt) {
        validarPacienteConToken(idPaciente, jwt);
        PacienteInfoResponseDTO info = oarsService.obtenerInfoPaciente(idPaciente);
        return ResponseEntity.ok(info);
    }

    private void validarRolEvaluador(Jwt jwt) {
        if (jwt == null) {
            throw new AccessDeniedException("Autenticacion requerida para evaluar o previsualizar OARS");
        }
        List<String> roles = extraerRoles(jwt);
        String subject = jwt.getSubject() != null ? jwt.getSubject().toUpperCase() : "";

        boolean esEvaluador = subject.startsWith("G-") ||
                roles.stream().anyMatch(r ->
                        r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                        r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO") ||
                        r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN")
                );

        if (!esEvaluador) {
            throw new AccessDeniedException("Se requiere rol de evaluador clinico (GERIATRA, MEDICO o ADMIN)");
        }
    }

    private void validarPacienteConToken(String idPacienteParam, Jwt jwt) {
        if (jwt == null || idPacienteParam == null || idPacienteParam.isBlank()) {
            throw new AccessDeniedException("Token de autenticacion e identificador de paciente requeridos");
        }
        String callerSubject = jwt.getSubject();
        String claimPac = jwt.getClaimAsString("pac");
        List<String> roles = extraerRoles(jwt);

        boolean esAdmin = roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN"));
        if (esAdmin) {
            return;
        }

        boolean esClinico = (callerSubject != null && callerSubject.toUpperCase().startsWith("G-")) ||
                roles.stream().anyMatch(r ->
                        r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                        r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO"));
        if (esClinico) {
            return;
        }

        boolean esPaciente = (callerSubject != null && callerSubject.toUpperCase().startsWith("P-")) ||
                roles.stream().anyMatch(r -> r.equalsIgnoreCase("PACIENTE") || r.equalsIgnoreCase("ROLE_PACIENTE"));

        if (esPaciente) {
            boolean coincideSub = callerSubject != null && callerSubject.equalsIgnoreCase(idPacienteParam);
            boolean coincidePac = claimPac != null && claimPac.equalsIgnoreCase(idPacienteParam);
            if (!coincideSub && !coincidePac) {
                log.warn("Violacion BOLA detectada: Paciente {} intento acceder al paciente {}", callerSubject, idPacienteParam);
                throw new AccessDeniedException("No tiene permiso para acceder a datos de otro paciente");
            }
            return;
        }

        log.warn("Acceso denegado a datos del paciente {}: sujeto={}, roles={}", idPacienteParam, callerSubject, roles);
        throw new AccessDeniedException("No posee privilegios clinicos ni autorizacion para acceder a los datos de este paciente");
    }

    private List<String> extraerRoles(Jwt jwt) {
        if (jwt == null) {
            return List.of();
        }
        Object rolesObj = jwt.getClaims().get("roles");
        if (rolesObj instanceof List<?> list) {
            return list.stream().filter(java.util.Objects::nonNull).map(Object::toString).toList();
        }
        String roleStr = jwt.getClaimAsString("role");
        if (roleStr != null && !roleStr.isBlank()) {
            return List.of(roleStr);
        }
        return List.of();
    }
}

