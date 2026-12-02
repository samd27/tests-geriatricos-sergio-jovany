package com.inger.geriatria.cesd7.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.cesd7.domain.Cesd7BitmaskUtil;
import com.inger.geriatria.cesd7.domain.Cesd7Calculator;
import com.inger.geriatria.cesd7.domain.Cesd7Validator;
import com.inger.geriatria.cesd7.dto.request.RespuestaItemDTO;
import com.inger.geriatria.cesd7.dto.request.TestRequestDTO;
import com.inger.geriatria.cesd7.dto.response.*;
import com.inger.geriatria.cesd7.entity.InboxEventEntity;
import com.inger.geriatria.cesd7.entity.PacienteEntity;
import com.inger.geriatria.cesd7.entity.TestCesd7Entity;
import com.inger.geriatria.cesd7.repository.InboxEventRepository;
import com.inger.geriatria.cesd7.repository.PacienteRepository;
import com.inger.geriatria.cesd7.repository.TestCesd7Repository;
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
public class Cesd7Service {

    public static final int MAX_PAGE_SIZE = 100;

    private final TestCesd7Repository testCesd7Repository;
    private final PacienteRepository pacienteRepository;
    private final InboxEventRepository inboxEventRepository;
    private final Cesd7Calculator calculator;
    private final Cesd7Validator validator;
    private final Cesd7Producer producer;
    private final ObjectMapper objectMapper;

    public PreviewResponseDTO previsualizar(TestRequestDTO request) {
        validator.validarPayload(request);
        return calculator.calcular(request.respuestas(), request.observaciones());
    }

    @Transactional
    public OperationResponseDTO encolar(TestRequestDTO request, String idGeriatra, String idOperacion) {
        validator.validarPayload(request);
        PreviewResponseDTO preview = calculator.calcular(request.respuestas(), request.observaciones());

        String opId = (idOperacion != null && !idOperacion.isBlank())
                ? idOperacion
                : UUID.randomUUID().toString();

        Optional<InboxEventEntity> existente = inboxEventRepository.findByIdOperacion(opId);
        if (existente.isPresent()) {
            log.info("Replay idempotente para operacion {}", opId);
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
        Optional<TestCesd7Entity> opt;
        boolean esAdmin = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN"));
        boolean esGeriatraOProf = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO"));

        if (idPaciente != null && !idPaciente.isBlank()) {
            opt = testCesd7Repository.findByIdTestAndUidPaciente(idTest, idPaciente);
        } else if (esAdmin) {
            opt = testCesd7Repository.findById(idTest);
        } else if (idGeriatra != null && !idGeriatra.isBlank()) {
            opt = testCesd7Repository.findByIdTestAndIdGeriatra(idTest, idGeriatra);
            if (opt.isEmpty() && esGeriatraOProf) {
                opt = testCesd7Repository.findById(idTest);
            }
        } else {
            opt = Optional.empty();
        }

        return opt.map(t -> {
            Map<String, String> notasMap = Cesd7BitmaskUtil.parsearNotasJson(t.getNotasRespuestas(), objectMapper);
            List<RespuestaItemDTO> respuestas = Cesd7BitmaskUtil.fromBitmask(
                    t.getRespuestasBinarias() != null ? t.getRespuestasBinarias() : 0L,
                    notasMap
            );

            PreviewResponseDTO preview = calculator.calcular(respuestas, t.getObservaciones());

            String folio = t.getFolio() != null ? t.getFolio() : String.format("CESD7-%04d", t.getIdTest());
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

    @Transactional(readOnly = true)
    public List<HistorialItemDTO> obtenerHistorial(String idPaciente, int page, int size) {
        int pageIndex = Math.max(0, page - 1);
        int pageSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        PageRequest pageRequest = PageRequest.of(pageIndex, pageSize);

        Page<TestCesd7Entity> pagina = testCesd7Repository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente, pageRequest);

        return pagina.getContent().stream()
                .map(t -> new HistorialItemDTO(
                        t.getIdTest(),
                        t.getFolio() != null ? t.getFolio() : String.format("CESD7-%04d", t.getIdTest()),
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

    @Transactional(readOnly = true)
    public PacienteInfoResponseDTO obtenerInfoPaciente(String idPaciente) {
        Optional<PacienteEntity> pacienteOpt = pacienteRepository.findByUidPaciente(idPaciente);
        Long idPacienteLocal = pacienteOpt.map(PacienteEntity::getIdPacienteLocal).orElse(null);

        long totalTests = testCesd7Repository.countByUidPaciente(idPaciente);
        boolean tieneHistorial = totalTests > 0;

        HistorialItemDTO ultimoTest = testCesd7Repository
                .findFirstByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente)
                .map(t -> new HistorialItemDTO(
                        t.getIdTest(),
                        t.getFolio() != null ? t.getFolio() : String.format("CESD7-%04d", t.getIdTest()),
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

    @Transactional
    public GuardadoResultDTO guardarDesdeWorker(TestRequestDTO payload, String idGeriatra) {
        validator.validarPayload(payload);

        PacienteEntity paciente = pacienteRepository.findByUidPaciente(payload.idPaciente())
                .orElseGet(() -> {
                    PacienteEntity nuevo = PacienteEntity.builder()
                            .uidPaciente(payload.idPaciente())
                            .build();
                    return pacienteRepository.save(nuevo);
                });

        PreviewResponseDTO preview = calculator.calcular(payload.respuestas(), payload.observaciones());
        long bitmask = Cesd7BitmaskUtil.toBitmask(payload.respuestas());
        Map<String, String> notasMap = Cesd7BitmaskUtil.extraerNotasMap(payload.respuestas());
        String notasJson = Cesd7BitmaskUtil.serializarNotasJson(notasMap, objectMapper);

        int numeroEvaluacion = testCesd7Repository.findMaxNumeroEvaluacionByUidPaciente(payload.idPaciente())
                .orElse(0) + 1;

        TestCesd7Entity entity = TestCesd7Entity.builder()
                .tipoTest("CESD_7")
                .idPacienteLocal(paciente.getIdPacienteLocal())
                .uidPaciente(payload.idPaciente())
                .idGeriatra(requireEvaluador(idGeriatra))
                .fechaCreacion(payload.fechaCreacion() != null ? payload.fechaCreacion() : LocalDate.now())
                .numeroEvaluacion(numeroEvaluacion)
                .puntuacionTotal(preview.resultado().puntuacionTotal())
                .categoriaDepresion(preview.resultado().categoriaDepresion())
                .interpretacion(preview.interpretacion())
                .descripcion(preview.descripcion())
                .observaciones(payload.observaciones())
                .respuestasBinarias(bitmask)
                .notasRespuestas(notasJson)
                .build();

        TestCesd7Entity guardado = testCesd7Repository.saveAndFlush(entity);
        String folio = String.format("CESD7-%04d", guardado.getIdTest());
        guardado.setFolio(folio);
        testCesd7Repository.save(guardado);

        return new GuardadoResultDTO(guardado.getIdTest(), folio, numeroEvaluacion);
    }

    private String requireEvaluador(String idGeriatra) {
        if (idGeriatra == null || idGeriatra.isBlank()) {
            throw new IllegalArgumentException("Identificador de evaluador ausente en evento inbox");
        }
        return idGeriatra;
    }
}
