package com.inger.geriatria.maltrato.repository;

import com.inger.geriatria.maltrato.entity.TestMaltratoEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestMaltratoRepository extends JpaRepository<TestMaltratoEntity, Long> {

    Optional<TestMaltratoEntity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestMaltratoEntity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    Optional<TestMaltratoEntity> findByFolio(String folio);

    Page<TestMaltratoEntity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    long countByUidPaciente(String uidPaciente);

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestMaltratoEntity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);

    Optional<TestMaltratoEntity> findFirstByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente);
}

