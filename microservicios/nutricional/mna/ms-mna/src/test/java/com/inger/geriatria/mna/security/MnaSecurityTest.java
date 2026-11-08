package com.inger.geriatria.mna.security;

import com.inger.geriatria.mna.domain.MnaCalculator;
import com.inger.geriatria.mna.domain.MnaValidator;
import com.inger.geriatria.mna.dto.response.HistorialItemDTO;
import com.inger.geriatria.mna.dto.response.TestDetalleResponseDTO;
import com.inger.geriatria.mna.dto.response.TrackResponseDTO;
import com.inger.geriatria.mna.entity.InboxEventEntity;
import com.inger.geriatria.mna.entity.TestMnaEntity;
import com.inger.geriatria.mna.repository.InboxEventRepository;
import com.inger.geriatria.mna.repository.PacienteRepository;
import com.inger.geriatria.mna.repository.TestMnaRepository;
import com.inger.geriatria.mna.service.MnaProducer;
import com.inger.geriatria.mna.service.MnaService;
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
class MnaSecurityTest {

    @Mock
    private MnaValidator validator;

    @Mock
    private MnaCalculator calculator;

    @Mock
    private InboxEventRepository inboxEventRepository;

    @Mock
    private TestMnaRepository testMnaRepository;

    @Mock
    private PacienteRepository pacienteRepository;

    @Mock
    private MnaProducer producer;

    private MnaService mnaService;

    @BeforeEach
    void setUp() {
        mnaService = new MnaService(
                validator,
                calculator,
                inboxEventRepository,
                testMnaRepository,
                pacienteRepository,
                producer
        );
    }

    @Test
    @DisplayName("SEC-01: Evita BOLA/IDOR cuando paciente intenta consultar test de MNA ajeno")
    void testEvitaBolaPacienteAjeno() {
        Long idTest = 100L;
        String idPacienteAjeno = "P-002";

        when(testMnaRepository.findByIdTestAndUidPaciente(idTest, idPacienteAjeno))
                .thenReturn(Optional.empty());

        Optional<TestDetalleResponseDTO> resultado = mnaService.obtenerDetalle(idTest, idPacienteAjeno, null);

        assertTrue(resultado.isEmpty(), "No debe retornar detalle si el idTest no pertenece al paciente indicado");
        verify(testMnaRepository, never()).findById(anyLong());
    }

    @Test
    @DisplayName("SEC-01: Retorna test si idPaciente coincide con el registro")
    void testPermitePacienteTitular() {
        Long idTest = 100L;
        String idPaciente = "P-001";

        TestMnaEntity entity = TestMnaEntity.builder()
                .idTest(idTest)
                .idPacienteLocal(1L)
                .uidPaciente(idPaciente)
                .idGeriatra("G-010")
                .fechaCreacion(LocalDate.now())
                .puntajeA(2)
                .puntajeB(3)
                .puntajeC(2)
                .puntajeD(2)
                .puntajeE(2)
                .tipoF("F1_IMC")
                .puntajeF(3)
                .puntuacionTotal(14)
                .categoriaNutricional("NORMAL")
                .interpretacion("Estado nutricional normal")
                .descripcion("Detalle")
                .build();

        when(testMnaRepository.findByIdTestAndUidPaciente(idTest, idPaciente))
                .thenReturn(Optional.of(entity));

        Optional<TestDetalleResponseDTO> resultado = mnaService.obtenerDetalle(idTest, idPaciente, null);

        assertTrue(resultado.isPresent());
        assertEquals(idPaciente, resultado.get().idPaciente());
        assertEquals(14, resultado.get().puntuacionTotal());
    }

    @Test
    @DisplayName("SEC-01: Evita que geriatra no asignado acceda a test de otro profesional sin paciente")
    void testEvitaAccesoGeriatraNoAsignado() {
        Long idTest = 100L;
        String idGeriatraNoAutorizado = "G-999";

        when(testMnaRepository.findByIdTestAndIdGeriatra(idTest, idGeriatraNoAutorizado))
                .thenReturn(Optional.empty());

        Optional<TestDetalleResponseDTO> resultado = mnaService.obtenerDetalle(idTest, null, idGeriatraNoAutorizado);

        assertTrue(resultado.isEmpty());
        verify(testMnaRepository, never()).findById(anyLong());
    }

    @Test
    @DisplayName("SEC-01: Deniega consulta si no se proporciona ni idPaciente ni idGeriatra")
    void testDeniegaSinIdentidad() {
        Long idTest = 100L;

        Optional<TestDetalleResponseDTO> resultado = mnaService.obtenerDetalle(idTest, null, null);

        assertTrue(resultado.isEmpty());
        verifyNoInteractions(testMnaRepository);
    }

    @Test
    @DisplayName("SEC-01: track() permite consultar a usuario que encolo la operacion")
    void testTrackPermitePropietarioUsuario() {
        String idOp = "op-sec-mna-1";
        InboxEventEntity entity = InboxEventEntity.builder()
                .idOperacion(idOp)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("done")
                .idTest(55L)
                .build();

        when(inboxEventRepository.findByIdOperacion(idOp)).thenReturn(Optional.of(entity));

        TrackResponseDTO track = mnaService.track(idOp, "G-010", null).orElseThrow();

        assertEquals("done", track.estado());
        assertEquals(55L, track.idTest());
    }

    @Test
    @DisplayName("SEC-MNA-07: track() retorna Optional.empty() para operacion inexistente")
    void testTrackRetornaEmptyParaOperacionInexistente() {
        String idOp = "op-no-existe";
        when(inboxEventRepository.findByIdOperacion(idOp)).thenReturn(Optional.empty());

        Optional<TrackResponseDTO> resultado = mnaService.track(idOp, "G-010", null);

        assertTrue(resultado.isEmpty(), "Debe retornar empty cuando la operacion no existe en base de datos");
    }

    @Test
    @DisplayName("SEC-01: track() deniega acceso (403) a usuario o paciente ajeno (anti-BOLA)")
    void testTrackDeniegaUsuarioAjeno() {
        String idOp = "op-sec-mna-2";
        InboxEventEntity entity = InboxEventEntity.builder()
                .idOperacion(idOp)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("processing")
                .build();

        when(inboxEventRepository.findByIdOperacion(idOp)).thenReturn(Optional.of(entity));

        assertThrows(AccessDeniedException.class, () -> {
            mnaService.track(idOp, "G-999", "P-999");
        });
    }

    @Test
    @DisplayName("SEC-04: obtenerHistorial limita el tamano maximo de pagina a MAX_PAGE_SIZE = 100 (Anti-DoS)")
    void testHistorialLimitaTamanioMaximo() {
        String idPaciente = "P-001";
        Page<TestMnaEntity> emptyPage = new PageImpl<>(new ArrayList<>());

        ArgumentCaptor<PageRequest> pageRequestCaptor = ArgumentCaptor.forClass(PageRequest.class);
        when(testMnaRepository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(eq(idPaciente), pageRequestCaptor.capture()))
                .thenReturn(emptyPage);

        // Intento de DoS con size = 999999
        List<HistorialItemDTO> resultado = mnaService.obtenerHistorial(idPaciente, 1, 999999);

        assertNotNull(resultado);
        PageRequest actualPageRequest = pageRequestCaptor.getValue();
        assertEquals(100, actualPageRequest.getPageSize(), "El pageSize debe ser acotado estrictamente a MAX_PAGE_SIZE = 100");
    }
}

