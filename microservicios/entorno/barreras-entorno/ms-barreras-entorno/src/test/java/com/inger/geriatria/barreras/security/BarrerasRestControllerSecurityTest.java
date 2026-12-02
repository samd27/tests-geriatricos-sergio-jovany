package com.inger.geriatria.barreras.security;

import com.inger.geriatria.barreras.controller.BarrerasRestController;
import com.inger.geriatria.barreras.dto.request.RespuestaItemDTO;
import com.inger.geriatria.barreras.dto.request.TestRequestDTO;
import com.inger.geriatria.barreras.dto.response.OperationResponseDTO;
import com.inger.geriatria.barreras.service.BarrerasService;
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

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BarrerasRestControllerSecurityTest {

    @Mock
    private BarrerasService barrerasService;

    private BarrerasRestController controller;

    @BeforeEach
    void setUp() {
        controller = new BarrerasRestController(barrerasService);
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
                "Nota",
                List.of(new RespuestaItemDTO("DOM_ESPACIO_SUFICIENTE", 1, ""))
        );
    }

    @Test
    @DisplayName("SEC-02: /enqueue rechaza a pacientes que intenten registrar evaluaciones (BFLA)")
    void testEnqueueRechazaPaciente() {
        Jwt jwtPaciente = crearJwt("P-001", "P-001", List.of("PACIENTE"));
        TestRequestDTO request = crearRequestValido("P-001");

        assertThrows(AccessDeniedException.class, () -> {
            controller.enqueue(request, null, null, jwtPaciente);
        }, "Un paciente no debe tener permisos para registrar evaluaciones clínicas");

        verifyNoInteractions(barrerasService);
    }

    @Test
    @DisplayName("SEC-02: /enqueue permite a geriatra con prefijo G- y paciente correspondiente")
    void testEnqueuePermiteGeriatraValido() {
        Jwt jwtGeriatra = crearJwt("G-010", "P-001", List.of("GERIATRA"));
        TestRequestDTO request = crearRequestValido("P-001");

        when(barrerasService.enqueue(eq(request), eq("G-010"), any()))
                .thenReturn(new OperationResponseDTO("accepted", "op-123"));

        ResponseEntity<OperationResponseDTO> response = controller.enqueue(request, null, null, jwtGeriatra);

        assertEquals(HttpStatus.ACCEPTED, response.getStatusCode());
        OperationResponseDTO body = response.getBody();
        assertNotNull(body);
        assertEquals("op-123", body.operation_id());
    }

    @Test
    @DisplayName("SEC-02: /historial deniega acceso a paciente intentando ver historial ajeno sin claim pac")
    void testHistorialRechazaPacienteAjenoSinPacClaim() {
        // Atacante paciente P-002 sin claim pac en su token intenta consultar historial de P-001
        Jwt jwtPacienteAtacante = crearJwt("P-002", null, Collections.emptyList());

        assertThrows(AccessDeniedException.class, () -> {
            controller.historial("P-001", 1, 50, jwtPacienteAtacante);
        }, "Debe denegar acceso cuando el subject del token es un paciente distinto al solicitado");

        verifyNoInteractions(barrerasService);
    }

    @Test
    @DisplayName("SEC-02: /historial permite al paciente consultar su propio historial")
    void testHistorialPermitePacientePropio() {
        Jwt jwtPaciente = crearJwt("P-001", null, Collections.emptyList());

        when(barrerasService.obtenerHistorial("P-001", 1, 50))
                .thenReturn(Collections.emptyList());

        ResponseEntity<?> response = controller.historial("P-001", 1, 50, jwtPaciente);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(barrerasService).obtenerHistorial("P-001", 1, 50);
    }

    @Test
    @DisplayName("SEC-02: /historial rechaza cuando claim pac no coincide con idPaciente")
    void testHistorialRechazaPacIncompatible() {
        Jwt jwt = crearJwt("G-010", "P-001", List.of("GERIATRA"));

        assertThrows(AccessDeniedException.class, () -> {
            controller.historial("P-999", 1, 50, jwt);
        }, "Debe rechazar si el token está acotado al paciente P-001 y se intenta consultar P-999");

        verifyNoInteractions(barrerasService);
    }
}
