package com.inger.geriatria.oars.repository;

import com.inger.geriatria.oars.entity.PacienteEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PacienteRepository extends JpaRepository<PacienteEntity, Long> {
    Optional<PacienteEntity> findByUidPaciente(String uidPaciente);
}

