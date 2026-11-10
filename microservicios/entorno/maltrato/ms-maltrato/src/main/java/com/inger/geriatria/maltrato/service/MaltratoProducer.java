package com.inger.geriatria.maltrato.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class MaltratoProducer {

    private final RabbitTemplate rabbitTemplate;

    @Value("${app.rabbitmq.exchange:tests.topic}")
    private String exchange;

    @Value("${app.rabbitmq.routing-key:maltrato.create.v1}")
    private String routingKey;

    public void enviarEventoCreacion(Map<String, Object> mensaje) {
        log.info("Publicando evento a RabbitMQ en exchange '{}' con routingKey '{}'", exchange, routingKey);
        rabbitTemplate.convertAndSend(exchange, routingKey, mensaje);
    }
}

