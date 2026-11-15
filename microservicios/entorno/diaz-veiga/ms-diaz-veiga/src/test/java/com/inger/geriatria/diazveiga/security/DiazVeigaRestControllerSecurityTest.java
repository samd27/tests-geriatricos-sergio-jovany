package com.inger.geriatria.diazveiga.security;

import com.inger.geriatria.diazveiga.controller.DiazVeigaRestController;
import com.inger.geriatria.diazveiga.dto.request.RespuestaItemDTO;
import com.inger.geriatria.diazveiga.dto.request.TestRequestDTO;
import com.inger.geriatria.diazveiga.dto.response.OperationResponseDTO;
import com.inger.geriatria.diazveiga.dto.response.PreviewResponseDTO;
import com.inger.geriatria.diazveiga.dto.response.ResultadoDetalleDTO;
import com.inger.geriatria.diazveiga.service.DiazVeigaService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.Jwt;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DiazVeigaRestControllerSecurityTest {

    @Mock
    private DiazVeigaService service;

    private DiazVeigaRestController controller;

    @BeforeEach
    void setUp() {
        controller = new DiazVeigaRestController(service);
    }

    private Jwt crearJwt(String subject, String pacClaim, List<String> roles) {
        Jwt.Builder builder = Jwt.withTokenValue("mock-token")
                .header("alg", "ES256")
                .issuer("tests-geriatricos-auth")
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(3600))
                .subject(subject);

        if (pacClaim != null) {
            builder.claim("pac", pacClaim);
        }
        if (roles != null && !roles.isEmpty()) {
            builder.claim("roles", roles);
        }

        return builder.build();
    }

    private TestRequestDTO crearRequestValido(String idPaciente) {
        return new TestRequestDTO(
                idPaciente,
                LocalDate.now(),
                77,
                null,
                List.of(
                        new RespuestaItemDTO("P1", 2, null),
                        new RespuestaItemDTO("P2", 2, null),
                        new RespuestaItemDTO("P3", 2, null),
                        new RespuestaItemDTO("P4", 2, null)
                )
        );
    }

    @Test
    @DisplayName("API5 (BFLA): /enqueue rechaza a pacientes que intenten registrar evaluaciones")
    void testEnqueueRechazaPaciente() {
        Jwt jwtPaciente = crearJwt("P-001", "P-001", List.of("PACIENTE"));
        TestRequestDTO request = crearRequestValido("P-001");

        assertThrows(AccessDeniedException.class, () ->
                controller.enqueue(request, null, null, jwtPaciente)
        );
        verifyNoInteractions(service);
    }

    @Test
    @DisplayName("API5 (BFLA): /preview rechaza usuarios autenticados sin rol clínico")
    void testPreviewRechazaSinRolClinico() {
        Jwt jwtSinRol = crearJwt("usuario_recepcion", null, Collections.emptyList());
        TestRequestDTO request = crearRequestValido("P-001");

        assertThrows(AccessDeniedException.class, () ->
                controller.preview(request, jwtSinRol)
        );
        verifyNoInteractions(service);
    }

    @Test
    @DisplayName("API1 (BOLA): /historial rechaza paciente intentando consultar otro paciente")
    void testHistorialRechazaPacienteAjeno() {
        Jwt jwtPacienteAtacante = crearJwt("P-002", "P-002", List.of("PACIENTE"));

        assertThrows(AccessDeniedException.class, () ->
                controller.historial("P-001", 1, 50, jwtPacienteAtacante)
        );
        verifyNoInteractions(service);
    }

    @Test
    @DisplayName("API1: /historial permite al paciente consultar su propio historial")
    void testHistorialPermitePacientePropio() {
        Jwt jwtPaciente = crearJwt("P-001", null, Collections.emptyList());
        when(service.obtenerHistorial("P-001", 1, 50)).thenReturn(Collections.emptyList());

        ResponseEntity<?> response = controller.historial("P-001", 1, 50, jwtPaciente);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(service).obtenerHistorial("P-001", 1, 50);
    }

    @Test
    @DisplayName("Autoriza a geriatra para /enqueue y retorna HTTP 202 ACCEPTED")
    void testEnqueuePermiteGeriatra() {
        Jwt jwtGeriatra = crearJwt("G-010", "P-001", List.of("GERIATRA"));
        TestRequestDTO request = crearRequestValido("P-001");

        PreviewResponseDTO preview = new PreviewResponseDTO(
                new ResultadoDetalleDTO(0, "SIN_REDES_ACTIVAS", Map.of(), Map.of(), 77, null),
                "Sin redes sociales activas registradas (0 de 4)",
                "Descripción"
        );
        when(service.encolar(eq(request), eq("G-010"), anyString()))
                .thenReturn(new OperationResponseDTO("received", "op-dv-1", preview));

        ResponseEntity<OperationResponseDTO> response = controller.enqueue(request, null, "op-dv-1", jwtGeriatra);

        assertEquals(HttpStatus.ACCEPTED, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("op-dv-1", response.getBody().operation_id());
    }
}

