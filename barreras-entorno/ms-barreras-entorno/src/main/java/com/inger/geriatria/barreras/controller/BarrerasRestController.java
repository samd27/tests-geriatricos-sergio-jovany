package com.inger.geriatria.barreras.controller;

import com.inger.geriatria.barreras.dto.request.TestRequestDTO;
import com.inger.geriatria.barreras.dto.response.*;
import com.inger.geriatria.barreras.service.BarrerasService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/barreras-entorno")
@RequiredArgsConstructor
public class BarrerasRestController {

    private final BarrerasService barrerasService;

    private static final java.util.regex.Pattern OPERATION_ID_PATTERN = java.util.regex.Pattern.compile("^[a-zA-Z0-9_-]{1,64}$");

    @PostMapping("/preview")
    public ResponseEntity<PreviewResponseDTO> preview(
            @Valid @RequestBody TestRequestDTO request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        validarPacienteConToken(request.idPaciente(), jwt);
        PreviewResponseDTO response = barrerasService.preview(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/enqueue")
    public ResponseEntity<OperationResponseDTO> enqueue(
            @Valid @RequestBody TestRequestDTO request,
            @RequestHeader(value = "X-Operation-Id", required = false) String operacionHeader,
            @AuthenticationPrincipal Jwt jwt
    ) {
        validarPacienteConToken(request.idPaciente(), jwt);
        String idGeriatra = (jwt != null) ? jwt.getSubject() : "G-DEFAULT";

        if (operacionHeader != null && !operacionHeader.isBlank()) {
            if (!OPERATION_ID_PATTERN.matcher(operacionHeader).matches()) {
                throw new IllegalArgumentException("X-Operation-Id invalido: debe tener entre 1 y 64 caracteres alfanumericos, guiones o guiones bajos");
            }
        }

        OperationResponseDTO response = barrerasService.enqueue(request, idGeriatra, operacionHeader);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(response);
    }

    @GetMapping("/track/{operation_id}")
    public ResponseEntity<TrackResponseDTO> track(
            @PathVariable("operation_id") String operationId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        if (operationId == null || !OPERATION_ID_PATTERN.matcher(operationId).matches()) {
            throw new IllegalArgumentException("operation_id invalido");
        }
        TrackResponseDTO response = barrerasService.track(operationId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{idTest}")
    public ResponseEntity<TestDetalleResponseDTO> detalle(
            @PathVariable("idTest") Long idTest,
            @AuthenticationPrincipal Jwt jwt
    ) {
        String idPaciente = (jwt != null) ? jwt.getClaimAsString("pac") : null;
        String idGeriatra = (jwt != null) ? jwt.getSubject() : null;
        return barrerasService.obtenerDetalle(idTest, idPaciente, idGeriatra)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/paciente/{idPaciente}/historial")
    public ResponseEntity<List<HistorialItemDTO>> historial(
            @PathVariable("idPaciente") String idPaciente,
            @RequestParam(name = "page", defaultValue = "1") int page,
            @RequestParam(name = "size", defaultValue = "50") int size,
            @AuthenticationPrincipal Jwt jwt
    ) {
        validarPacienteConToken(idPaciente, jwt);
        List<HistorialItemDTO> list = barrerasService.obtenerHistorial(idPaciente, page, size);
        return ResponseEntity.ok(list);
    }

    private void validarPacienteConToken(String idPaciente, Jwt jwt) {
        if (jwt != null) {
            String tokenPaciente = jwt.getClaimAsString("pac");
            if (tokenPaciente != null && !tokenPaciente.equalsIgnoreCase(idPaciente)) {
                throw new org.springframework.security.access.AccessDeniedException("El token no autoriza al paciente indicado: " + idPaciente);
            }
            if ((jwt.getSubject() == null || jwt.getSubject().isBlank()) && (tokenPaciente == null || tokenPaciente.isBlank())) {
                throw new org.springframework.security.access.AccessDeniedException("Token sin identidad valida (subject o pac requerido)");
            }
        }
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<java.util.Map<String, String>> handleIllegalArgument(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(java.util.Map.of("error", "Solicitud invalida", "message", e.getMessage()));
    }

    @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
    public ResponseEntity<java.util.Map<String, String>> handleAccessDenied(org.springframework.security.access.AccessDeniedException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(java.util.Map.of("error", "Acceso denegado", "message", e.getMessage()));
    }
}
