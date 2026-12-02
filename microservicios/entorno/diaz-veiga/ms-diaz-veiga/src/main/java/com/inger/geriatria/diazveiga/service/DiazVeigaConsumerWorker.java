package com.inger.geriatria.diazveiga.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class DiazVeigaConsumerWorker {

    private final DiazVeigaService diazVeigaService;

    @RabbitListener(queues = "${app.rabbitmq.queue:diaz_veiga.create.v1}")
    public void recibirEventoCreacion(Map<String, Object> mensaje) {
        log.info("Mensaje recibido de RabbitMQ en worker Díaz-Veiga: {}", mensaje);
        if (mensaje == null || !mensaje.containsKey("idOperacion")) {
            log.warn("Mensaje descartado por falta de idOperacion: {}", mensaje);
            return;
        }

        String idOperacion = String.valueOf(mensaje.get("idOperacion"));
        try {
            diazVeigaService.procesarMensajeAsync(idOperacion);
        } catch (Exception e) {
            log.error("Error no controlado en consumidor Díaz-Veiga para operación {}: {}", idOperacion, e.getMessage(), e);
                    throw (e instanceof RuntimeException re) ? re : new RuntimeException("Error procesando operacion " + idOperacion, e);
        }
    }
}

