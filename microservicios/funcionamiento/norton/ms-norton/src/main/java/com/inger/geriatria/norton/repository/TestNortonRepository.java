package com.inger.geriatria.norton.repository;

import com.inger.geriatria.norton.entity.TestNortonEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestNortonRepository extends JpaRepository<TestNortonEntity, Long> {

    // API1:2023 - BOLA: Consultas acotadas por paciente y evaluador
    Optional<TestNortonEntity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestNortonEntity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    Optional<TestNortonEntity> findByFolio(String folio);

    Page<TestNortonEntity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    long countByUidPaciente(String uidPaciente);

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestNortonEntity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);

    Optional<TestNortonEntity> findFirstByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente);
}

