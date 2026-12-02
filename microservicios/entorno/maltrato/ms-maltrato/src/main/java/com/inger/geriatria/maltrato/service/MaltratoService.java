package com.inger.geriatria.maltrato.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.maltrato.domain.MaltratoBitmaskUtil;
import com.inger.geriatria.maltrato.domain.MaltratoCalculator;
import com.inger.geriatria.maltrato.domain.MaltratoValidator;
import com.inger.geriatria.maltrato.dto.request.AfectacionDetalleDTO;
import com.inger.geriatria.maltrato.dto.request.TestRequestDTO;
import com.inger.geriatria.maltrato.dto.response.*;
import com.inger.geriatria.maltrato.entity.InboxEventEntity;
import com.inger.geriatria.maltrato.entity.PacienteEntity;
import com.inger.geriatria.maltrato.entity.TestMaltratoEntity;
import com.inger.geriatria.maltrato.repository.InboxEventRepository;
import com.inger.geriatria.maltrato.repository.PacienteRepository;
import com.inger.geriatria.maltrato.repository.TestMaltratoRepository;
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
public class MaltratoService {

    public static final int MAX_PAGE_SIZE = 100;

    private final TestMaltratoRepository testMaltratoRepository;
    private final PacienteRepository pacienteRepository;
    private final InboxEventRepository inboxEventRepository;
    private final MaltratoProducer producer;
    private final ObjectMapper objectMapper;

    public PreviewResponseDTO previsualizar(TestRequestDTO request) {
        MaltratoValidator.validarRespuestas(request.respuestas());
        MaltratoCalculator.CalculoResultado calc = MaltratoCalculator.calcular(request.respuestas());

        ResultadoDetalleDTO detalle = new ResultadoDetalleDTO(
                calc.totalPositivos(),
                calc.maltratoDetectado(),
                calc.maltratoFisico(),
                calc.maltratoPsicologico(),
                calc.maltratoNegligencia(),
                calc.maltratoEconomico(),
                calc.maltratoSexual(),
                calc.categoria(),
                calc.dominiosAfectados(),
                calc.recomendaciones()
        );

        return new PreviewResponseDTO(
                request.idPaciente(),
                detalle,
                calc.interpretacion(),
                calc.descripcion()
        );
    }

    @Transactional
    public OperationResponseDTO encolar(TestRequestDTO request, String idGeriatra, String idOperacion) {
        MaltratoValidator.validarRespuestas(request.respuestas());
        PreviewResponseDTO preview = previsualizar(request);

        String opId = (idOperacion != null && !idOperacion.isBlank())
                ? idOperacion
                : UUID.randomUUID().toString();

        Optional<InboxEventEntity> existente = inboxEventRepository.findByIdOperacion(opId);
        if (existente.isPresent()) {
            log.info("Replay idempotente para operacion {}", opId);
            return new OperationResponseDTO(opId, existente.get().getEstado(), "Operación ya registrada", preview);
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
            mensaje.put("fecha", request.fecha().toString());

            if (TransactionSynchronizationManager.isSynchronizationActive()) {
                TransactionSynchronizationManager.registerSynchronization(
                        new TransactionSynchronization() {
                            @Override
                            public void afterCommit() {
                                producer.enviarEventoCreacion(mensaje);
                            }
                        }
                );
            } else {
                producer.enviarEventoCreacion(mensaje);
            }

            return new OperationResponseDTO(opId, "received", "Evaluación encolada para procesamiento", preview);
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
        Optional<TestMaltratoEntity> opt;
        boolean esAdmin = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN"));
        boolean esGeriatraOProf = roles != null && roles.stream().anyMatch(r ->
                r.equalsIgnoreCase("GERIATRA") || r.equalsIgnoreCase("ROLE_GERIATRA") ||
                r.equalsIgnoreCase("MEDICO") || r.equalsIgnoreCase("ROLE_MEDICO"));

        if (idPaciente != null && !idPaciente.isBlank()) {
            opt = testMaltratoRepository.findByIdTestAndUidPaciente(idTest, idPaciente);
        } else if (esAdmin) {
            opt = testMaltratoRepository.findById(idTest);
        } else if (idGeriatra != null && !idGeriatra.isBlank()) {
            opt = testMaltratoRepository.findByIdTestAndIdGeriatra(idTest, idGeriatra);
            if (opt.isEmpty() && esGeriatraOProf) {
                opt = testMaltratoRepository.findById(idTest);
            }
        } else {
            opt = Optional.empty();
        }

        return opt.map(t -> {
            Map<String, Integer> respuestas = MaltratoBitmaskUtil.decodificar(
                    t.getRespuestasBinarias() != null ? t.getRespuestasBinarias() : 0L
            );

            Map<String, AfectacionDetalleDTO> detallesAfectaciones = parsearDetallesJson(t.getDetallesAfectaciones());
            Map<String, String> notas = parsearNotasJson(t.getNotasRespuestas());

            MaltratoCalculator.CalculoResultado calc = MaltratoCalculator.calcular(respuestas);
            ResultadoDetalleDTO resDetalle = new ResultadoDetalleDTO(
                    t.getTotalPositivos(),
                    t.isMaltratoDetectado(),
                    t.isMaltratoFisico(),
                    t.isMaltratoPsicologico(),
                    t.isMaltratoNegligencia(),
                    t.isMaltratoEconomico(),
                    t.isMaltratoSexual(),
                    t.getCategoria(),
                    calc.dominiosAfectados(),
                    calc.recomendaciones()
            );

            String folio = t.getFolio() != null ? t.getFolio() : String.format("MALT-%04d", t.getIdTest());
            int numEval = t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1;

            return new TestDetalleResponseDTO(
                    t.getIdTest(),
                    folio,
                    numEval,
                    t.getTipoTest(),
                    t.getUidPaciente(),
                    t.getIdGeriatra(),
                    t.getFechaCreacion(),
                    t.getTotalPositivos(),
                    t.getTotalPositivos(),
                    t.getCategoria(),
                    resDetalle,
                    t.getInterpretacion(),
                    t.getDescripcion(),
                    t.getObservaciones(),
                    respuestas,
                    detallesAfectaciones,
                    notas,
                    t.getCreatedAt()
            );
        });
    }

    @Transactional(readOnly = true)
    public List<HistorialItemDTO> obtenerHistorial(String idPaciente, int page, int size) {
        int pageIndex = Math.max(0, page - 1);
        int pageSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        PageRequest pageRequest = PageRequest.of(pageIndex, pageSize);

        Page<TestMaltratoEntity> pagina = testMaltratoRepository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente, pageRequest);

        return pagina.getContent().stream()
                .map(t -> {
                    List<String> doms = new ArrayList<>();
                    if (t.isMaltratoFisico()) doms.add("Maltrato Físico");
                    if (t.isMaltratoPsicologico()) doms.add("Maltrato Psicológico");
                    if (t.isMaltratoNegligencia()) doms.add("Negligencia");
                    if (t.isMaltratoEconomico()) doms.add("Maltrato Económico / Financiero");
                    if (t.isMaltratoSexual()) doms.add("Maltrato Sexual");

                    String folio = t.getFolio() != null ? t.getFolio() : String.format("MALT-%04d", t.getIdTest());
                    int numEval = t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1;

                    return new HistorialItemDTO(
                            t.getIdTest(),
                            folio,
                            numEval,
                            t.getUidPaciente(),
                            t.getIdGeriatra(),
                            t.getFechaCreacion(),
                            t.getTotalPositivos(),
                            t.isMaltratoDetectado(),
                            t.getCategoria(),
                            t.getInterpretacion(),
                            doms
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public PacienteInfoResponseDTO obtenerInfoPaciente(String idPaciente) {
        Optional<PacienteEntity> pacienteOpt = pacienteRepository.findByUidPaciente(idPaciente);
        Long idPacienteLocal = pacienteOpt.map(PacienteEntity::getIdPacienteLocal).orElse(null);

        long totalTests = testMaltratoRepository.countByUidPaciente(idPaciente);

        HistorialItemDTO ultimoTest = testMaltratoRepository
                .findFirstByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente)
                .map(t -> {
                    List<String> doms = new ArrayList<>();
                    if (t.isMaltratoFisico()) doms.add("Maltrato Físico");
                    if (t.isMaltratoPsicologico()) doms.add("Maltrato Psicológico");
                    if (t.isMaltratoNegligencia()) doms.add("Negligencia");
                    if (t.isMaltratoEconomico()) doms.add("Maltrato Económico / Financiero");
                    if (t.isMaltratoSexual()) doms.add("Maltrato Sexual");

                    String folio = t.getFolio() != null ? t.getFolio() : String.format("MALT-%04d", t.getIdTest());
                    int numEval = t.getNumeroEvaluacion() != null ? t.getNumeroEvaluacion() : 1;

                    return new HistorialItemDTO(
                            t.getIdTest(),
                            folio,
                            numEval,
                            t.getUidPaciente(),
                            t.getIdGeriatra(),
                            t.getFechaCreacion(),
                            t.getTotalPositivos(),
                            t.isMaltratoDetectado(),
                            t.getCategoria(),
                            t.getInterpretacion(),
                            doms
                    );
                })
                .orElse(null);

        List<HistorialItemDTO> reciente = obtenerHistorial(idPaciente, 1, 5);

        return new PacienteInfoResponseDTO(
                idPaciente,
                idPacienteLocal,
                (int) totalTests,
                ultimoTest,
                reciente
        );
    }

    @Transactional
    public TestMaltratoEntity guardarDesdeWorker(TestRequestDTO payload, String idGeriatra) {
        MaltratoValidator.validarRespuestas(payload.respuestas());

        PacienteEntity paciente = pacienteRepository.findByUidPaciente(payload.idPaciente())
                .orElseGet(() -> {
                    PacienteEntity nuevo = PacienteEntity.builder()
                            .uidPaciente(payload.idPaciente())
                            .build();
                    return pacienteRepository.save(nuevo);
                });

        MaltratoCalculator.CalculoResultado calc = MaltratoCalculator.calcular(payload.respuestas());
        long bitmask = MaltratoBitmaskUtil.codificar(payload.respuestas());

        String detallesJson = null;
        if (payload.detallesAfectaciones() != null && !payload.detallesAfectaciones().isEmpty()) {
            try {
                detallesJson = objectMapper.writeValueAsString(payload.detallesAfectaciones());
            } catch (Exception ignored) {}
        }

        String notasJson = null;
        if (payload.notas() != null && !payload.notas().isEmpty()) {
            try {
                notasJson = objectMapper.writeValueAsString(payload.notas());
            } catch (Exception ignored) {}
        }

        int numeroEvaluacion = testMaltratoRepository.findMaxNumeroEvaluacionByUidPaciente(payload.idPaciente())
                .orElse(0) + 1;

        TestMaltratoEntity entity = TestMaltratoEntity.builder()
                .tipoTest("MALTRATO_GERIATRICO")
                .paciente(paciente)
                .uidPaciente(payload.idPaciente())
                .idGeriatra(requireEvaluador(idGeriatra))
                .fechaCreacion(payload.fecha() != null ? payload.fecha() : LocalDate.now())
                .numeroEvaluacion(numeroEvaluacion)
                .totalPositivos(calc.totalPositivos())
                .maltratoDetectado(calc.maltratoDetectado())
                .maltratoFisico(calc.maltratoFisico())
                .maltratoPsicologico(calc.maltratoPsicologico())
                .maltratoNegligencia(calc.maltratoNegligencia())
                .maltratoEconomico(calc.maltratoEconomico())
                .maltratoSexual(calc.maltratoSexual())
                .categoria(calc.categoria())
                .interpretacion(calc.interpretacion())
                .descripcion(calc.descripcion())
                .observaciones(payload.observaciones())
                .respuestasBinarias(bitmask)
                .detallesAfectaciones(detallesJson)
                .notasRespuestas(notasJson)
                .build();

        TestMaltratoEntity guardado = testMaltratoRepository.saveAndFlush(entity);
        String folio = String.format("MALT-%04d", guardado.getIdTest());
        guardado.setFolio(folio);
        return testMaltratoRepository.save(guardado);
    }

    private Map<String, AfectacionDetalleDTO> parsearDetallesJson(String json) {
        if (json == null || json.isBlank()) return Collections.emptyMap();
        try {
            return objectMapper.readValue(json, new TypeReference<Map<String, AfectacionDetalleDTO>>() {});
        } catch (Exception e) {
            return Collections.emptyMap();
        }
    }

    private Map<String, String> parsearNotasJson(String json) {
        if (json == null || json.isBlank()) return Collections.emptyMap();
        try {
            return objectMapper.readValue(json, new TypeReference<Map<String, String>>() {});
        } catch (Exception e) {
            return Collections.emptyMap();
        }
    }

    private String requireEvaluador(String idGeriatra) {
        if (idGeriatra == null || idGeriatra.isBlank()) {
            throw new IllegalArgumentException("Identificador de evaluador ausente en evento inbox");
        }
        return idGeriatra;
    }
}
