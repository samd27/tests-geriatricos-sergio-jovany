package com.inger.geriatria.gds15.security;

import com.inger.geriatria.gds15.domain.Gds15Calculator;
import com.inger.geriatria.gds15.domain.Gds15Validator;
import com.inger.geriatria.gds15.dto.response.HistorialItemDTO;
import com.inger.geriatria.gds15.dto.response.PreviewResponseDTO;
import com.inger.geriatria.gds15.dto.response.ResultadoDetalleDTO;
import com.inger.geriatria.gds15.dto.response.TestDetalleResponseDTO;
import com.inger.geriatria.gds15.dto.response.TrackResponseDTO;
import com.inger.geriatria.gds15.entity.InboxEventEntity;
import com.inger.geriatria.gds15.entity.TestGds15Entity;
import com.inger.geriatria.gds15.repository.InboxEventRepository;
import com.inger.geriatria.gds15.repository.PacienteRepository;
import com.inger.geriatria.gds15.repository.TestGds15Repository;
import com.inger.geriatria.gds15.service.Gds15Producer;
import com.inger.geriatria.gds15.service.Gds15Service;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class Gds15SecurityTest {

    @Mock
    private Gds15Validator validator;

    @Mock
    private Gds15Calculator calculator;

    @Mock
    private InboxEventRepository inboxEventRepository;

    @Mock
    private TestGds15Repository testGds15Repository;

    @Mock
    private PacienteRepository pacienteRepository;

    @Mock
    private Gds15Producer producer;

    private Gds15Service gds15Service;

    @BeforeEach
    void setUp() {
        gds15Service = new Gds15Service(
                validator,
                calculator,
                inboxEventRepository,
                testGds15Repository,
                pacienteRepository,
                producer
        );
    }

    @Test
    @DisplayName("SEC-01: Evita BOLA/IDOR cuando paciente intenta consultar test de GDS-15 ajeno")
    void testEvitaBolaPacienteAjeno() {
        Long idTest = 100L;
        String idPacienteAjeno = "P-002";

        when(testGds15Repository.findByIdTestAndUidPaciente(idTest, idPacienteAjeno))
                .thenReturn(Optional.empty());

        Optional<TestDetalleResponseDTO> resultado = gds15Service.obtenerDetalle(idTest, idPacienteAjeno, null);

        assertTrue(resultado.isEmpty(), "No debe retornar detalle si el idTest no pertenece al paciente indicado");
        verify(testGds15Repository, never()).findById(anyLong());
    }

    @Test
    @DisplayName("SEC-01: Retorna test si idPaciente coincide con el registro")
    void testPermitePacienteTitular() {
        Long idTest = 100L;
        String idPaciente = "P-001";

        TestGds15Entity entity = TestGds15Entity.builder()
                .idTest(idTest)
                .idPacienteLocal(1L)
                .uidPaciente(idPaciente)
                .idGeriatra("G-010")
                .fechaCreacion(LocalDate.now())
                .puntuacionTotal(3)
                .categoriaDepresion("NORMAL")
                .interpretacion("Estado afectivo normal")
                .descripcion("Detalle")
                .respuestasBinarias(0L)
                .build();

        when(testGds15Repository.findByIdTestAndUidPaciente(idTest, idPaciente))
                .thenReturn(Optional.of(entity));
        when(calculator.calcular(anyList(), any()))
                .thenReturn(new PreviewResponseDTO(
                        new ResultadoDetalleDTO(3, "NORMAL", java.util.Collections.emptyMap(), null),
                        "Estado afectivo normal",
                        "Detalle"
                ));

        Optional<TestDetalleResponseDTO> resultado = gds15Service.obtenerDetalle(idTest, idPaciente, null);

        assertTrue(resultado.isPresent());
        assertEquals(idPaciente, resultado.get().idPaciente());
        assertEquals(3, resultado.get().puntuacionTotal());
    }

    @Test
    @DisplayName("SEC-03: /track/{operation_id} bloquea consultas de usuarios no autorizados (anti-BOLA)")
    void testTrackDeniegaUsuarioAjeno() {
        String idOp = "op-gds15-xyz";
        InboxEventEntity inbox = InboxEventEntity.builder()
                .idOperacion(idOp)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("processing")
                .payload("{}")
                .build();

        when(inboxEventRepository.findByIdOperacion(idOp)).thenReturn(Optional.of(inbox));

        assertThrows(AccessDeniedException.class, () -> {
            gds15Service.track(idOp, "G-ATACANTE", null);
        }, "Debe lanzar AccessDeniedException cuando un usuario ajeno intenta rastrear la operacion");

        assertThrows(AccessDeniedException.class, () -> {
            gds15Service.track(idOp, "P-OTRO", "P-OTRO");
        }, "Debe denegar acceso cuando el titular o paciente no coinciden");
    }

    @Test
    @DisplayName("SEC-03: /track/{operation_id} permite consulta al creador legítimo o al paciente titular")
    void testTrackPermiteCreadorOTitular() {
        String idOp = "op-gds15-legitima";
        InboxEventEntity inbox = InboxEventEntity.builder()
                .idOperacion(idOp)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("done")
                .idTest(456L)
                .payload("{}")
                .build();

        when(inboxEventRepository.findByIdOperacion(idOp)).thenReturn(Optional.of(inbox));

        Optional<TrackResponseDTO> resCreador = gds15Service.track(idOp, "G-010", null);
        assertTrue(resCreador.isPresent());
        assertEquals("done", resCreador.get().estado());
        assertEquals(456L, resCreador.get().idTest());

        Optional<TrackResponseDTO> resPaciente = gds15Service.track(idOp, "P-001", "P-001");
        assertTrue(resPaciente.isPresent());
        assertEquals("done", resPaciente.get().estado());
    }

    @Test
    @DisplayName("SEC-04: /historial acota automáticamente el parámetro size contra DoS (MAX_PAGE_SIZE = 100)")
    void testHistorialLimitaTamanioMaximo() {
        String idPaciente = "P-001";
        ArgumentCaptor<PageRequest> pageRequestCaptor = ArgumentCaptor.forClass(PageRequest.class);
        Page<TestGds15Entity> paginaVacia = new PageImpl<>(new ArrayList<>());

        when(testGds15Repository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(eq(idPaciente), any(PageRequest.class)))
                .thenReturn(paginaVacia);

        List<HistorialItemDTO> resultado = gds15Service.obtenerHistorial(idPaciente, 1, 999999);

        assertNotNull(resultado);
        verify(testGds15Repository).findByUidPacienteOrderByFechaCreacionDescIdTestDesc(eq(idPaciente), pageRequestCaptor.capture());

        PageRequest capturado = pageRequestCaptor.getValue();
        assertEquals(Gds15Service.MAX_PAGE_SIZE, capturado.getPageSize(),
                "El pageSize no debe exceder MAX_PAGE_SIZE = 100 incluso si el cliente solicita 999999");
    }
}

