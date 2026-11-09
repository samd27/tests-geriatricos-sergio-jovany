package com.inger.geriatria.mna.repository;

import com.inger.geriatria.mna.entity.TestMnaEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestMnaRepository extends JpaRepository<TestMnaEntity, Long> {

    Optional<TestMnaEntity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestMnaEntity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    Optional<TestMnaEntity> findByFolio(String folio);

    Page<TestMnaEntity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    long countByUidPaciente(String uidPaciente);

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestMnaEntity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);

    Optional<TestMnaEntity> findFirstByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente);
}

