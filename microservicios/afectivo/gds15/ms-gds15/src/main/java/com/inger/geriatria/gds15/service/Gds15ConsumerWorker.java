package com.inger.geriatria.gds15.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.inger.geriatria.gds15.domain.Gds15BitmaskUtil;
import com.inger.geriatria.gds15.domain.Gds15Calculator;
import com.inger.geriatria.gds15.domain.Gds15Validator;
import com.inger.geriatria.gds15.dto.request.TestRequestDTO;
import com.inger.geriatria.gds15.dto.response.GuardadoResultDTO;
import com.inger.geriatria.gds15.dto.response.PreviewResponseDTO;
import com.inger.geriatria.gds15.dto.response.ResultadoDetalleDTO;
import com.inger.geriatria.gds15.entity.InboxEventEntity;
import com.inger.geriatria.gds15.entity.PacienteEntity;
import com.inger.geriatria.gds15.entity.TestGds15Entity;
import com.inger.geriatria.gds15.repository.InboxEventRepository;
import com.inger.geriatria.gds15.repository.PacienteRepository;
import com.inger.geriatria.gds15.repository.TestGds15Repository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class Gds15ConsumerWorker {

    private final InboxEventRepository inboxEventRepository;
    private final TestGds15Repository testGds15Repository;
    private final PacienteRepository pacienteRepository;
    private final Gds15Validator validator;
    private final Gds15Calculator calculator;
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());

    @RabbitListener(queues = "${app.rabbitmq.queue:gds15.create.v1}")
    public void procesarMensaje(Map<String, Object> mensaje) {
        String idOperacion = (String) mensaje.get("operation_id");
        String idGeriatra = (mensaje.get("idGeriatra") != null) ? String.valueOf(mensaje.get("idGeriatra")) : null;

        log.info("Worker procesando operacion GDS-15: {}", idOperacion);

        InboxEventEntity inbox = null;
        for (int i = 0; i < 5; i++) {
            inbox = inboxEventRepository.findById(idOperacion).orElse(null);
            if (inbox != null) break;
            try {
                Thread.sleep(300);
            } catch (InterruptedException ignored) {}
        }

        if (inbox == null) {
            log.warn("No se encontro evento inbox para la operacion {}", idOperacion);
            return;
        }

        if ("done".equals(inbox.getEstado())) {
            log.info("Operacion {} ya fue procesada previamente", idOperacion);
            return;
        }

        try {
            inbox.setEstado("processing");
            inboxEventRepository.saveAndFlush(inbox);

            TestRequestDTO request = objectMapper.readValue(inbox.getPayload(), TestRequestDTO.class);

            validator.validar(request);
            PreviewResponseDTO preview = calculator.calcular(request);

            String evaluador = (idGeriatra != null && !idGeriatra.isBlank()) ? idGeriatra : inbox.getIdUsuario();
            if (evaluador == null || evaluador.isBlank()) {
                throw new IllegalArgumentException("Identificador de evaluador ausente en evento inbox");
            }
            GuardadoResultDTO resultado = guardarTestEnTransaccion(request, evaluador, preview);

            inbox.setEstado("done");
            inbox.setIdTest(resultado.idTest());
            inbox.setFolio(resultado.folio());
            inbox.setNumeroEvaluacion(resultado.numeroEvaluacion());
            inbox.setError(null);
            inboxEventRepository.saveAndFlush(inbox);

            log.info("Operacion {} procesada exitosamente. idTest: {}, folio: {}, eval: {}",
                    idOperacion, resultado.idTest(), resultado.folio(), resultado.numeroEvaluacion());

        } catch (IllegalArgumentException | com.fasterxml.jackson.core.JsonProcessingException e) {
            log.warn("Error de validacion de negocio procesando operacion {}: {}", idOperacion, e.getMessage());
            inbox.setEstado("failed");
            inbox.setError("Error de validacion en los datos del test");
            inboxEventRepository.saveAndFlush(inbox);
        } catch (Exception e) {
            log.error("Error interno procesando operacion {}: {}", idOperacion, e.getMessage(), e);
            inbox.setEstado("failed");
            inbox.setError("No se pudo procesar la evaluacion debido a un error interno del servidor. Por favor intente nuevamente.");
            inboxEventRepository.saveAndFlush(inbox);
            throw new RuntimeException("Fallo en procesamiento de test GDS-15 (operacion " + idOperacion + ")", e);
        }
    }

    @Transactional
    public GuardadoResultDTO guardarTestEnTransaccion(TestRequestDTO request, String idGeriatra, PreviewResponseDTO preview) {
        // 1. Obtener o registrar paciente local
        PacienteEntity paciente = pacienteRepository.findByUidPaciente(request.idPaciente())
                .orElseGet(() -> pacienteRepository.saveAndFlush(
                        PacienteEntity.builder()
                                .uidPaciente(request.idPaciente())
                                .build()
                ));

        ResultadoDetalleDTO res = preview.resultado();

        // 2. Empaquetar respuestas en mascara de bits de 15 bits y notas en JSON
        long bitmask = Gds15BitmaskUtil.toBitmask(request.respuestas());
        String notasJson = Gds15BitmaskUtil.extraerNotasJson(request.respuestas(), objectMapper);

        // 3. Calcular numero de evaluacion para este paciente
        int numeroEvaluacion = testGds15Repository.findMaxNumeroEvaluacionByUidPaciente(request.idPaciente())
                .orElse(0) + 1;

        // 4. Crear entidad del test GDS-15
        TestGds15Entity test = TestGds15Entity.builder()
                .tipoTest("GDS_15")
                .idPacienteLocal(paciente.getIdPacienteLocal())
                .uidPaciente(request.idPaciente())
                .idGeriatra(idGeriatra)
                .fechaCreacion(request.fechaCreacion())
                .numeroEvaluacion(numeroEvaluacion)
                .puntuacionTotal(res.puntuacionTotal())
                .categoriaDepresion(res.categoriaDepresion())
                .interpretacion(preview.interpretacion())
                .descripcion(preview.descripcion())
                .observaciones(request.observaciones())
                .respuestasBinarias(bitmask)
                .notasRespuestas(notasJson)
                .build();

        TestGds15Entity guardado = testGds15Repository.saveAndFlush(test);
        String folio = String.format("GDS15-%04d", guardado.getIdTest());
        guardado.setFolio(folio);
        testGds15Repository.save(guardado);

        return new GuardadoResultDTO(guardado.getIdTest(), folio, numeroEvaluacion);
    }
}

