package com.inger.geriatria.carg.repository;

import com.inger.geriatria.carg.entity.TestCargEntity;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TestCargRepository extends JpaRepository<TestCargEntity, Long> {

    List<TestCargEntity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    long countByUidPaciente(String uidPaciente);

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestCargEntity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);

    Optional<TestCargEntity> findByFolio(String folio);
}
