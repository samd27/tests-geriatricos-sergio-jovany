package com.inger.geriatria.gds15;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.env.Environment;

import java.net.InetAddress;
import java.net.UnknownHostException;

@Slf4j
@SpringBootApplication
public class Gds15Application {

    public static void main(String[] args) {
        SpringApplication.run(Gds15Application.class, args);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onApplicationReady(ApplicationReadyEvent event) {
        Environment env = event.getApplicationContext().getEnvironment();
        String protocol = "http";
        String serverPort = env.getProperty("server.port", "8007");
        String contextPath = env.getProperty("server.servlet.context-path", "");
        String hostAddress = "localhost";
        try {
            hostAddress = InetAddress.getLocalHost().getHostAddress();
        } catch (UnknownHostException e) {
            log.warn("No se pudo determinar la direccion de host: {}", e.getMessage());
        }

        log.info("""
                
                --------------------------------------------------------------------------------
                \tAplicacion '{}' iniciada exitosamente!
                \tAcceso Local:      {}://localhost:{}{}
                \tAcceso Red:        {}://{}:{}{}
                \tActuator Health:   {}://localhost:{}{}/actuator/health
                \tPerfil(es):        {}
                --------------------------------------------------------------------------------
                """,
                env.getProperty("spring.application.name", "ms-gds15"),
                protocol, serverPort, contextPath,
                protocol, hostAddress, serverPort, contextPath,
                protocol, serverPort, contextPath,
                env.getActiveProfiles().length == 0 ? "default" : String.join(", ", env.getActiveProfiles())
        );
    }
}

