package com.inger.geriatria.norton.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.norton.domain.NortonCalculator;
import com.inger.geriatria.norton.domain.NortonValidator;
import com.inger.geriatria.norton.dto.response.HistorialItemDTO;
import com.inger.geriatria.norton.dto.response.TestDetalleResponseDTO;
import com.inger.geriatria.norton.dto.response.TrackResponseDTO;
import com.inger.geriatria.norton.entity.InboxEventEntity;
import com.inger.geriatria.norton.entity.TestNortonEntity;
import com.inger.geriatria.norton.repository.InboxEventRepository;
import com.inger.geriatria.norton.repository.PacienteRepository;
import com.inger.geriatria.norton.repository.TestNortonRepository;
import com.inger.geriatria.norton.service.NortonProducer;
import com.inger.geriatria.norton.service.NortonService;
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
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NortonSecurityTest {

    @Mock
    private TestNortonRepository testNortonRepository;

    @Mock
    private PacienteRepository pacienteRepository;

    @Mock
    private InboxEventRepository inboxEventRepository;

    @Mock
    private NortonCalculator calculator;

    @Mock
    private NortonValidator validator;

    @Mock
    private NortonProducer producer;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private NortonService nortonService;

    @BeforeEach
    void setUp() {
        nortonService = new NortonService(
                testNortonRepository,
                pacienteRepository,
                inboxEventRepository,
                calculator,
                validator,
                producer,
                objectMapper
        );
    }

    @Test
    @DisplayName("SEC-01 (Anti-BOLA/IDOR): Evita acceso cuando se consulta test de paciente ajeno")
    void testEvitaBolaPacienteAjeno() {
        Long idTest = 200L;
        String idPacienteAjeno = "P-999";

        when(testNortonRepository.findByIdTestAndUidPaciente(idTest, idPacienteAjeno))
                .thenReturn(Optional.empty());

        Optional<TestDetalleResponseDTO> resultado = nortonService.obtenerDetalle(idTest, idPacienteAjeno, null, Collections.emptyList());

        assertTrue(resultado.isEmpty(), "No debe retornar detalle si el test no pertenece al paciente indicado");
        verify(testNortonRepository, never()).findById(anyLong());
    }

    @Test
    @DisplayName("SEC-02 (Anti-DoS): Limita tamaño de página en historial a MAX_PAGE_SIZE = 100")
    void testHistorialLimitaTamanioMaximo() {
        String idPaciente = "P-001";
        int tamanioSolicitadoExcesivo = 999999;

        Page<TestNortonEntity> paginaVacia = new PageImpl<>(List.of());
        when(testNortonRepository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(eq(idPaciente), any(PageRequest.class)))
                .thenReturn(paginaVacia);

        nortonService.obtenerHistorial(idPaciente, 1, tamanioSolicitadoExcesivo);

        ArgumentCaptor<PageRequest> captor = ArgumentCaptor.forClass(PageRequest.class);
        verify(testNortonRepository).findByUidPacienteOrderByFechaCreacionDescIdTestDesc(eq(idPaciente), captor.capture());

        PageRequest pageRequestReal = captor.getValue();
        assertEquals(NortonService.MAX_PAGE_SIZE, pageRequestReal.getPageSize(),
                "El microservicio debe acotar el tamaño a MAX_PAGE_SIZE = 100 ante peticiones excesivas (Anti-DoS)");
    }

    @Test
    @DisplayName("SEC-03 (Anti-BOLA en Track): Deniega consulta de rastreo si el solicitante es un usuario ajeno")
    void testTrackDeniegaUsuarioAjeno() {
        String opId = "op-norton-123";
        InboxEventEntity inbox = InboxEventEntity.builder()
                .idOperacion(opId)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("received")
                .payload("{}")
                .build();

        when(inboxEventRepository.findByIdOperacion(opId)).thenReturn(Optional.of(inbox));

        assertThrows(AccessDeniedException.class, () ->
                nortonService.consultarTrack(opId, "G-999_AJENO", "P-999_AJENO")
        );
    }

    @Test
    @DisplayName("SEC-04: Permite consultar track al evaluador creador de la operación")
    void testTrackPermiteUsuarioCreador() {
        String opId = "op-norton-456";
        InboxEventEntity inbox = InboxEventEntity.builder()
                .idOperacion(opId)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("done")
                .idTest(15L)
                .folio("NORT-0015")
                .numeroEvaluacion(1)
                .payload("{}")
                .build();

        when(inboxEventRepository.findByIdOperacion(opId)).thenReturn(Optional.of(inbox));

        Optional<TrackResponseDTO> track = nortonService.consultarTrack(opId, "G-010", null);

        assertTrue(track.isPresent());
        assertEquals("done", track.get().estado());
        assertEquals(15L, track.get().idTest());
        assertEquals("NORT-0015", track.get().folio());
    }

    @Test
    @DisplayName("SEC-05: Permite consultar track al paciente asignado a la evaluación")
    void testTrackPermitePacienteAsignado() {
        String opId = "op-norton-789";
        InboxEventEntity inbox = InboxEventEntity.builder()
                .idOperacion(opId)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("processing")
                .payload("{}")
                .build();

        when(inboxEventRepository.findByIdOperacion(opId)).thenReturn(Optional.of(inbox));

        Optional<TrackResponseDTO> track = nortonService.consultarTrack(opId, "P-001", "P-001");

        assertTrue(track.isPresent());
        assertEquals("processing", track.get().estado());
    }

    @Test
    @DisplayName("SEC-06 (Anti-Mutación en GET): obtenerInfoPaciente no persiste entidades fantasma en base de datos")
    void testObtenerInfoPacienteNoCreaEntidad() {
        String uidPacienteInexistente = "P-INEXISTENTE-123";

        when(pacienteRepository.findByUidPaciente(uidPacienteInexistente)).thenReturn(Optional.empty());
        when(testNortonRepository.countByUidPaciente(uidPacienteInexistente)).thenReturn(0L);

        var info = nortonService.obtenerInfoPaciente(uidPacienteInexistente);

        assertNotNull(info);
        assertEquals(uidPacienteInexistente, info.idPaciente());
        assertNull(info.idPacienteLocal(), "El paciente no registrado debe retornar null en su idPacienteLocal");
        assertFalse(info.tieneHistorial());
        assertEquals(0L, info.totalTests());

        // Asegurar que NUNCA se invoque save o saveAndFlush en operaciones de consulta GET
        verify(pacienteRepository, never()).save(any());
        verify(pacienteRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("SEC-07 (Anti-Hijacking de Idempotencia): Rechaza replay con usuario diferente")
    void testEncolarDetectaConflictoIdempotenciaUsuarioDiferente() {
        String opId = "op-norton-idem-1";
        com.inger.geriatria.norton.dto.request.TestRequestDTO request = new com.inger.geriatria.norton.dto.request.TestRequestDTO(
                "P-001",
                LocalDate.now(),
                75,
                List.of(
                        new com.inger.geriatria.norton.dto.request.RespuestaItemDTO("ESTADO_FISICO", 3, null),
                        new com.inger.geriatria.norton.dto.request.RespuestaItemDTO("ESTADO_MENTAL", 4, null),
                        new com.inger.geriatria.norton.dto.request.RespuestaItemDTO("ACTIVIDAD", 3, null),
                        new com.inger.geriatria.norton.dto.request.RespuestaItemDTO("MOVILIDAD", 4, null),
                        new com.inger.geriatria.norton.dto.request.RespuestaItemDTO("INCONTINENCIA", 4, null)
                ),
                "Observaciones"
        );

        InboxEventEntity inboxOriginal = InboxEventEntity.builder()
                .idOperacion(opId)
                .idUsuario("G-010_ORIGINAL")
                .idPaciente("P-001")
                .estado("received")
                .payload("{}")
                .build();

        when(inboxEventRepository.findByIdOperacion(opId)).thenReturn(Optional.of(inboxOriginal));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                nortonService.encolar(request, "G-999_INTRACTOR", opId)
        );

        assertTrue(ex.getMessage().contains("Conflicto de idempotencia"));
    }

    @Test
    @DisplayName("SEC-08 (Anti-Hijacking de Idempotencia): Rechaza replay con paciente diferente")
    void testEncolarDetectaConflictoIdempotenciaPacienteDiferente() {
        String opId = "op-norton-idem-2";
        com.inger.geriatria.norton.dto.request.TestRequestDTO request = new com.inger.geriatria.norton.dto.request.TestRequestDTO(
                "P-999_DIFERENTE",
                LocalDate.now(),
                75,
                List.of(
                        new com.inger.geriatria.norton.dto.request.RespuestaItemDTO("ESTADO_FISICO", 3, null),
                        new com.inger.geriatria.norton.dto.request.RespuestaItemDTO("ESTADO_MENTAL", 4, null),
                        new com.inger.geriatria.norton.dto.request.RespuestaItemDTO("ACTIVIDAD", 3, null),
                        new com.inger.geriatria.norton.dto.request.RespuestaItemDTO("MOVILIDAD", 4, null),
                        new com.inger.geriatria.norton.dto.request.RespuestaItemDTO("INCONTINENCIA", 4, null)
                ),
                "Observaciones"
        );

        InboxEventEntity inboxOriginal = InboxEventEntity.builder()
                .idOperacion(opId)
                .idUsuario("G-010")
                .idPaciente("P-001_ORIGINAL")
                .estado("received")
                .payload("{}")
                .build();

        when(inboxEventRepository.findByIdOperacion(opId)).thenReturn(Optional.of(inboxOriginal));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                nortonService.encolar(request, "G-010", opId)
        );

        assertTrue(ex.getMessage().contains("Conflicto de idempotencia"));
    }
}

