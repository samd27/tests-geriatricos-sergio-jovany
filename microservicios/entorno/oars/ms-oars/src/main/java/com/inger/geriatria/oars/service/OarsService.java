package com.inger.geriatria.oars.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.oars.domain.OarsBitmaskUtil;
import com.inger.geriatria.oars.domain.OarsCalculator;
import com.inger.geriatria.oars.domain.OarsValidator;
import com.inger.geriatria.oars.dto.request.RespuestaItemDTO;
import com.inger.geriatria.oars.dto.request.TestRequestDTO;
import com.inger.geriatria.oars.dto.response.*;
import com.inger.geriatria.oars.entity.InboxEventEntity;
import com.inger.geriatria.oars.entity.PacienteEntity;
import com.inger.geriatria.oars.entity.TestOarsEntity;
import com.inger.geriatria.oars.repository.InboxEventRepository;
import com.inger.geriatria.oars.repository.PacienteRepository;
import com.inger.geriatria.oars.repository.TestOarsRepository;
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
public class OarsService {

    public static final int MAX_PAGE_SIZE = 100;

    private final TestOarsRepository testOarsRepository;
    private final PacienteRepository pacienteRepository;
    private final InboxEventRepository inboxEventRepository;
    private final OarsCalculator calculator;
    private final OarsValidator validator;
    private final OarsProducer producer;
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
            log.info("Replay idempotente detectado para operacion OARS {}", opId);
            return new OperationResponseDTO(existente.get().getEstado(), opId, preview);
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
            log.error("Error al registrar evento inbox para operacion OARS {}: {}", opId, e.getMessage(), e);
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
            throw new AccessDeniedException("No tiene autorizacion para consultar el estado de la operacion OARS: " + inbox.getIdOperacion());
        }
    }

    @Transactional(readOnly = true)
    public Optional<TestDetalleResponseDTO> obtenerDetalle(Long idTest, String idPaciente, String idGeriatra, List<String> roles) {
        Optional<TestOarsEntity> opt;
        boolean esAdmin = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN"));
        boolean esGeriatraOProf = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO"));

        if (idPaciente != null && !idPaciente.isBlank()) {
            opt = testOarsRepository.findByIdTestAndUidPaciente(idTest, idPaciente);
        } else if (esAdmin) {
            opt = testOarsRepository.findById(idTest);
        } else if (idGeriatra != null && !idGeriatra.isBlank()) {
            opt = testOarsRepository.findByIdTestAndIdGeriatra(idTest, idGeriatra);
            if (opt.isEmpty() && esGeriatraOProf) {
                opt = testOarsRepository.findById(idTest);
            }
        } else {
            opt = Optional.empty();
        }

        return opt.map(t -> {
            Map<String, String> notasMap = OarsBitmaskUtil.parsearNotasJson(t.getNotasRespuestas(), objectMapper);
            List<RespuestaItemDTO> respuestas = OarsBitmaskUtil.fromBitmask(
                    t.getRespuestasBinarias() != null ? t.getRespuestasBinarias() : 0L,
                    notasMap
            );

            PreviewResponseDTO preview = calculator.calcular(respuestas, t.getEdadPaciente(), t.getObservaciones());

            String folio = t.getFolio() != null ? t.getFolio() : String.format("OARS-%04d", t.getIdTest());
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
                    t.getNivelRecursos(),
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

        Page<TestOarsEntity> pagina = testOarsRepository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente, pageRequest);

        return pagina.getContent().stream()
                .map(t -> new HistorialItemDTO(
                        t.getIdTest(),
                        t.getFolio() != null ? t.getFolio() : String.format("OARS-%04d", t.getIdTest()),
                        t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1,
                        t.getUidPaciente(),
                        t.getIdGeriatra(),
                        t.getFechaCreacion(),
                        t.getPuntuacionTotal(),
                        t.getNivelRecursos(),
                        t.getInterpretacion()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public PacienteInfoResponseDTO obtenerInfoPaciente(String uidPaciente) {
        Optional<PacienteEntity> pacienteOpt = pacienteRepository.findByUidPaciente(uidPaciente);
        long total = testOarsRepository.countByUidPaciente(uidPaciente);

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
            log.warn("Operacion no encontrada en inbox de OARS: {}", idOperacion);
            return;
        }

        InboxEventEntity inbox = inboxOpt.get();
        if ("done".equalsIgnoreCase(inbox.getEstado())) {
            log.info("Operacion OARS {} ya procesada anteriormente", idOperacion);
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
            long bitmask = OarsBitmaskUtil.toBitmask(request.respuestas());
            String notasJson = OarsBitmaskUtil.serializarNotasJson(request.respuestas(), objectMapper);

            int numeroEvaluacion = testOarsRepository.findMaxNumeroEvaluacionByUidPaciente(request.idPaciente())
                    .orElse(0) + 1;

            TestOarsEntity testEntity = TestOarsEntity.builder()
                    .tipoTest("OARS")
                    .pacienteLocal(paciente)
                    .uidPaciente(request.idPaciente())
                    .idGeriatra(inbox.getIdUsuario() != null ? inbox.getIdUsuario() : "EVALUADOR_NO_ESPECIFICADO")
                    .fechaCreacion(request.fechaCreacion() != null ? request.fechaCreacion() : LocalDate.now())
                    .numeroEvaluacion(numeroEvaluacion)
                    .puntuacionTotal(preview.resultado().puntuacionTotal())
                    .nivelRecursos(preview.resultado().nivelRecursos())
                    .edadPaciente(request.edad())
                    .interpretacion(preview.interpretacion())
                    .descripcion(preview.descripcion())
                    .observaciones(request.observaciones())
                    .respuestasBinarias(bitmask)
                    .notasRespuestas(notasJson)
                    .build();

            testEntity = testOarsRepository.saveAndFlush(testEntity);
            String folio = String.format("OARS-%04d", testEntity.getIdTest());
            testEntity.setFolio(folio);
            testOarsRepository.save(testEntity);

            inbox.setEstado("done");
            inbox.setIdTest(testEntity.getIdTest());
            inbox.setFolio(folio);
            inbox.setNumeroEvaluacion(numeroEvaluacion);
            inboxEventRepository.saveAndFlush(inbox);
            log.info("Test OARS procesado y persistido con éxito [idTest={}, folio={}, eval={}, idOperacion={}]",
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
}

