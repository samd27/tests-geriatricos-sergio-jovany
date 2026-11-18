package com.inger.geriatria.diazveiga.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.diazveiga.domain.DiazVeigaCalculator;
import com.inger.geriatria.diazveiga.domain.DiazVeigaValidator;
import com.inger.geriatria.diazveiga.dto.response.TestDetalleResponseDTO;
import com.inger.geriatria.diazveiga.dto.response.TrackResponseDTO;
import com.inger.geriatria.diazveiga.entity.InboxEventEntity;
import com.inger.geriatria.diazveiga.entity.TestDiazVeigaEntity;
import com.inger.geriatria.diazveiga.repository.InboxEventRepository;
import com.inger.geriatria.diazveiga.repository.PacienteRepository;
import com.inger.geriatria.diazveiga.repository.TestDiazVeigaRepository;
import com.inger.geriatria.diazveiga.service.DiazVeigaProducer;
import com.inger.geriatria.diazveiga.service.DiazVeigaService;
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

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DiazVeigaSecurityTest {

    @Mock
    private TestDiazVeigaRepository testDiazVeigaRepository;

    @Mock
    private PacienteRepository pacienteRepository;

    @Mock
    private InboxEventRepository inboxEventRepository;

    @Mock
    private DiazVeigaCalculator calculator;

    @Mock
    private DiazVeigaValidator validator;

    @Mock
    private DiazVeigaProducer producer;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private DiazVeigaService service;

    @BeforeEach
    void setUp() {
        service = new DiazVeigaService(
                testDiazVeigaRepository,
                pacienteRepository,
                inboxEventRepository,
                calculator,
                validator,
                producer,
                objectMapper
        );
    }

    @Test
    @DisplayName("SEC-01 (Anti-BOLA/IDOR): Evita acceso cuando se consulta evaluación de otro paciente")
    void testEvitaBolaPacienteAjeno() {
        when(testDiazVeigaRepository.findByIdTestAndUidPaciente(100L, "P-999"))
                .thenReturn(Optional.empty());

        Optional<TestDetalleResponseDTO> resultado = service.obtenerDetalle(100L, "P-999", null, Collections.emptyList());

        assertTrue(resultado.isEmpty());
        verify(testDiazVeigaRepository, never()).findById(anyLong());
    }

    @Test
    @DisplayName("SEC-02 (Anti-DoS): Acota tamaño de página de historial a MAX_PAGE_SIZE = 100")
    void testHistorialLimitaTamanioMaximo() {
        Page<TestDiazVeigaEntity> paginaVacia = new PageImpl<>(List.of());
        when(testDiazVeigaRepository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(eq("P-001"), any(PageRequest.class)))
                .thenReturn(paginaVacia);

        service.obtenerHistorial("P-001", 1, 999999);

        ArgumentCaptor<PageRequest> captor = ArgumentCaptor.forClass(PageRequest.class);
        verify(testDiazVeigaRepository).findByUidPacienteOrderByFechaCreacionDescIdTestDesc(eq("P-001"), captor.capture());

        assertEquals(DiazVeigaService.MAX_PAGE_SIZE, captor.getValue().getPageSize());
    }

    @Test
    @DisplayName("SEC-03 (Anti-BOLA en Track): Deniega rastreo a usuario no vinculado")
    void testTrackDeniegaUsuarioAjeno() {
        InboxEventEntity inbox = InboxEventEntity.builder()
                .idOperacion("op-dv-123")
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("received")
                .payload("{}")
                .build();

        when(inboxEventRepository.findByIdOperacion("op-dv-123")).thenReturn(Optional.of(inbox));

        assertThrows(AccessDeniedException.class, () ->
                service.consultarTrack("op-dv-123", "G-999", "P-999")
        );
    }

    @Test
    @DisplayName("SEC-04: Permite consultar track al geriatra creador")
    void testTrackPermiteUsuarioCreador() {
        InboxEventEntity inbox = InboxEventEntity.builder()
                .idOperacion("op-dv-456")
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("done")
                .idTest(12L)
                .folio("DV-0012")
                .numeroEvaluacion(1)
                .payload("{}")
                .build();

        when(inboxEventRepository.findByIdOperacion("op-dv-456")).thenReturn(Optional.of(inbox));

        Optional<TrackResponseDTO> track = service.consultarTrack("op-dv-456", "G-010", null);

        assertTrue(track.isPresent());
        assertEquals("done", track.get().estado());
        assertEquals("DV-0012", track.get().folio());
    }
}

