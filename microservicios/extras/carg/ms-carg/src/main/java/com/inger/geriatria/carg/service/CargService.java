package com.inger.geriatria.carg.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.carg.domain.CalculoClinicoCarg;
import com.inger.geriatria.carg.domain.CargCalculator;
import com.inger.geriatria.carg.domain.CargValidator;
import com.inger.geriatria.carg.dto.*;
import com.inger.geriatria.carg.entity.InboxEventEntity;
import com.inger.geriatria.carg.entity.PacienteEntity;
import com.inger.geriatria.carg.entity.TestCargEntity;
import com.inger.geriatria.carg.repository.InboxEventRepository;
import com.inger.geriatria.carg.repository.PacienteRepository;
import com.inger.geriatria.carg.repository.TestCargRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class CargService {

    public static final int MAX_PAGE_SIZE = 100;
    public static final String FOLIO_PREFIX = "CARG";

    private final TestCargRepository testCargRepository;
    private final PacienteRepository pacienteRepository;
    private final InboxEventRepository inboxEventRepository;
    private final CargCalculator calculator;
    private final CargValidator validator;
    private final CargProducer producer;
    private final ObjectMapper objectMapper;

    public CargPreviewResponseDTO previsualizar(CargRequestDTO request) {
        validator.validar(request);
        Map<String, Number> respuestasMap = convertirRespuestasAMap(request.respuestas());
        Map<String, String> notasMap = convertirNotasAMap(request.respuestas());
        CalculoClinicoCarg calculo = calculator.calcular(respuestasMap, notasMap, request.edad());
        return mapToPreview(calculo, request.edad(), request.observaciones());
    }

    @Transactional
    public OperationResponseDTO encolar(CargRequestDTO request, String idGeriatra, String idOperacion) {
        validator.validar(request);
        Map<String, Number> respuestasMap = convertirRespuestasAMap(request.respuestas());
        Map<String, String> notasMap = convertirNotasAMap(request.respuestas());
        CalculoClinicoCarg calculo = calculator.calcular(respuestasMap, notasMap, request.edad());
        CargPreviewResponseDTO preview = mapToPreview(calculo, request.edad(), request.observaciones());

        String opId = (idOperacion != null && !idOperacion.isBlank())
                ? idOperacion
                : UUID.randomUUID().toString();

        Optional<InboxEventEntity> existente = inboxEventRepository.findByOperationId(opId);
        if (existente.isPresent()) {
            log.info("Replay idempotente detectado para operación CARG {}", opId);
            return new OperationResponseDTO(existente.get().getStatus(), opId, preview);
        }

        try {
            String payloadJson = objectMapper.writeValueAsString(request);
            InboxEventEntity inbox = InboxEventEntity.builder()
                    .operationId(opId)
                    .idGeriatra(idGeriatra != null ? idGeriatra : request.idGeriatra())
                    .uidPaciente(request.idPaciente())
                    .status("received")
                    .payloadJson(payloadJson)
                    .build();
            inboxEventRepository.saveAndFlush(inbox);

            Map<String, Object> mensaje = new HashMap<>();
            mensaje.put("idOperacion", opId);
            mensaje.put("idGeriatra", inbox.getIdGeriatra());
            mensaje.put("uidPaciente", request.idPaciente());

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
            log.error("Error al registrar evento inbox para operación CARG {}: {}", opId, e.getMessage(), e);
            throw new RuntimeException("Error al registrar operación asíncrona: " + e.getMessage(), e);
        }
    }

    @Transactional(readOnly = true)
    public Optional<OperationStatusResponseDTO> consultarTrack(String operationId, String callerSubject, String callerPaciente) {
        return inboxEventRepository.findByOperationId(operationId)
                .map(inbox -> {
                    validarAccesoOperacion(inbox, callerSubject, callerPaciente);
                    return new OperationStatusResponseDTO(
                            inbox.getOperationId(),
                            inbox.getStatus(),
                            inbox.getIdTest(),
                            inbox.getFolio(),
                            inbox.getNumeroEvaluacion(),
                            null
                    );
                });
    }

    private void validarAccesoOperacion(InboxEventEntity inbox, String callerSubject, String callerPaciente) {
        boolean tieneUsuario = inbox.getIdGeriatra() != null && !inbox.getIdGeriatra().isBlank();
        boolean tienePaciente = inbox.getUidPaciente() != null && !inbox.getUidPaciente().isBlank();

        if (!tieneUsuario && !tienePaciente) {
            return;
        }

        boolean coincideUsuario = callerSubject != null && tieneUsuario && callerSubject.equalsIgnoreCase(inbox.getIdGeriatra());
        boolean coincidePaciente = tienePaciente && (
                (callerPaciente != null && callerPaciente.equalsIgnoreCase(inbox.getUidPaciente())) ||
                (callerSubject != null && callerSubject.equalsIgnoreCase(inbox.getUidPaciente()))
        );

        if (!coincideUsuario && !coincidePaciente) {
            throw new AccessDeniedException("No tiene autorización para consultar el estado de la operación CARG: " + inbox.getOperationId());
        }
    }

    @Transactional(readOnly = true)
    public Optional<TestDetalleResponseDTO> obtenerDetalle(Long idTest, String idPaciente, String idGeriatra, List<String> roles) {
        Optional<TestCargEntity> opt = testCargRepository.findById(idTest);
        if (opt.isEmpty()) {
            return Optional.empty();
        }

        TestCargEntity t = opt.get();

        // Validación anti-IDOR
        boolean esAdmin = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN"));
        boolean esEvaluador = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO") ||
                r.equalsIgnoreCase("EVALUADOR") || r.equalsIgnoreCase("ROLE_EVALUADOR"));

        if (!esAdmin && !esEvaluador) {
            if (idPaciente != null && !idPaciente.equalsIgnoreCase(t.getUidPaciente())) {
                throw new AccessDeniedException("No tiene autorización para consultar el test de otro paciente");
            }
        }

        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        if (t.getRespuestasJson() != null && !t.getRespuestasJson().isBlank()) {
            try {
                respuestas = objectMapper.readValue(t.getRespuestasJson(), new TypeReference<List<RespuestaItemDTO>>() {});
            } catch (Exception e) {
                log.warn("No se pudo deserializar respuestasJson del test CARG #{}: {}", t.getIdTest(), e.getMessage());
            }
        }

        Map<String, Number> respuestasMap = convertirRespuestasAMap(respuestas);
        Map<String, String> notasMap = convertirNotasAMap(respuestas);
        CalculoClinicoCarg calculo = calculator.calcular(respuestasMap, notasMap, t.getEdad());
        CargPreviewResponseDTO.ResultadoDetalle resultado = mapToResultadoDetalle(calculo, t.getEdad(), t.getObservaciones());

        String fechaFormateada = t.getFechaCreacion() != null
                ? t.getFechaCreacion().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"))
                : LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));

        return Optional.of(TestDetalleResponseDTO.builder()
                .idTest(t.getIdTest())
                .folio(t.getFolio())
                .numeroEvaluacion(t.getNumeroEvaluacion())
                .tipoTest("CARG")
                .idPaciente(t.getUidPaciente())
                .idGeriatra(t.getIdGeriatra())
                .fechaCreacion(fechaFormateada)
                .puntuacionTotal(t.getPuntuacionTotal())
                .dominiosComprometidos(t.getDominiosComprometidos())
                .nivelRiesgo(t.getNivelRiesgo())
                .edad(t.getEdad())
                .interpretacion(t.getInterpretacion())
                .descripcion(t.getDescripcion())
                .observaciones(t.getObservaciones())
                .resultado(resultado)
                .respuestas(respuestas)
                .build());
    }

    @Transactional(readOnly = true)
    public List<HistorialItemDTO> obtenerHistorial(String idPaciente, int page, int size) {
        int pageIndex = Math.max(0, page - 1);
        int pageSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        PageRequest pageRequest = PageRequest.of(pageIndex, pageSize);

        List<TestCargEntity> lista = testCargRepository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente, pageRequest);

        return lista.stream()
                .map(t -> {
                    String fechaFormateada = t.getFechaCreacion() != null
                            ? t.getFechaCreacion().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"))
                            : "";
                    return new HistorialItemDTO(
                            t.getIdTest(),
                            t.getFolio(),
                            t.getNumeroEvaluacion(),
                            t.getUidPaciente(),
                            t.getIdGeriatra(),
                            fechaFormateada,
                            t.getPuntuacionTotal(),
                            t.getDominiosComprometidos(),
                            t.getNivelRiesgo(),
                            t.getInterpretacion()
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public PacienteInfoDTO obtenerInfoPaciente(String idPaciente) {
        Optional<PacienteEntity> pacienteOpt = pacienteRepository.findByUidPaciente(idPaciente);
        long idLocal = pacienteOpt.map(PacienteEntity::getIdPacienteLocal).orElse(0L);
        long total = testCargRepository.countByUidPaciente(idPaciente);
        return new PacienteInfoDTO(idPaciente, idLocal, total > 0, total);
    }

    @Transactional
    public void procesarMensajeAsync(String operationId) {
        Optional<InboxEventEntity> inboxOpt = inboxEventRepository.findByOperationId(operationId);
        if (inboxOpt.isEmpty()) {
            log.warn("Operación no encontrada en inbox CARG: {}", operationId);
            return;
        }

        InboxEventEntity inbox = inboxOpt.get();
        if ("done".equalsIgnoreCase(inbox.getStatus())) {
            log.info("Operación CARG {} ya procesada anteriormente", operationId);
            return;
        }

        inbox.setStatus("processing");
        inboxEventRepository.saveAndFlush(inbox);

        try {
            CargRequestDTO request = objectMapper.readValue(inbox.getPayloadJson(), CargRequestDTO.class);
            validator.validar(request);

            PacienteEntity paciente = pacienteRepository.findByUidPaciente(request.idPaciente())
                    .orElseGet(() -> {
                        PacienteEntity nuevo = PacienteEntity.builder()
                                .uidPaciente(request.idPaciente())
                                .build();
                        return pacienteRepository.save(nuevo);
                    });

            Map<String, Number> respuestasMap = convertirRespuestasAMap(request.respuestas());
            Map<String, String> notasMap = convertirNotasAMap(request.respuestas());
            CalculoClinicoCarg calculo = calculator.calcular(respuestasMap, notasMap, request.edad());

            int numeroEvaluacion = testCargRepository.findMaxNumeroEvaluacionByUidPaciente(request.idPaciente())
                    .orElse(0) + 1;

            String respuestasJsonStr = objectMapper.writeValueAsString(request.respuestas());

            TestCargEntity testEntity = TestCargEntity.builder()
                    .uidPaciente(request.idPaciente())
                    .idGeriatra(requireEvaluador(inbox.getIdGeriatra()))
                    .fechaCreacion(LocalDateTime.now())
                    .numeroEvaluacion(numeroEvaluacion)
                    .folio("TEMP")
                    .edad(request.edad())
                    .puntuacionTotal(calculo.getPuntuacionTotal())
                    .dominiosComprometidos(calculo.getDominiosComprometidos())
                    .nivelRiesgo(calculo.getNivelRiesgo())
                    .interpretacion(calculo.getInterpretacion())
                    .descripcion(calculo.getDescripcion())
                    .numCaidas(calculo.getNumCaidas())
                    .tiempoMarcha(calculo.getTiempoMarcha())
                    .puntajeMiniCog(calculo.getPuntajeMiniCog())
                    .puntajeGds5(calculo.getPuntajeGds5())
                    .puntajeApoyoSocial(calculo.getPuntajeApoyoSocial())
                    .puntajeAnsiedad(calculo.getPuntajeAnsiedad())
                    .numComorbilidades(calculo.getNumComorbilidades())
                    .respuestasJson(respuestasJsonStr)
                    .observaciones(request.observaciones())
                    .build();

            testEntity = testCargRepository.saveAndFlush(testEntity);
            String folio = String.format("%s-%04d", FOLIO_PREFIX, testEntity.getIdTest());
            testEntity.setFolio(folio);
            testCargRepository.save(testEntity);

            inbox.setStatus("done");
            inbox.setIdTest(testEntity.getIdTest());
            inbox.setFolio(folio);
            inbox.setNumeroEvaluacion(numeroEvaluacion);
            inboxEventRepository.saveAndFlush(inbox);
            log.info("Test CARG procesado exitosamente [idTest={}, folio={}, eval={}, operationId={}]",
                    testEntity.getIdTest(), folio, numeroEvaluacion, operationId);

        } catch (IllegalArgumentException | com.fasterxml.jackson.core.JsonProcessingException e) {
            log.warn("Error de validacion procesando operacion CARG {}: {}", operationId, e.getMessage());
            inbox.setStatus("failed");
            inboxEventRepository.saveAndFlush(inbox);
        } catch (Exception e) {
            log.error("Fallo al procesar operacion CARG {}: {}", operationId, e.getMessage(), e);
            inbox.setStatus("failed");
            inboxEventRepository.saveAndFlush(inbox);
            throw new RuntimeException("Error interno procesando operacion CARG " + operationId, e);
        }
    }

    private Map<String, Number> convertirRespuestasAMap(List<RespuestaItemDTO> respuestas) {
        Map<String, Number> map = new HashMap<>();
        if (respuestas != null) {
            for (RespuestaItemDTO item : respuestas) {
                if (item.seccion() != null && item.valor() != null) {
                    map.put(item.seccion(), item.valor());
                }
            }
        }
        return map;
    }

    private Map<String, String> convertirNotasAMap(List<RespuestaItemDTO> respuestas) {
        Map<String, String> map = new HashMap<>();
        if (respuestas != null) {
            for (RespuestaItemDTO item : respuestas) {
                if (item.seccion() != null && item.nota() != null) {
                    map.put(item.seccion(), item.nota());
                }
            }
        }
        return map;
    }

    private CargPreviewResponseDTO mapToPreview(CalculoClinicoCarg calculo, Integer edad, String observaciones) {
        CargPreviewResponseDTO.ResultadoDetalle resultado = mapToResultadoDetalle(calculo, edad, observaciones);
        return new CargPreviewResponseDTO(resultado, calculo.getInterpretacion(), calculo.getDescripcion());
    }

    private CargPreviewResponseDTO.ResultadoDetalle mapToResultadoDetalle(CalculoClinicoCarg calculo, Integer edad, String observaciones) {
        return CargPreviewResponseDTO.ResultadoDetalle.builder()
                .puntuacionTotal(calculo.getPuntuacionTotal())
                .dominiosComprometidos(calculo.getDominiosComprometidos())
                .nivelRiesgo(calculo.getNivelRiesgo())
                .numCaidas(calculo.getNumCaidas())
                .tiempoMarcha(calculo.getTiempoMarcha())
                .puntajeMiniCog(calculo.getPuntajeMiniCog())
                .puntajeGds5(calculo.getPuntajeGds5())
                .puntajeApoyoSocial(calculo.getPuntajeApoyoSocial())
                .puntajeAnsiedad(calculo.getPuntajeAnsiedad())
                .numComorbilidades(calculo.getNumComorbilidades())
                .alertas(calculo.getAlertas())
                .dominiosDetalle(calculo.getDominiosDetalle())
                .edad(edad)
                .observaciones(observaciones)
                .build();
    }

    private String requireEvaluador(String idGeriatra) {
        if (idGeriatra == null || idGeriatra.isBlank()) {
            throw new IllegalArgumentException("Identificador de evaluador ausente en evento inbox");
        }
        return idGeriatra;
    }
}
