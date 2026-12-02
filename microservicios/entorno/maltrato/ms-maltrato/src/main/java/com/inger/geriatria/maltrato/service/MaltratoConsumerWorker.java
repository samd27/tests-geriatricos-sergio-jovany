package com.inger.geriatria.maltrato.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.maltrato.dto.request.TestRequestDTO;
import com.inger.geriatria.maltrato.entity.InboxEventEntity;
import com.inger.geriatria.maltrato.entity.TestMaltratoEntity;
import com.inger.geriatria.maltrato.repository.InboxEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class MaltratoConsumerWorker {

    private final InboxEventRepository inboxEventRepository;
    private final MaltratoService maltratoService;
    private final ObjectMapper objectMapper;

    @RabbitListener(queues = "${app.rabbitmq.queue:maltrato.create.v1}")
    @Transactional
    public void procesarMensaje(Map<String, Object> mensaje) {
        String idOperacion = (String) mensaje.get("idOperacion");
        String idGeriatra = (String) mensaje.get("idGeriatra");
        log.info("Worker Maltrato procesando operacion: {}", idOperacion);

        if (idOperacion == null || idOperacion.isBlank()) {
            log.error("Mensaje descartado: falta 'idOperacion'");
            return;
        }

        InboxEventEntity inbox = inboxEventRepository.findByIdOperacion(idOperacion).orElse(null);
        if (inbox == null) {
            try { Thread.sleep(200); } catch (InterruptedException ignored) {}
            inbox = inboxEventRepository.findByIdOperacion(idOperacion).orElse(null);
        }
        if (inbox == null) {
            log.error("InboxEventEntity no encontrado para operacion {}", idOperacion);
            return;
        }

        if ("done".equalsIgnoreCase(inbox.getEstado())) {
            log.info("Operacion {} ya procesada previamente (idempotente)", idOperacion);
            return;
        }

        try {
            inbox.setEstado("processing");
            inboxEventRepository.save(inbox);

            TestRequestDTO payload = objectMapper.readValue(inbox.getPayload(), TestRequestDTO.class);
            TestMaltratoEntity guardado = maltratoService.guardarDesdeWorker(payload, idGeriatra != null ? idGeriatra : inbox.getIdUsuario());

            inbox.setIdTest(guardado.getIdTest());
            inbox.setFolio(guardado.getFolio());
            inbox.setNumeroEvaluacion(guardado.getNumeroEvaluacion());
            inbox.setEstado("done");
            inbox.setError(null);
            inboxEventRepository.save(inbox);
            log.info("Operacion {} completada exitosamente, test registrado idTest={}, folio={}, eval={}",
                    idOperacion, guardado.getIdTest(), guardado.getFolio(), guardado.getNumeroEvaluacion());
        } catch (IllegalArgumentException | com.fasterxml.jackson.core.JsonProcessingException e) {
            log.warn("Error de validacion procesando operacion {}: {}", idOperacion, e.getMessage());
            inbox.setEstado("failed");
            inbox.setError("Error de validacion en los datos de la evaluacion");
            inboxEventRepository.save(inbox);
        } catch (Exception e) {
            log.error("Error interno al procesar operacion {}: {}", idOperacion, e.getMessage(), e);
            inbox.setEstado("failed");
            inbox.setError("Error interno al procesar la evaluacion. Por favor intente nuevamente.");
            inboxEventRepository.save(inbox);
            throw new RuntimeException("Error interno procesando operacion " + idOperacion, e);
        }
    }
}

