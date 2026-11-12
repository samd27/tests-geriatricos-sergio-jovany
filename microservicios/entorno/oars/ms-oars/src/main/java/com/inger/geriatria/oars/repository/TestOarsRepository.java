package com.inger.geriatria.oars.repository;

import com.inger.geriatria.oars.entity.TestOarsEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestOarsRepository extends JpaRepository<TestOarsEntity, Long> {

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestOarsEntity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);

    Page<TestOarsEntity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    Optional<TestOarsEntity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestOarsEntity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    Optional<TestOarsEntity> findByFolio(String folio);

    long countByUidPaciente(String uidPaciente);
}

