package com.inger.geriatria.barreras.repository;

import com.inger.geriatria.barreras.entity.InboxEventEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface InboxEventRepository extends JpaRepository<InboxEventEntity, String> {

    Optional<InboxEventEntity> findByIdOperacion(String idOperacion);
}
