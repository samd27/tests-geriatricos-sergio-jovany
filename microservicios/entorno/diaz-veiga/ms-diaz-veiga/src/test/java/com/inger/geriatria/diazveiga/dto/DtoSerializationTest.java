package com.inger.geriatria.diazveiga.dto;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.diazveiga.dto.response.OperationResponseDTO;
import com.inger.geriatria.diazveiga.dto.response.PacienteInfoResponseDTO;
import com.inger.geriatria.diazveiga.dto.response.TrackResponseDTO;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class DtoSerializationTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void operationResponseIncludesCanonicalFieldsAndAliases() throws Exception {
        OperationResponseDTO dto = new OperationResponseDTO("received", "op-dv-1", null);
        JsonNode json = objectMapper.readTree(objectMapper.writeValueAsString(dto));

        assertEquals("received", json.get("estado").asText());
        assertEquals("received", json.get("status").asText());
        assertEquals("op-dv-1", json.get("idOperacion").asText());
        assertEquals("op-dv-1", json.get("operation_id").asText());
    }

    @Test
    void trackResponseIncludesCanonicalFieldsAndAliases() throws Exception {
        TrackResponseDTO dto = new TrackResponseDTO("done", null, "op-dv-1", 10L, "DV-0010", 1);
        JsonNode json = objectMapper.readTree(objectMapper.writeValueAsString(dto));

        assertEquals("done", json.get("estado").asText());
        assertEquals("done", json.get("status").asText());
        assertEquals("op-dv-1", json.get("idOperacion").asText());
        assertEquals("op-dv-1", json.get("operation_id").asText());
    }

    @Test
    void pacienteInfoResponseIncludesIdPacienteAndUidPacienteAlias() throws Exception {
        PacienteInfoResponseDTO dto = new PacienteInfoResponseDTO("P-001", 5L, true, 3L);
        JsonNode json = objectMapper.readTree(objectMapper.writeValueAsString(dto));

        assertEquals("P-001", json.get("idPaciente").asText());
        assertEquals("P-001", json.get("uidPaciente").asText());
        assertEquals(5L, json.get("idPacienteLocal").asLong());
    }
}
