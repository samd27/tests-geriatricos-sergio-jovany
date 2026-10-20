package com.inger.geriatria.barreras.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class BarrerasProducer {

    private final RabbitTemplate rabbitTemplate;

    @Value("${app.rabbitmq.exchange:tests.topic}")
    private String exchange;

    @Value("${app.rabbitmq.routing-key:barreras_entorno.create.v1}")
    private String routingKey;

    public void publicarOperacionCreacion(String idOperacion, Map<String, Object> mensaje) {
        log.info("Publicando operacion {} en exchange {} con routing key {}", idOperacion, exchange, routingKey);
        rabbitTemplate.convertAndSend(exchange, routingKey, mensaje);
    }
}
