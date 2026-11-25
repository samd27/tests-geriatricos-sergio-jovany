package com.inger.geriatria.barreras.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record OperationResponseDTO(
        @JsonProperty("estado")
        String estado,

        @JsonProperty("idOperacion")
        String idOperacion,

        @JsonProperty("analisis")
        PreviewResponseDTO analisis
) {
    public OperationResponseDTO(String estado, String idOperacion) {
        this(estado, idOperacion, null);
    }

    @JsonProperty("status")
    public String status() {
        return estado;
    }

    @JsonProperty("operation_id")
    public String operation_id() {
        return idOperacion;
    }
}
