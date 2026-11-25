package com.inger.geriatria.cesd7.dto;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.cesd7.dto.response.OperationResponseDTO;
import com.inger.geriatria.cesd7.dto.response.TrackResponseDTO;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class DtoSerializationTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void operationResponseIncludesCanonicalFieldsAndAliases() throws Exception {
        OperationResponseDTO dto = new OperationResponseDTO("received", "op-cesd7-1", null);
        JsonNode json = objectMapper.readTree(objectMapper.writeValueAsString(dto));

        assertEquals("received", json.get("estado").asText());
        assertEquals("received", json.get("status").asText());
        assertEquals("op-cesd7-1", json.get("idOperacion").asText());
        assertEquals("op-cesd7-1", json.get("operation_id").asText());
    }

    @Test
    void trackResponseIncludesCanonicalFieldsAndAliases() throws Exception {
        TrackResponseDTO dto = new TrackResponseDTO("done", null, "op-cesd7-1", 10L, "CESD-0010", 1);
        JsonNode json = objectMapper.readTree(objectMapper.writeValueAsString(dto));

        assertEquals("done", json.get("estado").asText());
        assertEquals("done", json.get("status").asText());
        assertEquals("op-cesd7-1", json.get("idOperacion").asText());
        assertEquals("op-cesd7-1", json.get("operation_id").asText());
    }
}
