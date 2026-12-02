package com.inger.geriatria.g8.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.g8.domain.CalculoClinicoG8;
import com.inger.geriatria.g8.domain.G8Calculator;
import com.inger.geriatria.g8.domain.G8Validator;
import com.inger.geriatria.g8.dto.*;
import com.inger.geriatria.g8.entity.InboxEventEntity;
import com.inger.geriatria.g8.entity.PacienteEntity;
import com.inger.geriatria.g8.entity.TestG8Entity;
import com.inger.geriatria.g8.repository.InboxEventRepository;
import com.inger.geriatria.g8.repository.PacienteRepository;
import com.inger.geriatria.g8.repository.TestG8Repository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class G8Service {

    public static final int MAX_PAGE_SIZE = 100;
    public static final String FOLIO_PREFIX = "G8";

    private final TestG8Repository testG8Repository;
    private final PacienteRepository pacienteRepository;
    private final InboxEventRepository inboxEventRepository;
    private final G8Calculator calculator;
    private final G8Validator validator;
    private final G8Producer producer;
    private final ObjectMapper objectMapper;

    public G8PreviewResponseDTO previsualizar(G8RequestDTO request) {
        if (request.idPaciente() == null || request.idPaciente().isBlank()) {
            throw new IllegalArgumentException("idPaciente es obligatorio");
        }
        validator.validar(request.respuestas());
        CalculoClinicoG8 calculo = calculator.calcular(request.respuestas());
        return mapToPreview(calculo, request.observaciones());
    }

    @Transactional
    public OperationResponseDTO encolar(G8RequestDTO request, String idGeriatra, String idOperacion) {
        if (request.idPaciente() == null || request.idPaciente().isBlank()) {
            throw new IllegalArgumentException("idPaciente es obligatorio");
        }
        validator.validar(request.respuestas());
        CalculoClinicoG8 calculo = calculator.calcular(request.respuestas());
        G8PreviewResponseDTO preview = mapToPreview(calculo, request.observaciones());

        String opId = (idOperacion != null && !idOperacion.isBlank())
                ? idOperacion
                : UUID.randomUUID().toString();

        Optional<InboxEventEntity> existente = inboxEventRepository.findByIdOperacion(opId);
        if (existente.isPresent()) {
            log.info("Replay idempotente detectado para operación G8 {}", opId);
            return new OperationResponseDTO(existente.get().getEstado(), opId, preview);
        }

        try {
            String payloadJson = objectMapper.writeValueAsString(request);
            InboxEventEntity inbox = InboxEventEntity.builder()
                    .idOperacion(opId)
                    .idUsuario(idGeriatra != null ? idGeriatra : request.idGeriatra())
                    .idPaciente(request.idPaciente())
                    .estado("received")
                    .payload(payloadJson)
                    .build();
            inboxEventRepository.saveAndFlush(inbox);

            Map<String, Object> mensaje = new HashMap<>();
            mensaje.put("idOperacion", opId);
            mensaje.put("idGeriatra", inbox.getIdUsuario());
            mensaje.put("idPaciente", request.idPaciente());

            if (TransactionSynchronizationManager.isSynchronizationActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        producer.enviarEventoCreacion(mensaje);
                    }
                });
            } else {
                producer.enviarEventoCreacion(mensaje);
            }

            return new OperationResponseDTO("received", opId, preview);
        } catch (Exception e) {
            log.error("Error al registrar evento inbox para operación G8 {}: {}", opId, e.getMessage(), e);
            throw new RuntimeException("Error al registrar operación asíncrona: " + e.getMessage(), e);
        }
    }

    @Transactional(readOnly = true)
    public Optional<OperationStatusResponseDTO> consultarTrack(String idOperacion, String callerSubject, String callerPaciente) {
        return inboxEventRepository.findByIdOperacion(idOperacion)
                .map(inbox -> {
                    validarAccesoOperacion(inbox, callerSubject, callerPaciente);
                    return new OperationStatusResponseDTO(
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
            throw new AccessDeniedException("No tiene autorización para consultar el estado de la operación G8: " + inbox.getIdOperacion());
        }
    }

    @Transactional(readOnly = true)
    public Optional<TestDetalleResponseDTO> obtenerDetalle(Long idTest, String idPaciente, String idGeriatra, List<String> roles) {
        Optional<TestG8Entity> opt;
        boolean esAdmin = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN"));
        boolean esGeriatraOProf = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO"));

        if (idPaciente != null && !idPaciente.isBlank()) {
            opt = testG8Repository.findByIdTestAndUidPaciente(idTest, idPaciente);
        } else if (esAdmin) {
            opt = testG8Repository.findById(idTest);
        } else if (idGeriatra != null && !idGeriatra.isBlank()) {
            opt = testG8Repository.findByIdTestAndIdGeriatra(idTest, idGeriatra);
            if (opt.isEmpty() && esGeriatraOProf) {
                opt = testG8Repository.findById(idTest);
            }
        } else {
            opt = Optional.empty();
        }

        return opt.map(t -> {
            Map<String, Object> respuestasMap = new HashMap<>();
            if (t.getRespuestasJson() != null && !t.getRespuestasJson().isBlank()) {
                try {
                    respuestasMap = objectMapper.readValue(t.getRespuestasJson(), new TypeReference<Map<String, Object>>() {});
                } catch (Exception e) {
                    log.warn("No se pudo deserializar respuestasJson del test G8 #{}: {}", t.getIdTest(), e.getMessage());
                }
            }

            String folio = t.getFolio() != null ? t.getFolio() : String.format("%s-%04d", FOLIO_PREFIX, t.getIdTest());
            int numEval = t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1;

            return new TestDetalleResponseDTO(
                    t.getIdTest(),
                    folio,
                    numEval,
                    t.getUidPaciente(),
                    t.getIdGeriatra(),
                    t.getFechaCreacion(),
                    t.getPuntuacionTotal(),
                    t.isVulnerable(),
                    t.getNivelRiesgo(),
                    t.getInterpretacion(),
                    t.getDescripcion(),
                    t.getObservaciones(),
                    respuestasMap
            );
        });
    }

    @Transactional(readOnly = true)
    public List<HistorialItemDTO> obtenerHistorial(String idPaciente, int page, int size) {
        int pageIndex = Math.max(0, page - 1);
        int pageSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        PageRequest pageRequest = PageRequest.of(pageIndex, pageSize);

        Page<TestG8Entity> pagina = testG8Repository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente, pageRequest);

        return pagina.getContent().stream()
                .map(t -> new HistorialItemDTO(
                        t.getIdTest(),
                        t.getFolio() != null ? t.getFolio() : String.format("%s-%04d", FOLIO_PREFIX, t.getIdTest()),
                        t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1,
                        t.getUidPaciente(),
                        t.getIdGeriatra(),
                        t.getFechaCreacion(),
                        t.getPuntuacionTotal(),
                        t.isVulnerable(),
                        t.getNivelRiesgo(),
                        t.getInterpretacion(),
                        t.getDescripcion()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public PacienteInfoDTO obtenerInfoPaciente(String idPaciente) {
        long total = testG8Repository.countByUidPaciente(idPaciente);
        return new PacienteInfoDTO(total > 0, total);
    }

    @Transactional
    public void procesarMensajeAsync(String idOperacion) {
        Optional<InboxEventEntity> inboxOpt = inboxEventRepository.findByIdOperacion(idOperacion);
        if (inboxOpt.isEmpty()) {
            log.warn("Operación no encontrada en inbox G8: {}", idOperacion);
            return;
        }

        InboxEventEntity inbox = inboxOpt.get();
        if ("done".equalsIgnoreCase(inbox.getEstado())) {
            log.info("Operación G8 {} ya procesada anteriormente", idOperacion);
            return;
        }

        inbox.setEstado("processing");
        inboxEventRepository.saveAndFlush(inbox);

        try {
            G8RequestDTO request = objectMapper.readValue(inbox.getPayload(), G8RequestDTO.class);
            validator.validar(request.respuestas());

            PacienteEntity paciente = pacienteRepository.findByUidPaciente(request.idPaciente())
                    .orElseGet(() -> {
                        PacienteEntity nuevo = PacienteEntity.builder()
                                .uidPaciente(request.idPaciente())
                                .build();
                        return pacienteRepository.save(nuevo);
                    });

            CalculoClinicoG8 calculo = calculator.calcular(request.respuestas());

            int numeroEvaluacion = testG8Repository.findMaxNumeroEvaluacionByUidPaciente(request.idPaciente())
                    .orElse(0) + 1;

            String respuestasJsonStr = objectMapper.writeValueAsString(request.respuestas());

            TestG8Entity testEntity = TestG8Entity.builder()
                    .tipoTest("G8")
                    .idPacienteLocal(paciente.getIdPacienteLocal())
                    .uidPaciente(request.idPaciente())
                    .idGeriatra(requireEvaluador(inbox.getIdUsuario()))
                    .fechaCreacion(LocalDate.now())
                    .numeroEvaluacion(numeroEvaluacion)
                    .puntuacionTotal(calculo.puntuacionTotal())
                    .vulnerable(calculo.vulnerable())
                    .nivelRiesgo(calculo.nivelRiesgo())
                    .interpretacion(calculo.clasificacionClinica())
                    .descripcion(calculo.descripcionClinica())
                    .observaciones(request.observaciones())
                    .respuestasJson(respuestasJsonStr)
                    .build();

            testEntity = testG8Repository.saveAndFlush(testEntity);
            String folio = String.format("%s-%04d", FOLIO_PREFIX, testEntity.getIdTest());
            testEntity.setFolio(folio);
            testG8Repository.save(testEntity);

            inbox.setEstado("done");
            inbox.setIdTest(testEntity.getIdTest());
            inbox.setFolio(folio);
            inbox.setNumeroEvaluacion(numeroEvaluacion);
            inboxEventRepository.saveAndFlush(inbox);
            log.info("Test G8 procesado exitosamente [idTest={}, folio={}, eval={}, idOperacion={}]",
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

    private G8PreviewResponseDTO mapToPreview(CalculoClinicoG8 calculo, String observaciones) {
        return new G8PreviewResponseDTO(calculo, calculo.clasificacionClinica(), calculo.descripcionClinica());
    }

    private String requireEvaluador(String idGeriatra) {
        if (idGeriatra == null || idGeriatra.isBlank()) {
            throw new IllegalArgumentException("Identificador de evaluador ausente en evento inbox");
        }
        return idGeriatra;
    }
}
