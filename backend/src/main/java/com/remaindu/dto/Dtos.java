package com.remaindu.dto;

import java.time.Instant;

import com.remaindu.model.Task;
import com.remaindu.model.User;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class Dtos {

  public record Register(@NotBlank @Size(max = 80) String name,
      @Pattern(regexp = "\\+?[0-9]{10,15}") @NotNull String phone,
      @NotBlank @Email String email, @NotNull @Size(min = 8, max = 72) String password,
      @NotNull String confirmPassword) {
  }

  public record Login(@NotBlank String email, @NotBlank @Size(max = 72) String password) {
  }

  public record ForgotPassword(@NotBlank @Email String email) {
  }

  public record ResetPassword(@NotBlank String token, @NotBlank @Size(min = 8, max = 72) String password,
      @NotBlank String confirmPassword) {
  }

  public record Verify(@NotBlank String token) {
  }

  public record DeleteAccount(@NotBlank @Size(max = 72) String password) {
  }

  public record TaskRequest(@NotBlank @Size(max = 120) String title, @Size(max = 2000) String description,
      @NotBlank @Size(max = 80) String subject,
      @NotNull @Pattern(regexp = "Assignment|Homework|Seminar|Record|Project|Other") String taskType,
      @Size(max = 80) String assignedBy, @NotNull Instant dueDate,
      @Pattern(regexp = "PENDING|COMPLETED") String status) {
  }

  public record TaskView(String id, String title, String description, String subject, String taskType,
      String assignedBy, Instant dueDate, String status, boolean mine, Instant createdAt) {

    public static TaskView of(Task t, String me) {
      return new TaskView(t.id, t.title, t.description, t.subject, t.taskType, t.assignedBy, t.dueDate, t.status,
          me != null && me.equals(t.createdBy), t.createdAt);
    }
  }

  public record Student(String id, String name, String email, String phone, boolean verified, boolean active) {

    public static Student of(User u) {
      return new Student(u.id, u.name, u.email, u.phone, u.verified, u.active);
    }
  }
}
