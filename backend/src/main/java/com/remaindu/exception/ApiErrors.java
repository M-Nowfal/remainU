package com.remaindu.exception;

import java.util.Map;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ApiErrors {

  @ExceptionHandler(ResponseStatusException.class)
  @SuppressWarnings("unused")
  ResponseEntity<?> status(ResponseStatusException e) {
    return ResponseEntity.status(e.getStatusCode()).body(Map.of("message", String.valueOf(e.getReason())));
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  @SuppressWarnings("unused")
  ResponseEntity<?> invalid(MethodArgumentNotValidException e) {
    var f = e.getBindingResult().getFieldErrors().get(0);
    return ResponseEntity.badRequest().body(Map.of("message", f.getField() + " " + f.getDefaultMessage()));
  }

  @ExceptionHandler(DuplicateKeyException.class)
  @SuppressWarnings("unused")
  ResponseEntity<?> duplicate() {
    return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Already exists"));
  }
}
