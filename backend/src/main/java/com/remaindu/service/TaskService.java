package com.remaindu.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.remaindu.dto.Dtos.TaskRequest;
import com.remaindu.dto.Dtos.TaskView;
import com.remaindu.model.Task;

@Service
public class TaskService {

  private final MongoTemplate db;
  @Value("${APP_TIMEZONE:Asia/Kolkata}")
  String zone;

  @SuppressWarnings("unused")
  TaskService(MongoTemplate db) {
    this.db = db;
  }

  public Map<String, Object> list(String view, String q, String type, boolean mine, int page, String me) {
    List<Criteria> all = new ArrayList<>();
    Instant now = Instant.now(),
        endToday = LocalDate.now(ZoneId.of(zone)).plusDays(1).atStartOfDay(ZoneId.of(zone)).toInstant();
    switch (view) {
      case "COMPLETED" ->
        all.add(Criteria.where("status").is("COMPLETED"));
      case "ALL" -> {
      }
      default -> {
        all.add(Criteria.where("status").is("PENDING"));
        if (view.equals("OVERDUE")) {
          all.add(Criteria.where("dueDate").lt(now));
        }
        if (view.equals("TODAY")) {
          all.add(Criteria.where("dueDate").gte(now).lt(endToday));
        }
        if (view.equals("UPCOMING")) {
          all.add(Criteria.where("dueDate").gte(endToday));
        }
      }
    }
    if (!q.isBlank()) { // quoted, so input is matched as plain text
      var p = Pattern.compile(Pattern.quote(q), Pattern.CASE_INSENSITIVE);
      all.add(new Criteria().orOperator(Criteria.where("title").regex(p), Criteria.where("subject").regex(p)));
    }
    if (!type.isBlank()) {
      all.add(Criteria.where("taskType").is(type));
    }
    if (mine) {
      all.add(Criteria.where("createdBy").is(me == null ? "" : me));
    }
    Query query = all.isEmpty() ? new Query() : new Query(new Criteria().andOperator(all));
    long total = db.count(query, Task.class);
    query.with(Sort.by("dueDate", "createdAt")).skip(Math.max(page, 0) * 20L).limit(20);
    return Map.of("items", db.find(query, Task.class).stream().map(t -> TaskView.of(t, me)).toList(), "total", total);
  }

  public TaskView get(String id, String me) {
    return TaskView.of(find(id), me);
  }

  public TaskView create(TaskRequest r, String me) {
    if (r.dueDate().isBefore(Instant.now())) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Deadline must be in the future");
    }
    Task t = new Task();
    t.createdBy = me;
    return save(t, r, me);
  }

  public TaskView update(String id, TaskRequest r, Authentication a) {
    return save(owned(id, a), r, a.getName());
  }

  public void delete(String id, Authentication a) {
    db.remove(owned(id, a));
  }

  private TaskView save(Task t, TaskRequest r, String me) {
    t.title = r.title();
    t.description = r.description();
    t.subject = r.subject();
    t.taskType = r.taskType();
    t.assignedBy = r.assignedBy();
    t.dueDate = r.dueDate();
    if (r.status() != null) {
      t.status = r.status();
    }
    t.updatedAt = Instant.now();
    return TaskView.of(db.save(t), me);
  }

  private Task find(String id) {
    Task t = db.findById(id, Task.class);
    if (t == null) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found");
    }
    return t;
  }

  private Task owned(String id, Authentication a) {
    Task t = find(id);
    boolean admin = a.getAuthorities().stream().anyMatch(g -> g.getAuthority().equals("ROLE_ADMIN"));
    if (!admin && !a.getName().equals(t.createdBy)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can change only your own tasks");
    }
    return t;
  }
}
