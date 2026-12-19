package com.remaindu.controller;

import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.remaindu.dto.Dtos.TaskRequest;
import com.remaindu.dto.Dtos.TaskView;
import com.remaindu.service.TaskService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

  private final TaskService tasks;

  @SuppressWarnings("unused")
  TaskController(TaskService tasks) {
    this.tasks = tasks;
  }

  private static String id(Authentication a) {
    return a == null ? null : a.getName();
  }

  @GetMapping
  public Map<String, Object> list(@RequestParam(defaultValue = "PENDING") String view,
      @RequestParam(defaultValue = "") String q,
      @RequestParam(defaultValue = "") String type, @RequestParam(defaultValue = "false") boolean mine,
      @RequestParam(defaultValue = "0") int page, Authentication a) {
    return tasks.list(view, q, type, mine, page, id(a));
  }

  @GetMapping("/{taskId}")
  public TaskView get(@PathVariable String taskId, Authentication a) {
    return tasks.get(taskId, id(a));
  }

  @PostMapping
  public TaskView create(@Valid @RequestBody TaskRequest r, Authentication a) {
    return tasks.create(r, a.getName());
  }

  @PutMapping("/{taskId}")
  public TaskView update(@PathVariable String taskId, @Valid @RequestBody TaskRequest r, Authentication a) {
    return tasks.update(taskId, r, a);
  }

  @DeleteMapping("/{taskId}")
  public void delete(@PathVariable String taskId, Authentication a) {
    tasks.delete(taskId, a);
  }
}
