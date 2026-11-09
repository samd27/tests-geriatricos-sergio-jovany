package com.inger.geriatria.cesd7.repository;

import com.inger.geriatria.cesd7.entity.TestCesd7Entity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestCesd7Repository extends JpaRepository<TestCesd7Entity, Long> {

    Optional<TestCesd7Entity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestCesd7Entity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    Optional<TestCesd7Entity> findByFolio(String folio);

    Page<TestCesd7Entity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    long countByUidPaciente(String uidPaciente);

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestCesd7Entity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);

    Optional<TestCesd7Entity> findFirstByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente);
}

