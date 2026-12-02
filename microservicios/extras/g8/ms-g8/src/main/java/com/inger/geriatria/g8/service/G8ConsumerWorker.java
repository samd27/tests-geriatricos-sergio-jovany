package com.inger.geriatria.g8.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class G8ConsumerWorker {

    private final G8Service g8Service;

    @RabbitListener(queues = "${app.rabbitmq.queue:g8.create.v1}")
    public void recibirEventoCreacion(Map<String, Object> mensaje) {
        log.info("Mensaje recibido de RabbitMQ en worker G8: {}", mensaje);
        if (mensaje == null || !mensaje.containsKey("idOperacion")) {
            log.warn("Mensaje descartado por falta de idOperacion: {}", mensaje);
            return;
        }

        String idOperacion = String.valueOf(mensaje.get("idOperacion"));
        try {
            g8Service.procesarMensajeAsync(idOperacion);
        } catch (Exception e) {
            log.error("Error no controlado en consumidor G8 para operación {}: {}", idOperacion, e.getMessage(), e);
                    throw (e instanceof RuntimeException re) ? re : new RuntimeException("Error procesando operacion " + idOperacion, e);
        }
    }
}
