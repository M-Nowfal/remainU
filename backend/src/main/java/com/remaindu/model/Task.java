package com.remaindu.model;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("tasks")
@CompoundIndex(def = "{'status':1,'dueDate':1,'createdAt':1}")
public class Task {

  @Id
  public String id;
  public String title, description, subject, taskType, assignedBy, status = "PENDING";
  @Indexed
  public String createdBy;
  @Indexed
  public Instant dueDate;
  public Instant createdAt = Instant.now(), updatedAt = Instant.now();
}
