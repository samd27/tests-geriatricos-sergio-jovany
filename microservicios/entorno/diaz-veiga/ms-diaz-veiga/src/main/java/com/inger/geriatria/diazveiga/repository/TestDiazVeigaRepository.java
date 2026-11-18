package com.inger.geriatria.diazveiga.repository;

import com.inger.geriatria.diazveiga.entity.TestDiazVeigaEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestDiazVeigaRepository extends JpaRepository<TestDiazVeigaEntity, Long> {

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestDiazVeigaEntity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);

    Page<TestDiazVeigaEntity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    Optional<TestDiazVeigaEntity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestDiazVeigaEntity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    Optional<TestDiazVeigaEntity> findByFolio(String folio);

    long countByUidPaciente(String uidPaciente);
}

