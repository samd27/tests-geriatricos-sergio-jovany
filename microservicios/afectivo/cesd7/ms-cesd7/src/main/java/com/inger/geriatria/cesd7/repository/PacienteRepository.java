package com.inger.geriatria.cesd7.repository;

import com.inger.geriatria.cesd7.entity.PacienteEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PacienteRepository extends JpaRepository<PacienteEntity, Long> {

    Optional<PacienteEntity> findByUidPaciente(String uidPaciente);

    boolean existsByUidPaciente(String uidPaciente);
}

