package com.inger.geriatria.mna.client;

import com.inger.geriatria.mna.dto.response.PacienteMockDTO;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Optional;

@Slf4j
@Component
public class PacienteClient {

    private final RestClient restClient;

    public PacienteClient(
            RestClient.Builder builder,
            @Value("${servicios.pacientes.url:http://ms-pacientes-mock:8085/api/pacientes}") String urlServicio) {
        this.restClient = builder
                .baseUrl(urlServicio)
                .build();
    }

    public Optional<PacienteMockDTO> obtenerPaciente(String idPaciente) {
        try {
            PacienteMockDTO paciente = restClient.get()
                    .uri("/{id}", idPaciente)
                    .accept(MediaType.APPLICATION_JSON)
                    .retrieve()
                    .body(PacienteMockDTO.class);
            return Optional.ofNullable(paciente);
        } catch (Exception e) {
            log.warn("[PacienteClient] No fue posible obtener datos del paciente '{}': {}", idPaciente, e.getMessage());
            return Optional.empty();
        }
    }
}

