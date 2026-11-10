package com.inger.geriatria.maltrato.repository;

import com.inger.geriatria.maltrato.entity.PacienteEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PacienteRepository extends JpaRepository<PacienteEntity, Long> {

    Optional<PacienteEntity> findByUidPaciente(String uidPaciente);

    boolean existsByUidPaciente(String uidPaciente);
}

