package com.inger.geriatria.g8.repository;

import com.inger.geriatria.g8.entity.TestG8Entity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestG8Repository extends JpaRepository<TestG8Entity, Long> {

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestG8Entity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);

    Page<TestG8Entity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    Optional<TestG8Entity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestG8Entity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    Optional<TestG8Entity> findByFolio(String folio);

    long countByUidPaciente(String uidPaciente);
}
