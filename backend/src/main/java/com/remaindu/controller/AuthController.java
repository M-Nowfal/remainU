package com.remaindu.controller;
import com.remaindu.dto.Dtos.*;
import com.remaindu.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.*;
import java.util.concurrent.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController @RequestMapping("/api/auth")
public class AuthController {
  private final AuthService auth;
  private final Map<String,Integer> hits = new ConcurrentHashMap<>();
  private volatile long window;
  AuthController(AuthService auth) { this.auth = auth; }
  // in-memory limit: 10 auth calls per IP per minute (single instance only)
  private void limit(HttpServletRequest q) {
    long now = System.currentTimeMillis() / 60000;
    if (now != window) { window = now; hits.clear(); }
    if (hits.merge(q.getRemoteAddr(), 1, Integer::sum) > 10) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many attempts. Wait a minute.");
  }
  @PostMapping("/register") public void register(@Valid @RequestBody Register r, HttpServletRequest q) { limit(q); auth.register(r); }
  @PostMapping("/verify-email") public void verify(@Valid @RequestBody Verify r, HttpServletRequest q) { limit(q); auth.verify(r.token()); }
  @PostMapping("/login") public Map<String,String> login(@Valid @RequestBody Login r, HttpServletRequest q) { limit(q); return auth.login(r); }
}
