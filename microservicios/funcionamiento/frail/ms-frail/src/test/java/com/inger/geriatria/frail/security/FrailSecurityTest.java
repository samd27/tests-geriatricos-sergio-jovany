package com.inger.geriatria.frail.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.frail.domain.FrailCalculator;
import com.inger.geriatria.frail.domain.FrailValidator;
import com.inger.geriatria.frail.dto.response.TestDetalleResponseDTO;
import com.inger.geriatria.frail.dto.response.TrackResponseDTO;
import com.inger.geriatria.frail.entity.InboxEventEntity;
import com.inger.geriatria.frail.entity.TestFrailEntity;
import com.inger.geriatria.frail.repository.InboxEventRepository;
import com.inger.geriatria.frail.repository.PacienteRepository;
import com.inger.geriatria.frail.repository.TestFrailRepository;
import com.inger.geriatria.frail.service.FrailProducer;
import com.inger.geriatria.frail.service.FrailService;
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
class FrailSecurityTest {

    @Mock
    private TestFrailRepository testFrailRepository;

    @Mock
    private PacienteRepository pacienteRepository;

    @Mock
    private InboxEventRepository inboxEventRepository;

    @Mock
    private FrailCalculator calculator;

    @Mock
    private FrailValidator validator;

    @Mock
    private FrailProducer producer;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private FrailService frailService;

    @BeforeEach
    void setUp() {
        frailService = new FrailService(
                testFrailRepository,
                pacienteRepository,
                inboxEventRepository,
                calculator,
                validator,
                producer,
                objectMapper
        );
    }

    @Test
    @DisplayName("SEC-01 (Anti-BOLA/IDOR): Evita acceso cuando se consulta test FRAIL de paciente ajeno")
    void testEvitaBolaPacienteAjeno() {
        Long idTest = 100L;
        String idPacienteAjeno = "P-999";

        when(testFrailRepository.findByIdTestAndUidPaciente(idTest, idPacienteAjeno))
                .thenReturn(Optional.empty());

        Optional<TestDetalleResponseDTO> resultado = frailService.obtenerDetalle(idTest, idPacienteAjeno, null, Collections.emptyList());

        assertTrue(resultado.isEmpty(), "No debe retornar detalle si el test no pertenece al paciente indicado");
        verify(testFrailRepository, never()).findById(anyLong());
    }

    @Test
    @DisplayName("SEC-02 (Anti-DoS): Limita tamaño de página en historial a MAX_PAGE_SIZE = 100")
    void testHistorialLimitaTamanioMaximo() {
        String idPaciente = "P-001";
        int tamanioSolicitadoExcesivo = 999999;

        Page<TestFrailEntity> paginaVacia = new PageImpl<>(List.of());
        when(testFrailRepository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(eq(idPaciente), any(PageRequest.class)))
                .thenReturn(paginaVacia);

        frailService.obtenerHistorial(idPaciente, 1, tamanioSolicitadoExcesivo);

        ArgumentCaptor<PageRequest> captor = ArgumentCaptor.forClass(PageRequest.class);
        verify(testFrailRepository).findByUidPacienteOrderByFechaCreacionDescIdTestDesc(eq(idPaciente), captor.capture());

        PageRequest pageRequestReal = captor.getValue();
        assertEquals(FrailService.MAX_PAGE_SIZE, pageRequestReal.getPageSize(),
                "El microservicio debe acotar el tamaño a MAX_PAGE_SIZE = 100 ante peticiones excesivas (Anti-DoS)");
    }

    @Test
    @DisplayName("SEC-03 (Anti-BOLA en Track): Deniega consulta de rastreo si el solicitante es un usuario ajeno")
    void testTrackDeniegaUsuarioAjeno() {
        String opId = "op-frail-123";
        InboxEventEntity inbox = InboxEventEntity.builder()
                .idOperacion(opId)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("received")
                .payload("{}")
                .build();

        when(inboxEventRepository.findByIdOperacion(opId)).thenReturn(Optional.of(inbox));

        assertThrows(AccessDeniedException.class, () ->
                frailService.consultarTrack(opId, "G-999_AJENO", "P-999_AJENO")
        );
    }

    @Test
    @DisplayName("SEC-04: Permite consultar track al evaluador creador de la operación")
    void testTrackPermiteUsuarioCreador() {
        String opId = "op-frail-456";
        InboxEventEntity inbox = InboxEventEntity.builder()
                .idOperacion(opId)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("done")
                .idTest(25L)
                .folio("FRAIL-0025")
                .numeroEvaluacion(1)
                .payload("{}")
                .build();

        when(inboxEventRepository.findByIdOperacion(opId)).thenReturn(Optional.of(inbox));

        Optional<TrackResponseDTO> track = frailService.consultarTrack(opId, "G-010", null);

        assertTrue(track.isPresent());
        assertEquals("done", track.get().estado());
        assertEquals(25L, track.get().idTest());
        assertEquals("FRAIL-0025", track.get().folio());
    }

    @Test
    @DisplayName("SEC-05: Permite consultar track al paciente asignado a la evaluación")
    void testTrackPermitePacienteAsignado() {
        String opId = "op-frail-789";
        InboxEventEntity inbox = InboxEventEntity.builder()
                .idOperacion(opId)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("processing")
                .payload("{}")
                .build();

        when(inboxEventRepository.findByIdOperacion(opId)).thenReturn(Optional.of(inbox));

        Optional<TrackResponseDTO> track = frailService.consultarTrack(opId, "P-001", "P-001");

        assertTrue(track.isPresent());
        assertEquals("processing", track.get().estado());
    }

    @Test
    @DisplayName("SEC-06: Consulta de infoPaciente es de solo lectura y no inserta pacientes inexistentes")
    void testInfoPacienteNoInsertaEnBd() {
        String uidInexistente = "P-INEXISTENTE-999";
        when(pacienteRepository.findByUidPaciente(uidInexistente)).thenReturn(Optional.empty());
        when(testFrailRepository.countByUidPaciente(uidInexistente)).thenReturn(0L);

        var info = frailService.obtenerInfoPaciente(uidInexistente);

        assertNotNull(info);
        assertEquals(uidInexistente, info.uidPaciente());
        assertNull(info.idPacienteLocal());
        assertFalse(info.tieneHistorial());
        assertEquals(0L, info.totalTests());
        verify(pacienteRepository, never()).save(any());
    }
}

