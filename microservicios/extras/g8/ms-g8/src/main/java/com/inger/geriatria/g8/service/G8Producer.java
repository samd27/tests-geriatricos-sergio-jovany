package com.inger.geriatria.g8.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class G8Producer {

    private final RabbitTemplate rabbitTemplate;

    @Value("${app.rabbitmq.exchange:tests.topic}")
    private String exchangeName;

    @Value("${app.rabbitmq.routing-key:g8.create.v1}")
    private String routingKey;

    public void enviarEventoCreacion(Map<String, Object> mensaje) {
        log.info("Publicando evento a RabbitMQ [exchange={}, routingKey={}, idOperacion={}]",
                exchangeName, routingKey, mensaje.get("idOperacion"));
        rabbitTemplate.convertAndSend(exchangeName, routingKey, mensaje);
    }
}
