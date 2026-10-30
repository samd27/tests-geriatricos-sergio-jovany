package com.inger.geriatria.mna.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.inger.geriatria.mna.domain.MnaBitmaskUtil;
import com.inger.geriatria.mna.domain.MnaCalculator;
import com.inger.geriatria.mna.domain.MnaValidator;
import com.inger.geriatria.mna.dto.request.RespuestaItemDTO;
import com.inger.geriatria.mna.dto.request.TestRequestDTO;
import com.inger.geriatria.mna.dto.response.*;
import com.inger.geriatria.mna.entity.InboxEventEntity;
import com.inger.geriatria.mna.entity.PacienteEntity;
import com.inger.geriatria.mna.entity.TestMnaEntity;
import com.inger.geriatria.mna.repository.InboxEventRepository;
import com.inger.geriatria.mna.repository.PacienteRepository;
import com.inger.geriatria.mna.repository.TestMnaRepository;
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
public class MnaService {

    public static final int MAX_PAGE_SIZE = 100;

    private final MnaValidator validator;
    private final MnaCalculator calculator;
    private final InboxEventRepository inboxEventRepository;
    private final TestMnaRepository testMnaRepository;
    private final PacienteRepository pacienteRepository;
    private final MnaProducer producer;
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());

    @Transactional
    public OperationResponseDTO enqueue(TestRequestDTO request, String idGeriatra, String operacionHeader) {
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
            mensaje.put("idGeriatra", idGeriatra != null ? idGeriatra : "G-DESCONOCIDO");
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
            log.error("Error al encolar test MNA-SF: {}", e.getMessage(), e);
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
                            inbox.getIdTest()
                    );
                })
                .orElse(new TrackResponseDTO("received", null, idOperacion, null));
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
        return obtenerDetalle(idTest, idPaciente, null);
    }

    public Optional<TestDetalleResponseDTO> obtenerDetalle(Long idTest, String idPaciente, String idGeriatra) {
        Optional<TestMnaEntity> opt;
        if (idPaciente != null && !idPaciente.isBlank()) {
            opt = testMnaRepository.findByIdTestAndUidPaciente(idTest, idPaciente);
        } else if (idGeriatra != null && !idGeriatra.isBlank()) {
            opt = testMnaRepository.findByIdTestAndIdGeriatra(idTest, idGeriatra);
        } else {
            opt = Optional.empty();
        }

        return opt.map(t -> {
            ResultadoDetalleDTO resultado = new ResultadoDetalleDTO(
                    t.getPuntajeA(),
                    t.getPuntajeB(),
                    t.getPuntajeC(),
                    t.getPuntajeD(),
                    t.getPuntajeE(),
                    t.getTipoF(),
                    t.getPuntajeF(),
                    t.getPesoKg(),
                    t.getTallaM(),
                    t.getImc(),
                    t.getCircunferenciaPantorrillaCm(),
                    t.getPuntuacionTotal(),
                    t.getCategoriaNutricional(),
                    t.getObservaciones()
            );

            Map<String, String> notasMap = MnaBitmaskUtil.parsearNotasJson(t.getNotasRespuestas(), objectMapper);
            List<RespuestaItemDTO> respuestas = MnaBitmaskUtil.fromBitmask(
                    t.getRespuestasBinarias() != null ? t.getRespuestasBinarias() : 0L,
                    notasMap
            );

            return new TestDetalleResponseDTO(
                    t.getIdTest(),
                    t.getTipoTest(),
                    t.getUidPaciente(),
                    t.getIdGeriatra(),
                    t.getFechaCreacion(),
                    t.getPuntuacionTotal(),
                    t.getCategoriaNutricional(),
                    t.getInterpretacion(),
                    t.getDescripcion(),
                    resultado,
                    respuestas
            );
        });
    }

    public List<HistorialItemDTO> obtenerHistorial(String idPaciente, int page, int size) {
        int pageIndex = Math.max(0, page - 1);
        int pageSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        PageRequest pageRequest = PageRequest.of(pageIndex, pageSize);

        Page<TestMnaEntity> pagina = testMnaRepository.findByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente, pageRequest);

        return pagina.getContent().stream()
                .map(t -> new HistorialItemDTO(
                        t.getIdTest(),
                        t.getUidPaciente(),
                        t.getIdGeriatra(),
                        t.getFechaCreacion(),
                        t.getPuntuacionTotal(),
                        t.getCategoriaNutricional(),
                        t.getInterpretacion()
                ))
                .toList();
    }

    public PacienteInfoResponseDTO obtenerInfoPaciente(String idPaciente) {
        Optional<PacienteEntity> pacienteOpt = pacienteRepository.findByUidPaciente(idPaciente);
        Long idPacienteLocal = pacienteOpt.map(PacienteEntity::getIdPacienteLocal).orElse(null);

        long totalTests = testMnaRepository.countByUidPaciente(idPaciente);
        boolean tieneHistorial = totalTests > 0;

        HistorialItemDTO ultimoTest = testMnaRepository
                .findFirstByUidPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente)
                .map(t -> new HistorialItemDTO(
                        t.getIdTest(),
                        t.getUidPaciente(),
                        t.getIdGeriatra(),
                        t.getFechaCreacion(),
                        t.getPuntuacionTotal(),
                        t.getCategoriaNutricional(),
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

