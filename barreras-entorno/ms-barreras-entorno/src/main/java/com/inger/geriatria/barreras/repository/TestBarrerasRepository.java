package com.inger.geriatria.barreras.repository;

import com.inger.geriatria.barreras.entity.TestBarrerasEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestBarrerasRepository extends JpaRepository<TestBarrerasEntity, Long> {

    Page<TestBarrerasEntity> findByUidPacienteOrderByFechaCreacionDescIdTestDesc(String uidPaciente, Pageable pageable);

    Page<TestBarrerasEntity> findByIdPacienteLocalOrderByFechaCreacionDescIdTestDesc(Long idPacienteLocal, Pageable pageable);

    Optional<TestBarrerasEntity> findByIdTestAndUidPaciente(Long idTest, String uidPaciente);

    Optional<TestBarrerasEntity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);

    long countByIdPacienteLocal(Long idPacienteLocal);

    long countByUidPaciente(String uidPaciente);

    boolean existsByIdPacienteLocal(Long idPacienteLocal);
}
