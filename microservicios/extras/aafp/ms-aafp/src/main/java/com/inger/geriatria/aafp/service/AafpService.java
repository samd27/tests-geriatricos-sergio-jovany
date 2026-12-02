package com.inger.geriatria.aafp.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.aafp.domain.AafpCalculator;
import com.inger.geriatria.aafp.domain.AafpValidator;
import com.inger.geriatria.aafp.domain.CalculoClinicoAafp;
import com.inger.geriatria.aafp.dto.request.AafpRequestDTO;
import com.inger.geriatria.aafp.dto.response.*;
import com.inger.geriatria.aafp.entity.InboxEventEntity;
import com.inger.geriatria.aafp.entity.PacienteEntity;
import com.inger.geriatria.aafp.entity.TestAafpEntity;
import com.inger.geriatria.aafp.repository.InboxEventRepository;
import com.inger.geriatria.aafp.repository.PacienteRepository;
import com.inger.geriatria.aafp.repository.TestAafpRepository;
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
public class AafpService {

    public static final int MAX_PAGE_SIZE = 100;
    public static final String FOLIO_PREFIX = "AAFP";

    private final TestAafpRepository testAafpRepository;
    private final PacienteRepository pacienteRepository;
    private final InboxEventRepository inboxEventRepository;
    private final AafpCalculator calculator;
    private final AafpValidator validator;
    private final AafpProducer producer;
    private final ObjectMapper objectMapper;

    public AafpPreviewResponseDTO previsualizar(AafpRequestDTO request) {
        validator.validar(request);
        CalculoClinicoAafp calculo = calculator.calcular(request.respuestas());
        return mapToPreview(calculo, request.observaciones());
    }

    @Transactional
    public OperationResponseDTO encolar(AafpRequestDTO request, String idGeriatra, String idOperacion) {
        validator.validar(request);
        CalculoClinicoAafp calculo = calculator.calcular(request.respuestas());
        AafpPreviewResponseDTO preview = mapToPreview(calculo, request.observaciones());

        String opId = (idOperacion != null && !idOperacion.isBlank())
                ? idOperacion
                : UUID.randomUUID().toString();

        Optional<InboxEventEntity> existente = inboxEventRepository.findByIdOperacion(opId);
        if (existente.isPresent()) {
            log.info("Replay idempotente detectado para operación AAFP {}", opId);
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
            log.error("Error al registrar evento inbox para operación AAFP {}: {}", opId, e.getMessage(), e);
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
            throw new AccessDeniedException("No tiene autorización para consultar el estado de la operación AAFP: " + inbox.getIdOperacion());
        }
    }

    @Transactional(readOnly = true)
    public Optional<TestDetalleResponseDTO> obtenerDetalle(Long idTest, String idPaciente, String idGeriatra, List<String> roles) {
        Optional<TestAafpEntity> opt;
        boolean esAdmin = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN"));
        boolean esGeriatraOProf = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO"));

        if (idPaciente != null && !idPaciente.isBlank()) {
            opt = testAafpRepository.findByIdTestAndUidPaciente(idTest, idPaciente);
        } else if (esAdmin) {
            opt = testAafpRepository.findById(idTest);
        } else if (idGeriatra != null && !idGeriatra.isBlank()) {
            opt = testAafpRepository.findByIdTestAndIdGeriatra(idTest, idGeriatra);
            if (opt.isEmpty() && esGeriatraOProf) {
                opt = testAafpRepository.findById(idTest);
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
                    log.warn("No se pudo deserializar respuestasJson del test AAFP #{}: {}", t.getIdTest(), e.getMessage());
                }
            }

            CalculoClinicoAafp calculo = calculator.calcular(respuestasMap);

            String folio = t.getFolio() != null ? t.getFolio() : String.format("%s-%04d", FOLIO_PREFIX, t.getIdTest());
            int numEval = t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1;

            return new TestDetalleResponseDTO(
                    t.getIdTest(),
                    folio,
                    numEval,
                    t.getUidPaciente(),
                    t.getIdGeriatra(),
                    t.getFechaCreacion(),
                    t.getTotalNecesidadesSociales(),
                    t.getPuntuacionHits(),
                    t.isDeseaAsistencia(),
                    t.getNivelRiesgo(),
                    t.getInterpretacion(),
                    t.getDescripcion(),
                    t.getObservaciones(),
                    respuestasMap,
                    calculo.necesidadesPorDimension()
            );
        });
    }

    @Transactional(readOnly = true)
    public List<HistorialItemDTO> obtenerHistorial(String idPaciente, int page, int size) {
        int pageIndex = Math.max(0, page - 1);
        int pageSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        PageRequest pageRequest = PageRequest.of(pageIndex, pageSize);

        Page<TestAafpEntity> pagina = testAafpRepository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente, pageRequest);

        return pagina.getContent().stream()
                .map(t -> new HistorialItemDTO(
                        t.getIdTest(),
                        t.getFolio() != null ? t.getFolio() : String.format("%s-%04d", FOLIO_PREFIX, t.getIdTest()),
                        t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1,
                        t.getUidPaciente(),
                        t.getIdGeriatra(),
                        t.getFechaCreacion(),
                        t.getTotalNecesidadesSociales(),
                        t.getPuntuacionHits(),
                        t.isDeseaAsistencia(),
                        t.getNivelRiesgo(),
                        t.getInterpretacion(),
                        t.getDescripcion()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public PacienteInfoDTO obtenerInfoPaciente(String idPaciente) {
        long total = testAafpRepository.countByUidPaciente(idPaciente);
        return new PacienteInfoDTO(total > 0, total);
    }

    @Transactional
    public void procesarMensajeAsync(String idOperacion) {
        Optional<InboxEventEntity> inboxOpt = inboxEventRepository.findByIdOperacion(idOperacion);
        if (inboxOpt.isEmpty()) {
            log.warn("Operación no encontrada en inbox AAFP: {}", idOperacion);
            return;
        }

        InboxEventEntity inbox = inboxOpt.get();
        if ("done".equalsIgnoreCase(inbox.getEstado())) {
            log.info("Operación AAFP {} ya procesada anteriormente", idOperacion);
            return;
        }

        inbox.setEstado("processing");
        inboxEventRepository.saveAndFlush(inbox);

        try {
            AafpRequestDTO request = objectMapper.readValue(inbox.getPayload(), AafpRequestDTO.class);
            validator.validar(request);

            PacienteEntity paciente = pacienteRepository.findByUidPaciente(request.idPaciente())
                    .orElseGet(() -> pacienteRepository.save(new PacienteEntity(request.idPaciente())));

            CalculoClinicoAafp calculo = calculator.calcular(request.respuestas());

            int numeroEvaluacion = testAafpRepository.findMaxNumeroEvaluacionByUidPaciente(request.idPaciente())
                    .orElse(0) + 1;

            TestAafpEntity testEntity = TestAafpEntity.builder()
                    .tipoTest("AAFP")
                    .idPacienteLocal(paciente.getIdPacienteLocal())
                    .uidPaciente(request.idPaciente())
                    .idGeriatra(requireEvaluador(inbox.getIdUsuario()))
                    .fechaCreacion(LocalDate.now())
                    .numeroEvaluacion(numeroEvaluacion)
                    .totalNecesidadesSociales(calculo.totalNecesidadesSociales())
                    .puntuacionHits(calculo.puntuacionHits())
                    .deseaAsistencia(calculo.deseaAsistencia())
                    .nivelRiesgo(calculo.nivelRiesgo())
                    .edadPaciente(request.edad())
                    .interpretacion(calculo.clasificacionClinica())
                    .descripcion(calculo.descripcionClinica())
                    .observaciones(request.observaciones())
                    .respuestasBinarias(calculo.respuestasBinarias())
                    .respuestasJson(calculo.respuestasJson())
                    .build();

            testEntity = testAafpRepository.saveAndFlush(testEntity);
            String folio = String.format("%s-%04d", FOLIO_PREFIX, testEntity.getIdTest());
            testEntity.setFolio(folio);
            testAafpRepository.save(testEntity);

            inbox.setEstado("done");
            inbox.setIdTest(testEntity.getIdTest());
            inbox.setFolio(folio);
            inbox.setNumeroEvaluacion(numeroEvaluacion);
            inboxEventRepository.saveAndFlush(inbox);
            log.info("Test AAFP procesado exitosamente [idTest={}, folio={}, eval={}, idOperacion={}]",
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

    private AafpPreviewResponseDTO mapToPreview(CalculoClinicoAafp calculo, String observaciones) {
        AafpResponseDTO res = new AafpResponseDTO(
                calculo.totalNecesidadesSociales(),
                calculo.puntuacionHits(),
                calculo.deseaAsistencia(),
                calculo.necesidadesPorDimension(),
                calculo.nivelRiesgo(),
                calculo.clasificacionClinica(),
                calculo.descripcionClinica(),
                observaciones
        );
        return new AafpPreviewResponseDTO(res, calculo.clasificacionClinica(), calculo.descripcionClinica());
    }

    private String requireEvaluador(String idGeriatra) {
        if (idGeriatra == null || idGeriatra.isBlank()) {
            throw new IllegalArgumentException("Identificador de evaluador ausente en evento inbox");
        }
        return idGeriatra;
    }
}
