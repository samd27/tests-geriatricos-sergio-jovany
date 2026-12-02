package com.inger.geriatria.gds15.security;

import com.inger.geriatria.gds15.controller.Gds15RestController;
import com.inger.geriatria.gds15.domain.Gds15Calculator;
import com.inger.geriatria.gds15.domain.Gds15ItemEnum;
import com.inger.geriatria.gds15.dto.request.RespuestaItemDTO;
import com.inger.geriatria.gds15.dto.request.TestRequestDTO;
import com.inger.geriatria.gds15.dto.response.OperationResponseDTO;
import com.inger.geriatria.gds15.service.Gds15Service;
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
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class Gds15RestControllerSecurityTest {

    @Mock
    private Gds15Service gds15Service;

    @Mock
    private Gds15Calculator calculator;

    @Mock
    private com.inger.geriatria.gds15.domain.Gds15Validator validator;

    private Gds15RestController controller;

    @BeforeEach
    void setUp() {
        controller = new Gds15RestController(gds15Service, calculator, validator);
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
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (Gds15ItemEnum item : Gds15ItemEnum.values()) {
            respuestas.add(new RespuestaItemDTO(item.name(), 0, null));
        }
        return new TestRequestDTO(
                idPaciente,
                LocalDate.now(),
                "Sin observaciones",
                respuestas
        );
    }

    @Test
    @DisplayName("SEC-02: /enqueue rechaza a pacientes que intenten registrar evaluaciones (BFLA)")
    void testEnqueueRechazaPaciente() {
        Jwt jwtPaciente = crearJwt("P-001", "P-001", List.of("PACIENTE"));
        TestRequestDTO request = crearRequestValido("P-001");

        assertThrows(AccessDeniedException.class, () -> {
            controller.enqueue(request, null, null, jwtPaciente);
        }, "Un paciente no debe tener permisos para registrar evaluaciones clinicas");

        verifyNoInteractions(gds15Service);
    }

    @Test
    @DisplayName("SEC-02: /enqueue permite a geriatra con prefijo G- y paciente correspondiente")
    void testEnqueuePermiteGeriatraValido() {
        Jwt jwtGeriatra = crearJwt("G-010", "P-001", List.of("GERIATRA"));
        TestRequestDTO request = crearRequestValido("P-001");

        when(gds15Service.enqueue(eq(request), eq("G-010"), any()))
                .thenReturn(new OperationResponseDTO("accepted", "op-gds15-123", null));

        ResponseEntity<OperationResponseDTO> response = controller.enqueue(request, null, null, jwtGeriatra);

        assertEquals(HttpStatus.ACCEPTED, response.getStatusCode());
        OperationResponseDTO body = response.getBody();
        assertNotNull(body);
        assertEquals("op-gds15-123", body.operation_id());
    }

    @Test
    @DisplayName("SEC-02: /historial deniega acceso a paciente intentando ver historial ajeno sin claim pac")
    void testHistorialRechazaPacienteAjenoSinPacClaim() {
        Jwt jwtPacienteAtacante = crearJwt("P-002", null, Collections.emptyList());

        assertThrows(AccessDeniedException.class, () -> {
            controller.historial("P-001", 1, 50, jwtPacienteAtacante);
        }, "Debe denegar acceso cuando el subject del token es un paciente distinto al solicitado");

        verifyNoInteractions(gds15Service);
    }

    @Test
    @DisplayName("SEC-02: /historial permite al paciente consultar su propio historial")
    void testHistorialPermitePacientePropio() {
        Jwt jwtPaciente = crearJwt("P-001", null, Collections.emptyList());

        when(gds15Service.obtenerHistorial("P-001", 1, 50))
                .thenReturn(Collections.emptyList());

        ResponseEntity<?> response = controller.historial("P-001", 1, 50, jwtPaciente);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(gds15Service).obtenerHistorial("P-001", 1, 50);
    }

    @Test
    @DisplayName("SEC-GDS-01: /enqueue rechaza a usuarios autenticados sin rol evaluador clinico (anti-BFLA)")
    void testEnqueueRechazaUsuarioSinRolEvaluador() {
        Jwt jwtUsuarioNormal = crearJwt("usuario_administrativo", null, Collections.emptyList());
        TestRequestDTO request = crearRequestValido("P-001");

        assertThrows(AccessDeniedException.class, () -> {
            controller.enqueue(request, null, null, jwtUsuarioNormal);
        }, "Debe rechazar solicitudes de registro si el usuario carece de rol de evaluador o identidad medica");

        verifyNoInteractions(gds15Service);
    }

    @Test
    @DisplayName("SEC-GDS-04: /historial rechaza a usuarios no pacientes sin rol evaluador clinico")
    void testHistorialRechazaUsuarioSinRolEvaluadorNiPaciente() {
        Jwt jwtUsuarioNormal = crearJwt("usuario_recepcion", null, Collections.emptyList());

        assertThrows(AccessDeniedException.class, () -> {
            controller.historial("P-001", 1, 50, jwtUsuarioNormal);
        }, "Debe denegar acceso a usuarios sin rol medico ni vinculo con el paciente");

        verifyNoInteractions(gds15Service);
    }
}

