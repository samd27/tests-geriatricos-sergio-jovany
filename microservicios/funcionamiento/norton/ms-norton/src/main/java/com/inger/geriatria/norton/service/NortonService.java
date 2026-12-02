package com.inger.geriatria.norton.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.norton.domain.NortonBitmaskUtil;
import com.inger.geriatria.norton.domain.NortonCalculator;
import com.inger.geriatria.norton.domain.NortonValidator;
import com.inger.geriatria.norton.dto.request.RespuestaItemDTO;
import com.inger.geriatria.norton.dto.request.TestRequestDTO;
import com.inger.geriatria.norton.dto.response.*;
import com.inger.geriatria.norton.entity.InboxEventEntity;
import com.inger.geriatria.norton.entity.PacienteEntity;
import com.inger.geriatria.norton.entity.TestNortonEntity;
import com.inger.geriatria.norton.repository.InboxEventRepository;
import com.inger.geriatria.norton.repository.PacienteRepository;
import com.inger.geriatria.norton.repository.TestNortonRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class NortonService {

    public static final int MAX_PAGE_SIZE = 100;

    private final TestNortonRepository testNortonRepository;
    private final PacienteRepository pacienteRepository;
    private final InboxEventRepository inboxEventRepository;
    private final NortonCalculator calculator;
    private final NortonValidator validator;
    private final NortonProducer producer;
    private final ObjectMapper objectMapper;

    public PreviewResponseDTO previsualizar(TestRequestDTO request) {
        validator.validarPayload(request);
        return calculator.calcular(request.respuestas(), request.edad(), request.observaciones());
    }

    @Transactional
    public OperationResponseDTO encolar(TestRequestDTO request, String idGeriatra, String idOperacion) {
        validator.validarPayload(request);
        PreviewResponseDTO preview = calculator.calcular(request.respuestas(), request.edad(), request.observaciones());

        String opId = (idOperacion != null && !idOperacion.isBlank())
                ? idOperacion
                : UUID.randomUUID().toString();

        Optional<InboxEventEntity> existente = inboxEventRepository.findByIdOperacion(opId);
        if (existente.isPresent()) {
            InboxEventEntity inbox = existente.get();
            boolean mismoUsuario = (inbox.getIdUsuario() == null && idGeriatra == null) ||
                    (inbox.getIdUsuario() != null && inbox.getIdUsuario().equalsIgnoreCase(idGeriatra));
            boolean mismoPaciente = (inbox.getIdPaciente() == null && request.idPaciente() == null) ||
                    (inbox.getIdPaciente() != null && inbox.getIdPaciente().equalsIgnoreCase(request.idPaciente()));

            if (!mismoUsuario || !mismoPaciente) {
                log.warn("Conflicto de idempotencia en operación {}: usuario o paciente no coinciden", opId);
                throw new IllegalArgumentException("Conflicto de idempotencia: el identificador de operación '" + opId
                        + "' ya fue utilizado por otro usuario o con un paciente diferente");
            }

            log.info("Replay idempotente verificado para operacion {}", opId);
            return new OperationResponseDTO(inbox.getEstado(), opId, preview);
        }

        try {
            String payloadJson = objectMapper.writeValueAsString(request);
            InboxEventEntity inbox = InboxEventEntity.builder()
                    .idOperacion(opId)
                    .idUsuario(idGeriatra)
                    .idPaciente(request.idPaciente())
                    .estado("received")
                    .payload(payloadJson)
                    .build();
            inboxEventRepository.saveAndFlush(inbox);

            Map<String, Object> mensaje = new HashMap<>();
            mensaje.put("idOperacion", opId);
            mensaje.put("idGeriatra", idGeriatra);
            mensaje.put("idPaciente", request.idPaciente());
            mensaje.put("fechaCreacion", (request.fechaCreacion() != null ? request.fechaCreacion() : java.time.LocalDate.now()).toString());

            if (org.springframework.transaction.support.TransactionSynchronizationManager.isSynchronizationActive()) {
                org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                    new org.springframework.transaction.support.TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            producer.enviarEventoCreacion(mensaje);
                        }
                    }
                );
            } else {
                producer.enviarEventoCreacion(mensaje);
            }

            return new OperationResponseDTO("received", opId, preview);
        } catch (Exception e) {
            log.error("Error al registrar evento inbox para operacion {}: {}", opId, e.getMessage(), e);
            throw new RuntimeException("Error al registrar operacion asincrona: " + e.getMessage(), e);
        }
    }

    @Transactional(readOnly = true)
    public Optional<TrackResponseDTO> consultarTrack(String idOperacion, String callerSubject, String callerPaciente) {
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

    @Transactional(readOnly = true)
    public Optional<TestDetalleResponseDTO> obtenerDetalle(Long idTest, String idPaciente, String idGeriatra, List<String> roles) {
        Optional<TestNortonEntity> opt;
        boolean esAdmin = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN"));
        boolean esGeriatraOProf = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO"));

        if (idPaciente != null && !idPaciente.isBlank()) {
            opt = testNortonRepository.findByIdTestAndUidPaciente(idTest, idPaciente);
        } else if (esAdmin) {
            opt = testNortonRepository.findById(idTest);
        } else if (idGeriatra != null && !idGeriatra.isBlank()) {
            opt = testNortonRepository.findByIdTestAndIdGeriatra(idTest, idGeriatra);
            if (opt.isEmpty() && esGeriatraOProf) {
                opt = testNortonRepository.findById(idTest);
            }
        } else {
            opt = Optional.empty();
        }

        return opt.map(t -> {
            Map<String, String> notasMap = NortonBitmaskUtil.parsearNotasJson(t.getNotasRespuestas(), objectMapper);
            List<RespuestaItemDTO> respuestas = NortonBitmaskUtil.fromBitmask(
                    t.getRespuestasBinarias() != null ? t.getRespuestasBinarias() : 0L,
                    notasMap
            );

            PreviewResponseDTO preview = calculator.calcular(respuestas, t.getEdadPaciente(), t.getObservaciones());

            String folio = t.getFolio() != null ? t.getFolio() : String.format("NORT-%04d", t.getIdTest());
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
                    t.getNivelRiesgo(),
                    t.getEdadPaciente(),
                    t.getInterpretacion(),
                    t.getDescripcion(),
                    t.getObservaciones(),
                    preview.resultado(),
                    respuestas
            );
        });
    }

    @Transactional(readOnly = true)
    public List<HistorialItemDTO> obtenerHistorial(String idPaciente, int page, int size) {
        int pageIndex = Math.max(0, page - 1);
        int pageSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        PageRequest pageRequest = PageRequest.of(pageIndex, pageSize);

        Page<TestNortonEntity> pagina = testNortonRepository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente, pageRequest);

        return pagina.getContent().stream()
                .map(t -> new HistorialItemDTO(
                        t.getIdTest(),
                        t.getFolio() != null ? t.getFolio() : String.format("NORT-%04d", t.getIdTest()),
                        t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1,
                        t.getUidPaciente(),
                        t.getIdGeriatra(),
                        t.getFechaCreacion(),
                        t.getPuntuacionTotal(),
                        t.getNivelRiesgo(),
                        t.getInterpretacion()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public PacienteInfoResponseDTO obtenerInfoPaciente(String uidPaciente) {
        Optional<PacienteEntity> pacienteOpt = pacienteRepository.findByUidPaciente(uidPaciente);
        long total = testNortonRepository.countByUidPaciente(uidPaciente);

        return new PacienteInfoResponseDTO(
                uidPaciente,
                pacienteOpt.map(PacienteEntity::getIdPacienteLocal).orElse(null),
                total > 0,
                total
        );
    }

    @Transactional
    public void procesarMensajeAsync(String idOperacion) {
        Optional<InboxEventEntity> inboxOpt = inboxEventRepository.findByIdOperacion(idOperacion);
        if (inboxOpt.isEmpty()) {
            log.warn("Operacion no encontrada en inbox de Norton: {}", idOperacion);
            return;
        }

        InboxEventEntity inbox = inboxOpt.get();
        if ("done".equalsIgnoreCase(inbox.getEstado())) {
            log.info("Operacion Norton {} ya procesada anteriormente", idOperacion);
            return;
        }

        inbox.setEstado("processing");
        inboxEventRepository.saveAndFlush(inbox);

        try {
            TestRequestDTO request = objectMapper.readValue(inbox.getPayload(), TestRequestDTO.class);
            validator.validarPayload(request);

            PacienteEntity paciente = pacienteRepository.findByUidPaciente(request.idPaciente())
                    .orElseGet(() -> pacienteRepository.save(new PacienteEntity(request.idPaciente())));

            PreviewResponseDTO preview = calculator.calcular(request.respuestas(), request.edad(), request.observaciones());
            long bitmask = NortonBitmaskUtil.toBitmask(request.respuestas());
            String notasJson = NortonBitmaskUtil.serializarNotasJson(request.respuestas(), objectMapper);

            int numeroEvaluacion = testNortonRepository.findMaxNumeroEvaluacionByUidPaciente(request.idPaciente())
                    .orElse(0) + 1;

            TestNortonEntity testEntity = TestNortonEntity.builder()
                    .tipoTest("NORTON")
                    .pacienteLocal(paciente)
                    .uidPaciente(request.idPaciente())
                    .idGeriatra(requireEvaluador(inbox.getIdUsuario()))
                    .fechaCreacion(request.fechaCreacion() != null ? request.fechaCreacion() : LocalDate.now())
                    .numeroEvaluacion(numeroEvaluacion)
                    .puntuacionTotal(preview.resultado().puntuacionTotal())
                    .nivelRiesgo(preview.resultado().nivelRiesgo())
                    .edadPaciente(request.edad())
                    .interpretacion(preview.interpretacion())
                    .descripcion(preview.descripcion())
                    .observaciones(request.observaciones())
                    .respuestasBinarias(bitmask)
                    .notasRespuestas(notasJson)
                    .build();

            testEntity = testNortonRepository.saveAndFlush(testEntity);
            String folio = String.format("NORT-%04d", testEntity.getIdTest());
            testEntity.setFolio(folio);
            testNortonRepository.save(testEntity);

            inbox.setEstado("done");
            inbox.setIdTest(testEntity.getIdTest());
            inbox.setFolio(folio);
            inbox.setNumeroEvaluacion(numeroEvaluacion);
            inboxEventRepository.saveAndFlush(inbox);
            log.info("Test de Norton procesado y persistido con éxito [idTest={}, folio={}, eval={}, idOperacion={}]",
                    testEntity.getIdTest(), folio, numeroEvaluacion, idOperacion);

        } catch (IllegalArgumentException | com.fasterxml.jackson.core.JsonProcessingException e) {
            log.warn("Error de validacion al procesar operacion {}: {}", idOperacion, e.getMessage());
            inbox.setEstado("failed");
            inbox.setError("Error de validacion en los datos de la evaluacion");
            inboxEventRepository.saveAndFlush(inbox);
        } catch (Exception e) {
            log.error("Fallo interno al procesar operacion {}: {}", idOperacion, e.getMessage(), e);
            inbox.setEstado("failed");
            inbox.setError("Error interno al procesar la evaluacion. Por favor intente nuevamente.");
            inboxEventRepository.saveAndFlush(inbox);
            throw new RuntimeException("Error interno procesando operacion " + idOperacion, e);
        }
    }

    private String requireEvaluador(String idGeriatra) {
        if (idGeriatra == null || idGeriatra.isBlank()) {
            throw new IllegalArgumentException("Identificador de evaluador ausente en evento inbox");
        }
        return idGeriatra;
    }
}
