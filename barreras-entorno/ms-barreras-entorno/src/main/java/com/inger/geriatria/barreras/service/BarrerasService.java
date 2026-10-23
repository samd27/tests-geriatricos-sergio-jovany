package com.inger.geriatria.barreras.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.inger.geriatria.barreras.domain.BarrerasCalculator;
import com.inger.geriatria.barreras.domain.BarrerasValidator;
import com.inger.geriatria.barreras.dto.request.RespuestaItemDTO;
import com.inger.geriatria.barreras.dto.request.TestRequestDTO;
import com.inger.geriatria.barreras.dto.response.*;
import com.inger.geriatria.barreras.entity.InboxEventEntity;
import com.inger.geriatria.barreras.entity.TestBarrerasEntity;
import com.inger.geriatria.barreras.repository.InboxEventRepository;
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
    private final BarrerasProducer producer;
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());

    public PreviewResponseDTO preview(TestRequestDTO request) {
        validator.validar(request);
        return calculator.calcular(request.respuestas(), request.otrasBarreras());
    }

    @Transactional
    public OperationResponseDTO enqueue(TestRequestDTO request, String idGeriatra, String operacionHeader) {
        validator.validar(request);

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

            return new OperationResponseDTO("accepted", idOperacion);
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
                            inbox.getIdTest()
                    );
                })
                .orElse(new TrackResponseDTO("received", null, idOperacion, null));
    }

    private void validarAccesoOperacion(InboxEventEntity inbox, String callerSubject, String callerPaciente) {
        boolean tieneUsuario = inbox.getIdUsuario() != null && !inbox.getIdUsuario().isBlank();
        boolean tienePaciente = inbox.getIdPaciente() != null && !inbox.getIdPaciente().isBlank();

        // Si el evento no tiene propietarios registrados (eventos previos migrados), permitir lectura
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
        Optional<TestBarrerasEntity> opt;
        if (idPaciente != null && !idPaciente.isBlank()) {
            opt = testBarrerasRepository.findByIdTestAndIdPaciente(idTest, idPaciente);
        } else if (idGeriatra != null && !idGeriatra.isBlank()) {
            opt = testBarrerasRepository.findByIdTestAndIdGeriatra(idTest, idGeriatra);
        } else {
            opt = Optional.empty();
        }

        return opt.map(t -> {
            ResultadoDetalleDTO resultado = new ResultadoDetalleDTO(
                    t.isBarrerasMovilidadDomicilio(),
                    t.isBarrerasMovilidadExterior(),
                    t.isBarrerasMovilidadTransporte(),
                    t.getBarrerasActividadFisica(),
                    t.getBarrerasDispositivosAuxiliares(),
                    t.getBarrerasParticipacionSocial(),
                    t.getOtrasBarreras()
            );

            List<RespuestaItemDTO> respuestas = t.getRespuestas().stream()
                    .map(r -> new RespuestaItemDTO(r.getSeccion(), r.getValor(), r.getNota()))
                    .toList();

            return new TestDetalleResponseDTO(
                    t.getIdTest(),
                    t.getIdPaciente(),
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
        Page<TestBarrerasEntity> tests = testBarrerasRepository.findByIdPacienteOrderByFechaCreacionDescIdTestDesc(idPaciente, pageRequest);

        return tests.getContent().stream()
                .map(t -> new HistorialItemDTO(
                        t.getIdTest(),
                        t.getFechaCreacion(),
                        t.getInterpretacion(),
                        t.isBarrerasMovilidadDomicilio(),
                        t.isBarrerasMovilidadExterior(),
                        t.isBarrerasMovilidadTransporte(),
                        t.getBarrerasActividadFisica(),
                        t.getBarrerasDispositivosAuxiliares()
                ))
                .toList();
    }
}
