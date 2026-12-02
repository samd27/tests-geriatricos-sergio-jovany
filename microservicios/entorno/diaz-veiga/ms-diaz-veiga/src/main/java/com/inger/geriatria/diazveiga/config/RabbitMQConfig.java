package com.inger.geriatria.diazveiga.config;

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

    @Value("${app.rabbitmq.queue:diaz_veiga.create.v1}")
    private String createQueueName;

    @Value("${app.rabbitmq.routing-key:diaz_veiga.create.v1}")
    private String createRoutingKey;

    @Value("${app.rabbitmq.dead-letter-exchange:tests.dlx}")
    private String deadLetterExchangeName;

    @Value("${app.rabbitmq.dead-letter-queue:diaz_veiga.create.v1.dlq}")
    private String deadLetterQueueName;

    @Value("${app.rabbitmq.dead-letter-routing-key:diaz_veiga.create.v1.dlq}")
    private String deadLetterRoutingKey;

    @Bean
    public TopicExchange testTopicExchange() {
        return ExchangeBuilder.topicExchange(exchangeName).durable(true).build();
    }

    @Bean
    public DirectExchange deadLetterExchange() {
        return ExchangeBuilder.directExchange(deadLetterExchangeName).durable(true).build();
    }

    @Bean
    public Queue createQueue() {
        return QueueBuilder.durable(createQueueName)
                .withArgument("x-dead-letter-exchange", deadLetterExchangeName)
                .withArgument("x-dead-letter-routing-key", deadLetterRoutingKey)
                .build();
    }

    @Bean
    public Queue deadLetterQueue() {
        return QueueBuilder.durable(deadLetterQueueName).build();
    }

    @Bean
    public Binding createBinding(Queue createQueue, TopicExchange testTopicExchange) {
        return BindingBuilder.bind(createQueue).to(testTopicExchange).with(createRoutingKey);
    }

    @Bean
    public Binding deadLetterBinding(Queue deadLetterQueue, DirectExchange deadLetterExchange) {
        return BindingBuilder.bind(deadLetterQueue).to(deadLetterExchange).with(deadLetterRoutingKey);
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
