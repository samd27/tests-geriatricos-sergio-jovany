package com.inger.geriatria.gds15.repository;

import com.inger.geriatria.gds15.entity.TestGds15Entity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestGds15Repository extends JpaRepository<TestGds15Entity, Long> {

    Optional<TestGds15Entity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestGds15Entity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    Optional<TestGds15Entity> findByFolio(String folio);

    Page<TestGds15Entity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    long countByUidPaciente(String uidPaciente);

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestGds15Entity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);

    Optional<TestGds15Entity> findFirstByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente);
}

