package com.inger.geriatria.diazveiga.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record OperationResponseDTO(
        @JsonProperty("estado")
        String estado,

        @JsonProperty("idOperacion")
        String idOperacion,

        @JsonProperty("analisis")
        PreviewResponseDTO analisis
) {
    @JsonProperty("status")
    public String status() {
        return estado;
    }

    @JsonProperty("operation_id")
    public String operation_id() {
        return idOperacion;
    }
}

