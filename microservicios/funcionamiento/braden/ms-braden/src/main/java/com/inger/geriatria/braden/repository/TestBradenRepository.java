package com.inger.geriatria.braden.repository;

import com.inger.geriatria.braden.entity.TestBradenEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestBradenRepository extends JpaRepository<TestBradenEntity, Long> {

    // API1:2023 - BOLA: Consultas acotadas por paciente y evaluador
    Optional<TestBradenEntity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestBradenEntity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    Optional<TestBradenEntity> findByFolio(String folio);

    Page<TestBradenEntity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    long countByUidPaciente(String uidPaciente);

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestBradenEntity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);

    Optional<TestBradenEntity> findFirstByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente);
}

