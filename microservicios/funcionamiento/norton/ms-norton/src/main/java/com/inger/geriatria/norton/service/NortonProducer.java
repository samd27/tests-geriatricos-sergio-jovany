package com.inger.geriatria.norton.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class NortonProducer {

    private final RabbitTemplate rabbitTemplate;

    @Value("${app.rabbitmq.exchange:tests.topic}")
    private String exchange;

    @Value("${app.rabbitmq.routing-key:norton.create.v1}")
    private String routingKey;

    public void enviarEventoCreacion(Map<String, Object> mensaje) {
        try {
            log.info("Publicando evento a RabbitMQ [exchange={}, routingKey={}]: {}", exchange, routingKey, mensaje);
            rabbitTemplate.convertAndSend(exchange, routingKey, mensaje);
        } catch (Exception e) {
            log.error("Error al publicar mensaje en RabbitMQ: {}", e.getMessage(), e);
            throw new RuntimeException("Error en comunicación con cola de mensajería: " + e.getMessage(), e);
        }
    }
}

