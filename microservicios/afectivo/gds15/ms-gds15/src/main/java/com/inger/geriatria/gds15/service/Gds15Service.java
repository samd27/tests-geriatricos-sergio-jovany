package com.inger.geriatria.gds15.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.inger.geriatria.gds15.domain.Gds15BitmaskUtil;
import com.inger.geriatria.gds15.domain.Gds15Calculator;
import com.inger.geriatria.gds15.domain.Gds15Validator;
import com.inger.geriatria.gds15.dto.request.RespuestaItemDTO;
import com.inger.geriatria.gds15.dto.request.TestRequestDTO;
import com.inger.geriatria.gds15.dto.response.*;
import com.inger.geriatria.gds15.entity.InboxEventEntity;
import com.inger.geriatria.gds15.entity.PacienteEntity;
import com.inger.geriatria.gds15.entity.TestGds15Entity;
import com.inger.geriatria.gds15.repository.InboxEventRepository;
import com.inger.geriatria.gds15.repository.PacienteRepository;
import com.inger.geriatria.gds15.repository.TestGds15Repository;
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
public class Gds15Service {

    public static final int MAX_PAGE_SIZE = 100;

    private final Gds15Validator validator;
    private final Gds15Calculator calculator;
    private final InboxEventRepository inboxEventRepository;
    private final TestGds15Repository testGds15Repository;
    private final PacienteRepository pacienteRepository;
    private final Gds15Producer producer;
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());

    @Transactional
    public OperationResponseDTO enqueue(TestRequestDTO request, String idGeriatra, String operacionHeader) {
        if (idGeriatra == null || idGeriatra.isBlank()) {
            throw new IllegalArgumentException("Identificador de evaluador requerido");
        }
        validator.validar(request);

        // Cálculo clínico inmediato en memoria
        PreviewResponseDTO analisis = calculator.calcular(request);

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
            log.error("Error al encolar test GDS-15: {}", e.getMessage(), e);
            throw new RuntimeException("Error encolando operacion: " + e.getMessage(), e);
        }
    }

    public Optional<TrackResponseDTO> track(String idOperacion) {
        return track(idOperacion, null, null);
    }

    public Optional<TrackResponseDTO> track(String idOperacion, String callerSubject, String callerPaciente) {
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
                });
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
        Optional<TestGds15Entity> opt;
        boolean esAdmin = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN"));
        boolean esGeriatraOProf = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO"));

        if (idPaciente != null && !idPaciente.isBlank()) {
            opt = testGds15Repository.findByIdTestAndUidPaciente(idTest, idPaciente);
        } else if (esAdmin) {
            opt = testGds15Repository.findById(idTest);
        } else if (idGeriatra != null && !idGeriatra.isBlank()) {
            opt = testGds15Repository.findByIdTestAndIdGeriatra(idTest, idGeriatra);
            if (opt.isEmpty() && esGeriatraOProf) {
                opt = testGds15Repository.findById(idTest);
            }
        } else {
            opt = Optional.empty();
        }

        return opt.map(t -> {
            Map<String, String> notasMap = Gds15BitmaskUtil.parsearNotasJson(t.getNotasRespuestas(), objectMapper);
            List<RespuestaItemDTO> respuestas = Gds15BitmaskUtil.fromBitmask(
                    t.getRespuestasBinarias() != null ? t.getRespuestasBinarias() : 0L,
                    notasMap
            );

            PreviewResponseDTO preview = calculator.calcular(respuestas, t.getObservaciones());

            String folio = t.getFolio() != null ? t.getFolio() : String.format("GDS15-%04d", t.getIdTest());
            int numEval = t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1;

            return new TestDetalleResponseDTO(
                    t.getIdTest(),
                    folio,
                    numEval,
                    t.getTipoTest(),
                    t.getUidPaciente(),
                    t.getIdGeriatra(),
                    t.getFechaCreacion(),
                    t.getPuntuacionTotal(),
                    t.getCategoriaDepresion(),
                    t.getInterpretacion(),
                    t.getDescripcion(),
                    t.getObservaciones(),
                    preview.resultado(),
                    respuestas
            );
        });
    }

    public List<HistorialItemDTO> obtenerHistorial(String idPaciente, int page, int size) {
        int pageIndex = Math.max(0, page - 1);
        int pageSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        PageRequest pageRequest = PageRequest.of(pageIndex, pageSize);

        Page<TestGds15Entity> pagina = testGds15Repository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente, pageRequest);

        return pagina.getContent().stream()
                .map(t -> new HistorialItemDTO(
                        t.getIdTest(),
                        t.getFolio() != null ? t.getFolio() : String.format("GDS15-%04d", t.getIdTest()),
                        t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1,
                        t.getUidPaciente(),
                        t.getIdGeriatra(),
                        t.getFechaCreacion(),
                        t.getPuntuacionTotal(),
                        t.getCategoriaDepresion(),
                        t.getInterpretacion()
                ))
                .toList();
    }

    public PacienteInfoResponseDTO obtenerInfoPaciente(String idPaciente) {
        Optional<PacienteEntity> pacienteOpt = pacienteRepository.findByUidPaciente(idPaciente);
        Long idPacienteLocal = pacienteOpt.map(PacienteEntity::getIdPacienteLocal).orElse(null);

        long totalTests = testGds15Repository.countByUidPaciente(idPaciente);
        boolean tieneHistorial = totalTests > 0;

        HistorialItemDTO ultimoTest = testGds15Repository
                .findFirstByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente)
                .map(t -> new HistorialItemDTO(
                        t.getIdTest(),
                        t.getFolio() != null ? t.getFolio() : String.format("GDS15-%04d", t.getIdTest()),
                        t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1,
                        t.getUidPaciente(),
                        t.getIdGeriatra(),
                        t.getFechaCreacion(),
                        t.getPuntuacionTotal(),
                        t.getCategoriaDepresion(),
                        t.getInterpretacion()
                ))
                .orElse(null);

        return new PacienteInfoResponseDTO(
                idPaciente,
                idPacienteLocal,
                tieneHistorial,
                totalTests,
                ultimoTest
        );
    }
}

