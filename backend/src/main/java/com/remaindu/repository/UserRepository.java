package com.remaindu.repository;
import com.remaindu.model.User;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
public interface UserRepository extends MongoRepository<User, String> {
  Optional<User> findByEmail(String email);
  Optional<User> findByTokenHash(String tokenHash);
  Optional<User> findByResetTokenHash(String resetTokenHash);
  List<User> findByVerifiedFalseAndCreatedAtBefore(Instant cutoff);
}
