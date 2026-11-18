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

        String idGeriatra = (jwt != null && jwt.getSubject() != null) ? jwt.getSubject() : "G-010";
        String operationId = (xOperationId != null && !xOperationId.isBlank())
                ? xOperationId
                : ((idempotencyKeyHeader != null && !idempotencyKeyHeader.isBlank())
                ? idempotencyKeyHeader
                : UUID.randomUUID().toString());

        OperationResponseDTO response = diazVeigaService.encolar(payload, idGeriatra, operationId);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(response);
    }

    @GetMapping("/track/{operation_id}")
    public ResponseEntity<TrackResponseDTO> track(
            @PathVariable("operation_id") String operationId,
            @AuthenticationPrincipal Jwt jwt) {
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
        validarPacienteConToken(idPaciente, jwt);
        List<HistorialItemDTO> list = diazVeigaService.obtenerHistorial(idPaciente, page, size);
        return ResponseEntity.ok(list);
    }

    @GetMapping({ "/paciente/{idPaciente}/info", "/pacientes/{idPaciente}/info" })
    public ResponseEntity<PacienteInfoResponseDTO> infoPaciente(
            @PathVariable("idPaciente") String idPaciente,
            @AuthenticationPrincipal Jwt jwt) {
        validarPacienteConToken(idPaciente, jwt);
        PacienteInfoResponseDTO info = diazVeigaService.obtenerInfoPaciente(idPaciente);
        return ResponseEntity.ok(info);
    }

    private void validarRolEvaluador(Jwt jwt) {
        if (jwt == null) {
            return;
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
            throw new AccessDeniedException("Se requiere rol de profesional clínico (GERIATRA/MEDICO/ADMIN) para registrar evaluaciones Díaz-Veiga");
        }
    }

    private void validarPacienteConToken(String idPacienteParam, Jwt jwt) {
        if (jwt == null || idPacienteParam == null) {
            return;
        }
        String callerSubject = jwt.getSubject();
        String claimPac = jwt.getClaimAsString("pac");
        List<String> roles = extraerRoles(jwt);

        boolean esPersonalClinico = roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN") ||
                r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO"))
                || (callerSubject != null && callerSubject.toUpperCase().startsWith("G-"));

        if (esPersonalClinico) {
            return;
        }

        boolean coincideSub = callerSubject != null && callerSubject.equalsIgnoreCase(idPacienteParam);
        boolean coincidePac = claimPac != null && claimPac.equalsIgnoreCase(idPacienteParam);
        if (!coincideSub && !coincidePac) {
            log.warn("Violación BOLA detectada: Usuario {} intentó acceder al paciente {}", callerSubject, idPacienteParam);
            throw new AccessDeniedException("No tiene permiso para acceder a datos de otro paciente");
        }
    }

    private List<String> extraerRoles(Jwt jwt) {
        if (jwt == null) {
            return List.of();
        }
        Object rolesObj = jwt.getClaims().get("roles");
        if (rolesObj instanceof List<?> list) {
            return list.stream().filter(Objects::nonNull).map(Object::toString).toList();
        }
        String roleStr = jwt.getClaimAsString("role");
        if (roleStr != null && !roleStr.isBlank()) {
            return List.of(roleStr);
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
            MethodArgumentNotValidException.class,
            ValidationException.class,
            HttpMessageNotReadableException.class
    })
    public ResponseEntity<Map<String, Object>> handleBadRequest(Exception ex) {
        String msg = ex.getMessage();
        if (ex instanceof MethodArgumentNotValidException manv) {
            msg = manv.getBindingResult().getAllErrors().stream()
                    .map(DefaultMessageSourceResolvable::getDefaultMessage)
                    .filter(Objects::nonNull)
                    .findFirst()
                    .orElse("Datos de solicitud clínica inválidos");
        } else if (ex instanceof HttpMessageNotReadableException) {
            msg = "Formato JSON o tipos de datos inválidos en la solicitud";
        }
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "error", "Solicitud inválida",
                "mensaje", msg != null ? msg : "Solicitud inválida",
                "status", HttpStatus.BAD_REQUEST.value()
        ));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleGenericException(Exception ex) {
        log.error("Excepción no controlada en controlador Díaz-Veiga: {}", ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                "error", "Error interno del servidor",
                "mensaje", "Ocurrió un error procesando la solicitud clínica de Díaz-Veiga",
                "status", HttpStatus.INTERNAL_SERVER_ERROR.value()
        ));
    }
}

