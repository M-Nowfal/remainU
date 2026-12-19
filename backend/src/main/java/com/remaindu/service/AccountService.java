package com.remaindu.service;

import java.time.Duration;
import java.time.Instant;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.remaindu.model.Task;
import com.remaindu.model.User;
import com.remaindu.repository.UserRepository;

@Service
public class AccountService {

  private final UserRepository users;
  private final MongoTemplate db;
  private final PasswordEncoder enc;

  @SuppressWarnings("unused")
  AccountService(UserRepository users, MongoTemplate db, PasswordEncoder enc) {
    this.users = users;
    this.db = db;
    this.enc = enc;
  }

  public void delete(String userId, String password) {
    User u = users.findById(userId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
    if ("ADMIN".equals(u.role)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin accounts cannot be deleted");
    }
    if (!enc.matches(password, u.password)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Incorrect password");
    }
    db.remove(new Query(Criteria.where("createdBy").is(userId)), Task.class);
    users.delete(u);
  }

  @Scheduled(fixedDelay = 300000)
  public void purgeUnverified() {
    Instant cutoff = Instant.now().minus(Duration.ofHours(1));
    for (User u : users.findByVerifiedFalseAndCreatedAtBefore(cutoff)) {
      db.remove(new Query(Criteria.where("createdBy").is(u.id)), Task.class);
      users.delete(u);
    }
  }
}
