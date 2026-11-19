package com.inger.geriatria.g8.repository;

import com.inger.geriatria.g8.entity.PacienteEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PacienteRepository extends JpaRepository<PacienteEntity, Long> {
    Optional<PacienteEntity> findByUidPaciente(String uidPaciente);
}
