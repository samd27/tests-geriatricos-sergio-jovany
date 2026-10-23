package com.inger.geriatria.barreras.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.inger.geriatria.barreras.domain.BarrerasCalculator;
import com.inger.geriatria.barreras.domain.BarrerasValidator;
import com.inger.geriatria.barreras.dto.request.RespuestaItemDTO;
import com.inger.geriatria.barreras.dto.request.TestRequestDTO;
import com.inger.geriatria.barreras.dto.response.PreviewResponseDTO;
import com.inger.geriatria.barreras.entity.InboxEventEntity;
import com.inger.geriatria.barreras.entity.RespuestaBarrerasEntity;
import com.inger.geriatria.barreras.entity.TestBarrerasEntity;
import com.inger.geriatria.barreras.repository.InboxEventRepository;
import com.inger.geriatria.barreras.repository.TestBarrerasRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class BarrerasConsumerWorker {

    private final InboxEventRepository inboxEventRepository;
    private final TestBarrerasRepository testBarrerasRepository;
    private final BarrerasValidator validator;
    private final BarrerasCalculator calculator;
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());

    @RabbitListener(queues = "${app.rabbitmq.queue:barreras_entorno.create.v1}")
    public void procesarMensaje(Map<String, Object> mensaje) {
        String idOperacion = (String) mensaje.get("operation_id");
        String idGeriatra = (String) mensaje.getOrDefault("idGeriatra", "G-DESCONOCIDO");

        log.info("Worker procesando operacion: {}", idOperacion);

        InboxEventEntity inbox = null;
        for (int i = 0; i < 5; i++) {
            inbox = inboxEventRepository.findById(idOperacion).orElse(null);
            if (inbox != null) break;
            try {
                Thread.sleep(300);
            } catch (InterruptedException ignored) {}
        }

        if (inbox == null) {
            log.warn("No se encontro evento inbox para la operacion {}", idOperacion);
            return;
        }

        if ("done".equals(inbox.getEstado())) {
            log.info("Operacion {} ya fue procesada previamente", idOperacion);
            return;
        }

        try {
            inbox.setEstado("processing");
            inboxEventRepository.saveAndFlush(inbox);

            TestRequestDTO request = objectMapper.readValue(inbox.getPayload(), TestRequestDTO.class);

            validator.validar(request);
            PreviewResponseDTO preview = calculator.calcular(request.respuestas(), request.otrasBarreras());

            Long idTest = guardarTestEnTransaccion(request, idGeriatra, preview);

            inbox.setEstado("done");
            inbox.setIdTest(idTest);
            inbox.setError(null);
            inboxEventRepository.saveAndFlush(inbox);

            log.info("Operacion {} procesada exitosamente. idTest: {}", idOperacion, idTest);

        } catch (IllegalArgumentException e) {
            log.warn("Error de validacion de negocio procesando operacion {}: {}", idOperacion, e.getMessage());
            inbox.setEstado("failed");
            inbox.setError("Error de validacion en datos del test: " + e.getMessage());
            inboxEventRepository.saveAndFlush(inbox);
        } catch (Exception e) {
            log.error("Error interno procesando operacion {}: {}", idOperacion, e.getMessage(), e);
            inbox.setEstado("failed");
            inbox.setError("No se pudo procesar la evaluacion debido a un error interno del servidor. Por favor intente nuevamente.");
            inboxEventRepository.saveAndFlush(inbox);
            throw new RuntimeException("Fallo en procesamiento de test de barreras (operacion " + idOperacion + ")", e);
        }
    }

    @Transactional
    public Long guardarTestEnTransaccion(TestRequestDTO request, String idGeriatra, PreviewResponseDTO preview) {
        TestBarrerasEntity entity = TestBarrerasEntity.builder()
                .tipoTest("BARRERAS_ENTORNO")
                .idPaciente(request.idPaciente())
                .idGeriatra(idGeriatra)
                .fechaCreacion(request.fechaCreacion())
                .barrerasMovilidadDomicilio(preview.resultado().barrerasMovilidadDomicilio())
                .barrerasMovilidadExterior(preview.resultado().barrerasMovilidadExterior())
                .barrerasMovilidadTransporte(preview.resultado().barrerasMovilidadTransporte())
                .barrerasActividadFisica(preview.resultado().barrerasActividadFisica())
                .barrerasDispositivosAuxiliares(preview.resultado().barrerasDispositivosAuxiliares())
                .barrerasParticipacionSocial(preview.resultado().barrerasParticipacionSocial())
                .otrasBarreras(request.otrasBarreras())
                .interpretacion(preview.interpretacion())
                .descripcion(preview.descripcion())
                .build();

        List<RespuestaBarrerasEntity> respuestasEntities = new ArrayList<>();
        for (RespuestaItemDTO r : request.respuestas()) {
            respuestasEntities.add(RespuestaBarrerasEntity.builder()
                    .test(entity)
                    .seccion(r.seccion())
                    .valor(r.valor())
                    .nota(r.nota() != null ? r.nota() : "")
                    .build());
        }
        entity.setRespuestas(respuestasEntities);

        TestBarrerasEntity guardado = testBarrerasRepository.save(entity);
        return guardado.getIdTest();
    }
}
