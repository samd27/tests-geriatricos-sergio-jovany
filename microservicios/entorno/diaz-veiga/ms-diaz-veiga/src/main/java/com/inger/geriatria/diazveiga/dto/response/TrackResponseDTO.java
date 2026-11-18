package com.inger.geriatria.diazveiga.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record TrackResponseDTO(
        @JsonProperty("estado")
        String estado,

        @JsonProperty("error")
        String error,

        @JsonProperty("idOperacion")
        String idOperacion,

        @JsonProperty("idTest")
        Long idTest,

        @JsonProperty("folio")
        String folio,

        @JsonProperty("numeroEvaluacion")
        Integer numeroEvaluacion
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

