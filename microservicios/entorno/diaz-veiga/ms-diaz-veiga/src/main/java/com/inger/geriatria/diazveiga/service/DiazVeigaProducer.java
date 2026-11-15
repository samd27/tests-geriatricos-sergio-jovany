package com.inger.geriatria.diazveiga.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class DiazVeigaProducer {

    private final RabbitTemplate rabbitTemplate;

    @Value("${app.rabbitmq.exchange:tests.topic}")
    private String exchangeName;

    @Value("${app.rabbitmq.routing-key:diaz_veiga.create.v1}")
    private String routingKey;

    public void enviarEventoCreacion(Map<String, Object> mensaje) {
        log.info("Publicando evento a RabbitMQ [exchange={}, routingKey={}, idOperacion={}]",
                exchangeName, routingKey, mensaje.get("idOperacion"));
        rabbitTemplate.convertAndSend(exchangeName, routingKey, mensaje);
    }
}

