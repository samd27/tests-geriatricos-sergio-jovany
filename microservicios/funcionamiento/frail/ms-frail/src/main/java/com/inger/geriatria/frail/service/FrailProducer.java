package com.inger.geriatria.frail.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class FrailProducer {

    private final RabbitTemplate rabbitTemplate;

    @Value("${app.rabbitmq.exchange:tests.topic}")
    private String exchangeName;

    @Value("${app.rabbitmq.routing-key:frail.create.v1}")
    private String createRoutingKey;

    public void enviarEventoCreacion(Map<String, Object> mensaje) {
        log.info("Publicando evento a RabbitMQ [exchange={}, routingKey={}]: {}", exchangeName, createRoutingKey, mensaje);
        try {
            rabbitTemplate.convertAndSend(exchangeName, createRoutingKey, mensaje);
        } catch (Exception e) {
            log.error("Fallo al publicar mensaje a RabbitMQ: {}", e.getMessage(), e);
            throw new RuntimeException("Error al encolar mensaje en RabbitMQ: " + e.getMessage(), e);
        }
    }
}

