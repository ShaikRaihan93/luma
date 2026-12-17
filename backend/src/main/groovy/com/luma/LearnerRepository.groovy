package com.luma;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;

interface LearnerRepository extends JpaRepository<Learner,String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from Learner l where l.tokenHash = :hash")
    Optional<Learner> locked(@Param("hash") String hash);
}
