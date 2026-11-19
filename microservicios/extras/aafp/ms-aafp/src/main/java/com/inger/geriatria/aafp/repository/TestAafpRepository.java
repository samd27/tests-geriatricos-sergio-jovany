package com.inger.geriatria.aafp.repository;

import com.inger.geriatria.aafp.entity.TestAafpEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestAafpRepository extends JpaRepository<TestAafpEntity, Long> {

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestAafpEntity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);

    Page<TestAafpEntity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    Optional<TestAafpEntity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestAafpEntity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    Optional<TestAafpEntity> findByFolio(String folio);

    long countByUidPaciente(String uidPaciente);
}
