package com.inger.geriatria.mna.security;

import com.inger.geriatria.mna.controller.MnaRestController;
import com.inger.geriatria.mna.domain.MnaCalculator;
import com.inger.geriatria.mna.dto.request.RespuestaItemDTO;
import com.inger.geriatria.mna.dto.request.TestRequestDTO;
import com.inger.geriatria.mna.dto.response.OperationResponseDTO;
import com.inger.geriatria.mna.dto.response.PreviewResponseDTO;
import com.inger.geriatria.mna.dto.response.ResultadoDetalleDTO;
import com.inger.geriatria.mna.service.MnaService;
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
class MnaRestControllerSecurityTest {

    @Mock
    private MnaService mnaService;

    @Mock
    private MnaCalculator calculator;

    private MnaRestController controller;

    @BeforeEach
    void setUp() {
        controller = new MnaRestController(mnaService, calculator);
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
                "F1_IMC",
                70.0,
                1.65,
                null,
                "Sin observaciones",
                List.of(
                        new RespuestaItemDTO("ITEM_A", 2, ""),
                        new RespuestaItemDTO("ITEM_B", 3, ""),
                        new RespuestaItemDTO("ITEM_C", 2, ""),
                        new RespuestaItemDTO("ITEM_D", 2, ""),
                        new RespuestaItemDTO("ITEM_E", 2, "")
                )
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

        verifyNoInteractions(mnaService);
    }

    @Test
    @DisplayName("SEC-02: /enqueue permite a geriatra con prefijo G- y paciente correspondiente")
    void testEnqueuePermiteGeriatraValido() {
        Jwt jwtGeriatra = crearJwt("G-010", "P-001", List.of("GERIATRA"));
        TestRequestDTO request = crearRequestValido("P-001");

        when(mnaService.enqueue(eq(request), eq("G-010"), any()))
                .thenReturn(new OperationResponseDTO("accepted", "op-mna-123"));

        ResponseEntity<OperationResponseDTO> response = controller.enqueue(request, null, null, jwtGeriatra);

        assertEquals(HttpStatus.ACCEPTED, response.getStatusCode());
        OperationResponseDTO body = response.getBody();
        assertNotNull(body);
        assertEquals("op-mna-123", body.operation_id());
    }

    @Test
    @DisplayName("SEC-02: /historial deniega acceso a paciente intentando ver historial ajeno sin claim pac")
    void testHistorialRechazaPacienteAjenoSinPacClaim() {
        // Atacante paciente P-002 sin claim pac en su token intenta consultar historial de P-001
        Jwt jwtPacienteAtacante = crearJwt("P-002", null, Collections.emptyList());

        assertThrows(AccessDeniedException.class, () -> {
            controller.historial("P-001", 1, 50, jwtPacienteAtacante);
        }, "Debe denegar acceso cuando el subject del token es un paciente distinto al solicitado");

        verifyNoInteractions(mnaService);
    }

    @Test
    @DisplayName("SEC-02: /historial permite al paciente consultar su propio historial")
    void testHistorialPermitePacientePropio() {
        Jwt jwtPaciente = crearJwt("P-001", null, Collections.emptyList());

        when(mnaService.obtenerHistorial("P-001", 1, 50))
                .thenReturn(Collections.emptyList());

        ResponseEntity<?> response = controller.historial("P-001", 1, 50, jwtPaciente);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(mnaService).obtenerHistorial("P-001", 1, 50);
    }

    @Test
    @DisplayName("SEC-MNA-01: /enqueue rechaza a usuarios autenticados sin rol evaluador clinico (anti-BFLA)")
    void testEnqueueRechazaUsuarioSinRolEvaluador() {
        // Usuario autenticado valido pero sin rol evaluador ni prefijo medico
        Jwt jwtUsuarioNormal = crearJwt("usuario_administrativo", null, Collections.emptyList());
        TestRequestDTO request = crearRequestValido("P-001");

        assertThrows(AccessDeniedException.class, () -> {
            controller.enqueue(request, null, null, jwtUsuarioNormal);
        }, "Debe rechazar solicitudes de registro si el usuario carece de rol de evaluador o identidad medica");

        verifyNoInteractions(mnaService);
    }

    @Test
    @DisplayName("SEC-MNA-04: /historial rechaza a usuarios no pacientes sin rol evaluador clinico")
    void testHistorialRechazaUsuarioSinRolEvaluadorNiPaciente() {
        Jwt jwtUsuarioNormal = crearJwt("usuario_recepcion", null, Collections.emptyList());

        assertThrows(AccessDeniedException.class, () -> {
            controller.historial("P-001", 1, 50, jwtUsuarioNormal);
        }, "Debe denegar acceso a usuarios sin rol medico ni vinculo con el paciente");

        verifyNoInteractions(mnaService);
    }

    @Test
    @DisplayName("SEC-MNA-02: /detalle permite al paciente con sub P-001 sin claim pac resolver su identificador")
    void testDetallePacienteUsaSubjectCuandoFaltaClaimPac() {
        Jwt jwtPaciente = crearJwt("P-001", null, Collections.emptyList());

        when(mnaService.obtenerDetalle(eq(100L), eq("P-001"), isNull(), any()))
                .thenReturn(java.util.Optional.empty());

        ResponseEntity<?> response = controller.detalle(100L, jwtPaciente);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        verify(mnaService).obtenerDetalle(eq(100L), eq("P-001"), isNull(), any());
    }
}

