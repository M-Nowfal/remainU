package com.remaindu.controller;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.remaindu.dto.Dtos.Student;
import com.remaindu.model.Task;
import com.remaindu.model.User;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

  private final MongoTemplate db;

  @SuppressWarnings("unused")
  AdminController(MongoTemplate db) {
    this.db = db;
  }

  @GetMapping("/students")
  public List<Student> students(@RequestParam(defaultValue = "") String q, @RequestParam(defaultValue = "0") int page) {
    var p = Pattern.compile(Pattern.quote(q), Pattern.CASE_INSENSITIVE);
    var c = Criteria.where("role").is("STUDENT").orOperator(Criteria.where("name").regex(p),
        Criteria.where("email").regex(p), Criteria.where("phone").regex(p));
    return db.find(new Query(c).skip(Math.max(page, 0) * 20L).limit(20), User.class).stream().map(Student::of).toList();
  }

  @DeleteMapping("/students/{id}")
  public void disable(@PathVariable String id) {
    setActive(id, false);
  }

  @PostMapping("/students/{id}/reactivate")
  public void enable(@PathVariable String id) {
    setActive(id, true);
  }

  private void setActive(String id, boolean active) {
    var r = db.updateFirst(new Query(Criteria.where("id").is(id).and("role").is("STUDENT")),
        Update.update("active", active), User.class);
    if (r.getMatchedCount() == 0) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found");
    }
  }

  @GetMapping("/stats")
  public Map<String, Long> stats() {
    return Map.of("students", db.count(new Query(Criteria.where("role").is("STUDENT")), User.class),
        "tasks", db.count(new Query(), Task.class),
        "pending", db.count(new Query(Criteria.where("status").is("PENDING")), Task.class),
        "completed", db.count(new Query(Criteria.where("status").is("COMPLETED")), Task.class),
        "overdue",
        db.count(new Query(Criteria.where("status").is("PENDING").and("dueDate").lt(Instant.now())), Task.class));
  }
}
