package com.inger.geriatria.norton.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class NortonConsumerWorker {

    private final NortonService nortonService;

    @RabbitListener(queues = "${app.rabbitmq.queue:norton.create.v1}")
    public void recibirMensajeCreacion(Map<String, Object> mensaje) {
        log.info("Mensaje recibido de RabbitMQ para procesamiento de Norton: {}", mensaje);

        if (mensaje == null || !mensaje.containsKey("idOperacion")) {
            log.error("Mensaje invalido recibido en cola de Norton: {}", mensaje);
            return;
        }

        String idOperacion = String.valueOf(mensaje.get("idOperacion"));
        try {
            nortonService.procesarMensajeAsync(idOperacion);
        } catch (Exception e) {
            log.error("Error en worker consumidor para operacion {}: {}", idOperacion, e.getMessage(), e);
                    throw (e instanceof RuntimeException re) ? re : new RuntimeException("Error procesando operacion " + idOperacion, e);
        }
    }
}

