package com.inger.geriatria.barreras.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record PacienteInfoResponseDTO(
        @JsonProperty("idPacienteLocal")
        Long idPacienteLocal,

        @JsonProperty("idPaciente")
        String idPaciente,

        @JsonProperty("tieneHistorial")
        boolean tieneHistorial,

        @JsonProperty("totalTests")
        long totalTests
) {
    @JsonProperty("uidPaciente")
    public String uidPaciente() {
        return idPaciente;
    }
}
