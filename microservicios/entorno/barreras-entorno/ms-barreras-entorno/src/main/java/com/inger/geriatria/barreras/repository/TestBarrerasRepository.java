package com.inger.geriatria.barreras.repository;

import com.inger.geriatria.barreras.entity.TestBarrerasEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestBarrerasRepository extends JpaRepository<TestBarrerasEntity, Long> {

    Page<TestBarrerasEntity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    Page<TestBarrerasEntity> findByIdPacienteLocalOrderByFechaCreacionDescIdTestDesc(Long idPacienteLocal, Pageable pageable);

    Optional<TestBarrerasEntity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestBarrerasEntity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    Optional<TestBarrerasEntity> findByFolio(String folio);

    long countByIdPacienteLocal(Long idPacienteLocal);

    long countByUidPaciente(String uidPaciente);

    @Query("SELECT MAX(t.numeroEvaluacion) FROM TestBarrerasEntity t WHERE t.uidPaciente = :uidPaciente")
    Optional<Integer> findMaxNumeroEvaluacionByUidPaciente(@Param("uidPaciente") String uidPaciente);

    Optional<TestBarrerasEntity> findFirstByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente);

    boolean existsByIdPacienteLocal(Long idPacienteLocal);
}
