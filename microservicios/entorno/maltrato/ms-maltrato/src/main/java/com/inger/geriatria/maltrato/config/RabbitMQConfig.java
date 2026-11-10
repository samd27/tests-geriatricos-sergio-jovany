package com.inger.geriatria.maltrato.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    @Value("${app.rabbitmq.exchange:tests.topic}")
    private String exchangeName;

    @Value("${app.rabbitmq.queue:maltrato.create.v1}")
    private String queueName;

    @Value("${app.rabbitmq.routing-key:maltrato.create.v1}")
    private String routingKey;

    @Bean
    public TopicExchange testsTopicExchange() {
        return ExchangeBuilder.topicExchange(exchangeName).durable(true).build();
    }

    @Bean
    public Queue maltratoCreateQueue() {
        return QueueBuilder.durable(queueName).build();
    }

    @Bean
    public Binding maltratoCreateBinding(Queue maltratoCreateQueue, TopicExchange testsTopicExchange) {
        return BindingBuilder.bind(maltratoCreateQueue).to(testsTopicExchange).with(routingKey);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }

    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory, MessageConverter jsonMessageConverter) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(jsonMessageConverter);
        return template;
    }
}

