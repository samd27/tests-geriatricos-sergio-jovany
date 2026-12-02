package com.inger.geriatria.barreras.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.inger.geriatria.barreras.domain.BarrerasBitmaskUtil;
import com.inger.geriatria.barreras.domain.BarrerasCalculator;
import com.inger.geriatria.barreras.domain.BarrerasValidator;
import com.inger.geriatria.barreras.dto.request.RespuestaItemDTO;
import com.inger.geriatria.barreras.dto.request.TestRequestDTO;
import com.inger.geriatria.barreras.dto.response.*;
import com.inger.geriatria.barreras.entity.InboxEventEntity;
import com.inger.geriatria.barreras.entity.PacienteEntity;
import com.inger.geriatria.barreras.entity.TestBarrerasEntity;
import com.inger.geriatria.barreras.repository.InboxEventRepository;
import com.inger.geriatria.barreras.repository.PacienteRepository;
import com.inger.geriatria.barreras.repository.TestBarrerasRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class BarrerasService {

    private final BarrerasValidator validator;
    private final BarrerasCalculator calculator;
    private final InboxEventRepository inboxEventRepository;
    private final TestBarrerasRepository testBarrerasRepository;
    private final PacienteRepository pacienteRepository;
    private final BarrerasProducer producer;
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());

    @Transactional
    public OperationResponseDTO enqueue(TestRequestDTO request, String idGeriatra, String operacionHeader) {
        if (idGeriatra == null || idGeriatra.isBlank()) {
            throw new IllegalArgumentException("Identificador de evaluador requerido");
        }
        validator.validar(request);

        // Cálculo inmediato del análisis clínico en memoria
        PreviewResponseDTO analisis = calculator.calcular(request.respuestas(), request.otrasBarreras());

        String idOperacion = (operacionHeader != null && !operacionHeader.isBlank())
                ? operacionHeader
                : UUID.randomUUID().toString();

        try {
            String payloadJson = objectMapper.writeValueAsString(request);

            InboxEventEntity inbox = InboxEventEntity.builder()
                    .idOperacion(idOperacion)
                    .idUsuario(idGeriatra)
                    .idPaciente(request.idPaciente())
                    .estado("received")
                    .payload(payloadJson)
                    .build();

            inboxEventRepository.saveAndFlush(inbox);

            Map<String, Object> mensaje = new HashMap<>();
            mensaje.put("operation_id", idOperacion);
            mensaje.put("idGeriatra", idGeriatra);
            mensaje.put("payload", request);

            if (TransactionSynchronizationManager.isActualTransactionActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        producer.publicarOperacionCreacion(idOperacion, mensaje);
                    }
                });
            } else {
                producer.publicarOperacionCreacion(idOperacion, mensaje);
            }

            return new OperationResponseDTO("accepted", idOperacion, analisis);
        } catch (Exception e) {
            log.error("Error al encolar test de barreras: {}", e.getMessage(), e);
            throw new RuntimeException("Error encolando operacion: " + e.getMessage(), e);
        }
    }

    public TrackResponseDTO track(String idOperacion) {
        return track(idOperacion, null, null);
    }

    public TrackResponseDTO track(String idOperacion, String callerSubject, String callerPaciente) {
        return inboxEventRepository.findByIdOperacion(idOperacion)
                .map(inbox -> {
                    validarAccesoOperacion(inbox, callerSubject, callerPaciente);
                    return new TrackResponseDTO(
                            inbox.getEstado(),
                            inbox.getError(),
                            inbox.getIdOperacion(),
                            inbox.getIdTest(),
                            inbox.getFolio(),
                            inbox.getNumeroEvaluacion()
                    );
                })
                .orElse(new TrackResponseDTO("received", null, idOperacion, null, null, null));
    }

    private void validarAccesoOperacion(InboxEventEntity inbox, String callerSubject, String callerPaciente) {
        boolean tieneUsuario = inbox.getIdUsuario() != null && !inbox.getIdUsuario().isBlank();
        boolean tienePaciente = inbox.getIdPaciente() != null && !inbox.getIdPaciente().isBlank();

        if (!tieneUsuario && !tienePaciente) {
            return;
        }

        boolean coincideUsuario = callerSubject != null && tieneUsuario && callerSubject.equalsIgnoreCase(inbox.getIdUsuario());
        boolean coincidePaciente = tienePaciente && (
                (callerPaciente != null && callerPaciente.equalsIgnoreCase(inbox.getIdPaciente())) ||
                (callerSubject != null && callerSubject.equalsIgnoreCase(inbox.getIdPaciente()))
        );

        if (!coincideUsuario && !coincidePaciente) {
            throw new AccessDeniedException("No tiene autorizacion para consultar el estado de la operacion: " + inbox.getIdOperacion());
        }
    }

    public Optional<TestDetalleResponseDTO> obtenerDetalle(Long idTest, String idPaciente) {
        return obtenerDetalle(idTest, idPaciente, null, Collections.emptyList());
    }

    public Optional<TestDetalleResponseDTO> obtenerDetalle(Long idTest, String idPaciente, String idGeriatra) {
        return obtenerDetalle(idTest, idPaciente, idGeriatra, Collections.emptyList());
    }

    public Optional<TestDetalleResponseDTO> obtenerDetalle(Long idTest, String idPaciente, String idGeriatra, List<String> roles) {
        Optional<TestBarrerasEntity> opt;
        boolean esAdmin = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN"));
        boolean esGeriatraOProf = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO"));

        if (idPaciente != null && !idPaciente.isBlank()) {
            opt = testBarrerasRepository.findByIdTestAndUidPaciente(idTest, idPaciente);
        } else if (esAdmin) {
            opt = testBarrerasRepository.findById(idTest);
        } else if (idGeriatra != null && !idGeriatra.isBlank()) {
            opt = testBarrerasRepository.findByIdTestAndIdGeriatra(idTest, idGeriatra);
            if (opt.isEmpty() && esGeriatraOProf) {
                opt = testBarrerasRepository.findById(idTest);
            }
        } else {
            opt = Optional.empty();
        }

        return opt.map(t -> {
            ResultadoDetalleDTO resultado = new ResultadoDetalleDTO(
                    t.isBarrerasMovilidadDomicilio(),
                    t.isBarrerasMovilidadExterior(),
                    t.isBarrerasMovilidadTransporte(),
                    t.isBarrerasActividadFisica() ? "PRESENCIA" : "AUSENCIA",
                    t.isBarrerasDispositivosAuxiliares() ? "PRESENCIA" : "AUSENCIA",
                    t.isBarrerasParticipacionSocial() ? "PRESENCIA" : "AUSENCIA",
                    t.getOtrasBarreras()
            );

            // Reconstrucción transparente de las 47 respuestas vinculando las notas clínicas
            java.util.Map<String, String> notasMap = BarrerasBitmaskUtil.parsearNotasJson(
                    t.getNotasRespuestas(), objectMapper
            );
            List<RespuestaItemDTO> respuestas = BarrerasBitmaskUtil.fromBitmask(
                    t.getRespuestasBinarias() != null ? t.getRespuestasBinarias() : 0L,
                    notasMap
            );

            String folio = t.getFolio() != null ? t.getFolio() : String.format("BARR-%04d", t.getIdTest());
            int numEval = t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1;

            return new TestDetalleResponseDTO(
                    t.getIdTest(),
                    folio,
                    numEval,
                    t.getUidPaciente(),
                    t.getIdGeriatra(),
                    t.getFechaCreacion(),
                    resultado,
                    t.getInterpretacion(),
                    t.getDescripcion(),
                    respuestas
            );
        });
    }

    public static final int MAX_PAGE_SIZE = 100;

    public List<HistorialItemDTO> obtenerHistorial(String idPaciente, int page, int size) {
        int pageIndex = Math.max(0, page - 1);
        int pageSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        PageRequest pageRequest = PageRequest.of(pageIndex, pageSize);
        Page<TestBarrerasEntity> tests = testBarrerasRepository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente, pageRequest);

        return tests.getContent().stream()
                .map(t -> new HistorialItemDTO(
                        t.getIdTest(),
                        t.getFolio() != null ? t.getFolio() : String.format("BARR-%04d", t.getIdTest()),
                        t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1,
                        t.getFechaCreacion(),
                        t.getInterpretacion(),
                        t.isBarrerasMovilidadDomicilio(),
                        t.isBarrerasMovilidadExterior(),
                        t.isBarrerasMovilidadTransporte(),
                        t.isBarrerasActividadFisica() ? "PRESENCIA" : "AUSENCIA",
                        t.isBarrerasDispositivosAuxiliares() ? "PRESENCIA" : "AUSENCIA"
                ))
                .toList();
    }

    /**
     * Consulta el ID local secuencial del paciente y verifica si ya cuenta con historial en este servicio.
     */
    public PacienteInfoResponseDTO obtenerInfoPaciente(String uidPaciente) {
        if (uidPaciente == null || uidPaciente.isBlank()) {
            throw new IllegalArgumentException("El identificador del paciente no puede estar vacio");
        }

        Optional<PacienteEntity> pacienteOpt = pacienteRepository.findByUidPaciente(uidPaciente);
        if (pacienteOpt.isPresent()) {
            PacienteEntity paciente = pacienteOpt.get();
            long total = testBarrerasRepository.countByIdPacienteLocal(paciente.getIdPacienteLocal());
            return new PacienteInfoResponseDTO(
                    paciente.getIdPacienteLocal(),
                    paciente.getUidPaciente(),
                    total > 0,
                    total
            );
        } else {
            return new PacienteInfoResponseDTO(
                    null,
                    uidPaciente,
                    false,
                    0L
            );
        }
    }
}
