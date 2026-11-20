package com.inger.geriatria.carg.repository;

import com.inger.geriatria.carg.entity.InboxEventEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface InboxEventRepository extends JpaRepository<InboxEventEntity, Long> {
    Optional<InboxEventEntity> findByOperationId(String operationId);
}
