package com.inger.geriatria.mna.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.inger.geriatria.mna.domain.MnaBitmaskUtil;
import com.inger.geriatria.mna.domain.MnaCalculator;
import com.inger.geriatria.mna.domain.MnaValidator;
import com.inger.geriatria.mna.dto.request.TestRequestDTO;
import com.inger.geriatria.mna.dto.response.GuardadoResultDTO;
import com.inger.geriatria.mna.dto.response.PreviewResponseDTO;
import com.inger.geriatria.mna.dto.response.ResultadoDetalleDTO;
import com.inger.geriatria.mna.entity.InboxEventEntity;
import com.inger.geriatria.mna.entity.PacienteEntity;
import com.inger.geriatria.mna.entity.TestMnaEntity;
import com.inger.geriatria.mna.repository.InboxEventRepository;
import com.inger.geriatria.mna.repository.PacienteRepository;
import com.inger.geriatria.mna.repository.TestMnaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class MnaConsumerWorker {

    private final InboxEventRepository inboxEventRepository;
    private final TestMnaRepository testMnaRepository;
    private final PacienteRepository pacienteRepository;
    private final MnaValidator validator;
    private final MnaCalculator calculator;
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());

    @RabbitListener(queues = "${app.rabbitmq.queue:mna.create.v1}")
    public void procesarMensaje(Map<String, Object> mensaje) {
        String idOperacion = (String) mensaje.get("operation_id");
        String idGeriatra = (mensaje.get("idGeriatra") != null) ? String.valueOf(mensaje.get("idGeriatra")) : null;

        log.info("Worker procesando operacion MNA-SF: {}", idOperacion);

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
            PreviewResponseDTO preview = calculator.calcular(request);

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
            throw new RuntimeException("Fallo en procesamiento de test MNA-SF (operacion " + idOperacion + ")", e);
        }
    }

    @Transactional
    public GuardadoResultDTO guardarTestEnTransaccion(TestRequestDTO request, String idGeriatra, PreviewResponseDTO preview) {
        // 1. Obtener o registrar paciente local
        PacienteEntity paciente = pacienteRepository.findByUidPaciente(request.idPaciente())
                .orElseGet(() -> pacienteRepository.saveAndFlush(
                        PacienteEntity.builder()
                                .uidPaciente(request.idPaciente())
                                .build()
                ));

        ResultadoDetalleDTO res = preview.resultado();

        // 2. Empaquetar respuestas en máscara de bits y notas en JSON
        long bitmask = MnaBitmaskUtil.toBitmask(request.respuestas(), res.tipoF());
        String notasJson = MnaBitmaskUtil.extraerNotasJson(request.respuestas(), objectMapper);

        // 3. Calcular numero de evaluacion para este paciente
        int numeroEvaluacion = testMnaRepository.findMaxNumeroEvaluacionByUidPaciente(request.idPaciente())
                .orElse(0) + 1;

        // 4. Crear entidad del test
        TestMnaEntity test = TestMnaEntity.builder()
                .tipoTest("MNA_SF")
                .idPacienteLocal(paciente.getIdPacienteLocal())
                .uidPaciente(request.idPaciente())
                .idGeriatra(idGeriatra)
                .fechaCreacion(request.fechaCreacion())
                .numeroEvaluacion(numeroEvaluacion)
                .puntajeA(res.puntajeA())
                .puntajeB(res.puntajeB())
                .puntajeC(res.puntajeC())
                .puntajeD(res.puntajeD())
                .puntajeE(res.puntajeE())
                .tipoF(res.tipoF())
                .puntajeF(res.puntajeF())
                .pesoKg(res.pesoKg())
                .tallaM(res.tallaM())
                .imc(res.imc())
                .circunferenciaPantorrillaCm(res.circunferenciaPantorrillaCm())
                .puntuacionTotal(res.puntuacionTotal())
                .categoriaNutricional(res.categoriaNutricional())
                .interpretacion(preview.interpretacion())
                .descripcion(preview.descripcion())
                .observaciones(request.observaciones())
                .respuestasBinarias(bitmask)
                .notasRespuestas(notasJson)
                .build();

        TestMnaEntity guardado = testMnaRepository.saveAndFlush(test);
        String folio = String.format("MNA-%04d", guardado.getIdTest());
        guardado.setFolio(folio);
        testMnaRepository.save(guardado);

        return new GuardadoResultDTO(guardado.getIdTest(), folio, numeroEvaluacion);
    }
}

