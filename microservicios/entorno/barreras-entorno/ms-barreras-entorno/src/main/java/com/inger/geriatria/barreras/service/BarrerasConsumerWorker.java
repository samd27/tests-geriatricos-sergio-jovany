package com.inger.geriatria.barreras.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.inger.geriatria.barreras.domain.BarrerasBitmaskUtil;
import com.inger.geriatria.barreras.domain.BarrerasCalculator;
import com.inger.geriatria.barreras.domain.BarrerasValidator;
import com.inger.geriatria.barreras.dto.request.TestRequestDTO;
import com.inger.geriatria.barreras.dto.response.GuardadoResultDTO;
import com.inger.geriatria.barreras.dto.response.PreviewResponseDTO;
import com.inger.geriatria.barreras.entity.InboxEventEntity;
import com.inger.geriatria.barreras.entity.PacienteEntity;
import com.inger.geriatria.barreras.entity.TestBarrerasEntity;
import com.inger.geriatria.barreras.repository.InboxEventRepository;
import com.inger.geriatria.barreras.repository.PacienteRepository;
import com.inger.geriatria.barreras.repository.TestBarrerasRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class BarrerasConsumerWorker {

    private final InboxEventRepository inboxEventRepository;
    private final TestBarrerasRepository testBarrerasRepository;
    private final PacienteRepository pacienteRepository;
    private final BarrerasValidator validator;
    private final BarrerasCalculator calculator;
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());

    @RabbitListener(queues = "${app.rabbitmq.queue:barreras_entorno.create.v1}")
    public void procesarMensaje(Map<String, Object> mensaje) {
        String idOperacion = (String) mensaje.get("operation_id");
        String idGeriatra = (mensaje.get("idGeriatra") != null) ? String.valueOf(mensaje.get("idGeriatra")) : null;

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

            String evaluador = (idGeriatra != null && !idGeriatra.isBlank()) ? idGeriatra : inbox.getIdUsuario();
            if (evaluador == null || evaluador.isBlank()) {
                throw new IllegalArgumentException("Identificador de evaluador ausente en evento inbox");
            }
            GuardadoResultDTO resultado = guardarTestEnTransaccion(request, evaluador, preview);

            inbox.setEstado("done");
            inbox.setIdTest(resultado.idTest());
            inbox.setFolio(resultado.folio());
            inbox.setNumeroEvaluacion(resultado.numeroEvaluacion());
            inbox.setError(null);
            inboxEventRepository.saveAndFlush(inbox);

            log.info("Operacion {} procesada exitosamente. idTest: {}, folio: {}, eval: {}",
                    idOperacion, resultado.idTest(), resultado.folio(), resultado.numeroEvaluacion());

        } catch (IllegalArgumentException | com.fasterxml.jackson.core.JsonProcessingException e) {
            log.warn("Error de validacion de negocio procesando operacion {}: {}", idOperacion, e.getMessage());
            inbox.setEstado("failed");
            inbox.setError("Error de validacion en los datos del test");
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
    public GuardadoResultDTO guardarTestEnTransaccion(TestRequestDTO request, String idGeriatra, PreviewResponseDTO preview) {
        // 1. Obtener o crear paciente local con ID autoincremental (1, 2, 3...)
        PacienteEntity paciente = pacienteRepository.findByUidPaciente(request.idPaciente())
                .orElseGet(() -> pacienteRepository.saveAndFlush(
                        PacienteEntity.builder()
                                .uidPaciente(request.idPaciente())
                                .build()
                ));

        // 2. Codificar las 47 respuestas a una máscara de bits de 64 bits (BIGINT)
        long respuestasMask = BarrerasBitmaskUtil.toBitmask(request.respuestas());

        // 3. Extraer notas clínicas por pregunta en formato JSON compacto
        String notasJson = BarrerasBitmaskUtil.extraerNotasJson(request.respuestas(), objectMapper);

        // 4. Calcular número de evaluación para este paciente
        int numeroEvaluacion = testBarrerasRepository.findMaxNumeroEvaluacionByUidPaciente(request.idPaciente())
                .orElse(0) + 1;

        boolean actividadFisica = "PRESENCIA".equalsIgnoreCase(preview.resultado().barrerasActividadFisica());
        boolean dispositivos = "PRESENCIA".equalsIgnoreCase(preview.resultado().barrerasDispositivosAuxiliares());
        boolean social = "PRESENCIA".equalsIgnoreCase(preview.resultado().barrerasParticipacionSocial());

        TestBarrerasEntity entity = TestBarrerasEntity.builder()
                .tipoTest("BARRERAS_ENTORNO")
                .idPacienteLocal(paciente.getIdPacienteLocal())
                .uidPaciente(request.idPaciente())
                .idGeriatra(idGeriatra)
                .fechaCreacion(request.fechaCreacion())
                .numeroEvaluacion(numeroEvaluacion)
                .respuestasBinarias(respuestasMask)
                .notasRespuestas(notasJson)
                .barrerasMovilidadDomicilio(preview.resultado().barrerasMovilidadDomicilio())
                .barrerasMovilidadExterior(preview.resultado().barrerasMovilidadExterior())
                .barrerasMovilidadTransporte(preview.resultado().barrerasMovilidadTransporte())
                .barrerasActividadFisica(actividadFisica)
                .barrerasDispositivosAuxiliares(dispositivos)
                .barrerasParticipacionSocial(social)
                .otrasBarreras(request.otrasBarreras())
                .interpretacion(preview.interpretacion())
                .descripcion(preview.descripcion())
                .build();

        TestBarrerasEntity guardado = testBarrerasRepository.saveAndFlush(entity);
        String folio = String.format("BARR-%04d", guardado.getIdTest());
        guardado.setFolio(folio);
        testBarrerasRepository.save(guardado);

        return new GuardadoResultDTO(guardado.getIdTest(), folio, numeroEvaluacion);
    }
}
