package com.remaindu.model;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("users")
public class User {

  @Id
  public String id;
  public String name, phone, password, role = "STUDENT", tokenHash, resetTokenHash;
  @Indexed(unique = true)
  public String email;
  public boolean verified, active = true;
  public Instant tokenExpiry, resetTokenExpiry, createdAt = Instant.now();
}
