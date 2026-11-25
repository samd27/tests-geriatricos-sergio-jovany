package com.inger.geriatria.diazveiga.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record PacienteInfoResponseDTO(
        @JsonProperty("idPaciente")
        String idPaciente,

        @JsonProperty("idPacienteLocal")
        Long idPacienteLocal,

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

