package com.inger.geriatria.frail.repository;

import com.inger.geriatria.frail.entity.TestFrailEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestFrailRepository extends JpaRepository<TestFrailEntity, Long> {

    Optional<TestFrailEntity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestFrailEntity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    Page<TestFrailEntity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    long countByUidPaciente(String uidPaciente);

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestFrailEntity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);
}

