package com.inger.geriatria.barreras.repository;

import com.inger.geriatria.barreras.entity.TestBarrerasEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TestBarrerasRepository extends JpaRepository<TestBarrerasEntity, Long> {

    Page<TestBarrerasEntity> findByIdPacienteOrderByFechaCreacionDescIdTestDesc(String idPaciente, Pageable pageable);

    Optional<TestBarrerasEntity> findByIdTestAndIdPaciente(Long idTest, String idPaciente);

    Optional<TestBarrerasEntity> findByIdTestAndIdGeriatra(Long idTest, String idGeriatra);
}

