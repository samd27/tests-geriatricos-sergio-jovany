package com.inger.geriatria.barreras.security;

import com.inger.geriatria.barreras.domain.BarrerasCalculator;
import com.inger.geriatria.barreras.domain.BarrerasValidator;
import com.inger.geriatria.barreras.dto.response.TestDetalleResponseDTO;
import com.inger.geriatria.barreras.entity.TestBarrerasEntity;
import com.inger.geriatria.barreras.repository.InboxEventRepository;
import com.inger.geriatria.barreras.repository.TestBarrerasRepository;
import com.inger.geriatria.barreras.service.BarrerasProducer;
import com.inger.geriatria.barreras.service.BarrerasService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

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
    private BarrerasProducer producer;

    private BarrerasService barrerasService;

    @BeforeEach
    void setUp() {
        barrerasService = new BarrerasService(
                validator,
                calculator,
                inboxEventRepository,
                testBarrerasRepository,
                producer
        );
    }

    @Test
    @DisplayName("SEC-01: Evita BOLA/IDOR cuando paciente intenta consultar test ajeno")
    void testEvitaBolaPacienteAjeno() {
        Long idTest = 100L;
        String idPacienteAutenticado = "P-001";
        String idPacienteAjeno = "P-002";

        when(testBarrerasRepository.findByIdTestAndIdPaciente(idTest, idPacienteAjeno))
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
                .idPaciente(idPaciente)
                .idGeriatra("G-010")
                .fechaCreacion(LocalDate.now())
                .barrerasActividadFisica("PRESENCIA")
                .barrerasDispositivosAuxiliares("AUSENCIA")
                .barrerasParticipacionSocial("PRESENCIA")
                .interpretacion("Presencia de barreras")
                .descripcion("Detalle")
                .respuestas(new ArrayList<>())
                .build();

        when(testBarrerasRepository.findByIdTestAndIdPaciente(idTest, idPaciente))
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
}
