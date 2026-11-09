package com.inger.geriatria.braden.repository;

import com.inger.geriatria.braden.entity.PacienteEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PacienteRepository extends JpaRepository<PacienteEntity, Long> {
    Optional<PacienteEntity> findByUidPaciente(String uidPaciente);
}

