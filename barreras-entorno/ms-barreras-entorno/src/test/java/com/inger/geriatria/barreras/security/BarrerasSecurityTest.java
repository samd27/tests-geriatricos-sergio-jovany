package com.inger.geriatria.barreras.security;

import com.inger.geriatria.barreras.domain.BarrerasCalculator;
import com.inger.geriatria.barreras.domain.BarrerasValidator;
import com.inger.geriatria.barreras.dto.response.TestDetalleResponseDTO;
import com.inger.geriatria.barreras.dto.response.TrackResponseDTO;
import com.inger.geriatria.barreras.entity.InboxEventEntity;
import com.inger.geriatria.barreras.entity.TestBarrerasEntity;
import com.inger.geriatria.barreras.repository.InboxEventRepository;
import com.inger.geriatria.barreras.repository.PacienteRepository;
import com.inger.geriatria.barreras.repository.TestBarrerasRepository;
import com.inger.geriatria.barreras.service.BarrerasProducer;
import com.inger.geriatria.barreras.service.BarrerasService;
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
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BarrerasSecurityTest {

    @Mock
    private BarrerasValidator validator;

    @Mock
    private BarrerasCalculator calculator;

    @Mock
    private InboxEventRepository inboxEventRepository;

    @Mock
    private TestBarrerasRepository testBarrerasRepository;

    @Mock
    private PacienteRepository pacienteRepository;

    @Mock
    private BarrerasProducer producer;

    private BarrerasService barrerasService;

    @BeforeEach
    void setUp() {
        barrerasService = new BarrerasService(
                validator,
                calculator,
                inboxEventRepository,
                testBarrerasRepository,
                pacienteRepository,
                producer
        );
    }

    @Test
    @DisplayName("SEC-01: Evita BOLA/IDOR cuando paciente intenta consultar test ajeno")
    void testEvitaBolaPacienteAjeno() {
        Long idTest = 100L;
        String idPacienteAjeno = "P-002";

        when(testBarrerasRepository.findByIdTestAndUidPaciente(idTest, idPacienteAjeno))
                .thenReturn(Optional.empty());

        Optional<TestDetalleResponseDTO> resultado = barrerasService.obtenerDetalle(idTest, idPacienteAjeno, null);

        assertTrue(resultado.isEmpty(), "No debe retornar detalle si el idTest no pertenece al paciente indicado");
        verify(testBarrerasRepository, never()).findById(anyLong());
    }

    @Test
    @DisplayName("SEC-01: Retorna test si idPaciente coincide con el registro")
    void testPermitePacienteTitular() {
        Long idTest = 100L;
        String idPaciente = "P-001";

        TestBarrerasEntity entity = TestBarrerasEntity.builder()
                .idTest(idTest)
                .idPacienteLocal(1L)
                .uidPaciente(idPaciente)
                .idGeriatra("G-010")
                .fechaCreacion(LocalDate.now())
                .respuestasBinarias(0L)
                .barrerasActividadFisica(true)
                .barrerasDispositivosAuxiliares(false)
                .barrerasParticipacionSocial(true)
                .interpretacion("Presencia de barreras")
                .descripcion("Detalle")
                .build();

        when(testBarrerasRepository.findByIdTestAndUidPaciente(idTest, idPaciente))
                .thenReturn(Optional.of(entity));

        Optional<TestDetalleResponseDTO> resultado = barrerasService.obtenerDetalle(idTest, idPaciente, null);

        assertTrue(resultado.isPresent());
        assertEquals(idPaciente, resultado.get().idPaciente());
    }

    @Test
    @DisplayName("SEC-01: Evita que geriatra sin asignacion acceda a test de otro profesional sin paciente")
    void testEvitaAccesoGeriatraNoAsignado() {
        Long idTest = 100L;
        String idGeriatraNoAutorizado = "G-999";

        when(testBarrerasRepository.findByIdTestAndIdGeriatra(idTest, idGeriatraNoAutorizado))
                .thenReturn(Optional.empty());

        Optional<TestDetalleResponseDTO> resultado = barrerasService.obtenerDetalle(idTest, null, idGeriatraNoAutorizado);

        assertTrue(resultado.isEmpty());
        verify(testBarrerasRepository, never()).findById(anyLong());
    }

    @Test
    @DisplayName("SEC-01: Deniega consulta si no se proporciona ni idPaciente ni idGeriatra")
    void testDeniegaSinIdentidad() {
        Long idTest = 100L;

        Optional<TestDetalleResponseDTO> resultado = barrerasService.obtenerDetalle(idTest, null, null);

        assertTrue(resultado.isEmpty());
        verifyNoInteractions(testBarrerasRepository);
    }

    @Test
    @DisplayName("SEC-01: track() permite consultar a usuario que encoló la operación")
    void testTrackPermitePropietarioUsuario() {
        String idOp = "op-sec-101";
        InboxEventEntity entity = InboxEventEntity.builder()
                .idOperacion(idOp)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("done")
                .idTest(55L)
                .build();

        when(inboxEventRepository.findByIdOperacion(idOp)).thenReturn(Optional.of(entity));

        TrackResponseDTO response = barrerasService.track(idOp, "G-010", null);

        assertNotNull(response);
        assertEquals("done", response.status());
        assertEquals(55L, response.idTest());
    }

    @Test
    @DisplayName("SEC-01: track() permite consultar a paciente titular de la evaluación")
    void testTrackPermitePacienteAsociado() {
        String idOp = "op-sec-102";
        InboxEventEntity entity = InboxEventEntity.builder()
                .idOperacion(idOp)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("processing")
                .build();

        when(inboxEventRepository.findByIdOperacion(idOp)).thenReturn(Optional.of(entity));

        TrackResponseDTO response = barrerasService.track(idOp, null, "P-001");

        assertNotNull(response);
        assertEquals("processing", response.status());
    }

    @Test
    @DisplayName("SEC-01: track() lanza AccessDeniedException ante usuario o paciente ajeno (anti-BOLA)")
    void testTrackDeniegaUsuarioAjeno() {
        String idOp = "op-sec-103";
        InboxEventEntity entity = InboxEventEntity.builder()
                .idOperacion(idOp)
                .idUsuario("G-010")
                .idPaciente("P-001")
                .estado("done")
                .idTest(88L)
                .build();

        when(inboxEventRepository.findByIdOperacion(idOp)).thenReturn(Optional.of(entity));

        assertThrows(AccessDeniedException.class, () -> {
            barrerasService.track(idOp, "G-999", "P-999");
        }, "Debe denegar acceso cuando el solicitante no es el geriatra ni el paciente titular");
    }

    @Test
    @DisplayName("SEC-01: track() permite compatibilidad con eventos históricos sin dueño registrado")
    void testTrackPermiteRegistroHeredadoSinPropietario() {
        String idOp = "op-legacy-001";
        InboxEventEntity entity = InboxEventEntity.builder()
                .idOperacion(idOp)
                .idUsuario(null)
                .idPaciente(null)
                .estado("done")
                .idTest(12L)
                .build();

        when(inboxEventRepository.findByIdOperacion(idOp)).thenReturn(Optional.of(entity));

        TrackResponseDTO response = barrerasService.track(idOp, "CUALQUIERA", null);

        assertNotNull(response);
        assertEquals("done", response.status());
    }

    @Test
    @DisplayName("SEC-06: obtenerHistorial limita el tamaño máximo de página a 100 registros (Anti-DoS)")
    void testHistorialLimitaTamanioMaximo() {
        String idPaciente = "P-001";
        Page<TestBarrerasEntity> emptyPage = new PageImpl<>(new ArrayList<>());

        ArgumentCaptor<PageRequest> pageRequestCaptor = ArgumentCaptor.forClass(PageRequest.class);
        when(testBarrerasRepository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(eq(idPaciente), pageRequestCaptor.capture()))
                .thenReturn(emptyPage);

        barrerasService.obtenerHistorial(idPaciente, 1, 999999);

        PageRequest captured = pageRequestCaptor.getValue();
        assertEquals(100, captured.getPageSize(), "El tamaño de página debe acotarse al límite superior seguro de 100");
    }
}
