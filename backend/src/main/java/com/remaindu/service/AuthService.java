package com.remaindu.service;
import com.remaindu.dto.Dtos.*;
import com.remaindu.model.User;
import com.remaindu.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.*;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {
  private final UserRepository users; private final PasswordEncoder enc; private final JwtEncoder jwt; private final JavaMailSender mail;
  @Value("${FRONTEND_URL}") String frontend;
  @Value("${SMTP_USERNAME}") String from;
  @Value("${JWT_EXPIRATION_MINUTES:120}") long minutes;
  AuthService(UserRepository u, PasswordEncoder e, JwtEncoder j, JavaMailSender m) { users=u; enc=e; jwt=j; mail=m; }

  public void register(Register r) {
    if (!r.password().equals(r.confirmPassword())) throw fail(HttpStatus.BAD_REQUEST, "Passwords do not match");
    String email = r.email().trim().toLowerCase();
    users.findByEmail(email).ifPresent(old -> {
      if (old.verified || old.tokenExpiry.isAfter(Instant.now())) throw fail(HttpStatus.CONFLICT, "Email already registered");
      users.delete(old);
    });
    byte[] raw = new byte[32]; new SecureRandom().nextBytes(raw);
    String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
    User u = new User(); u.name=r.name().trim(); u.phone=r.phone(); u.email=email; u.password=enc.encode(r.password());
    u.tokenHash = hash(token); u.tokenExpiry = Instant.now().plus(Duration.ofHours(24)); users.save(u);
    var m = new SimpleMailMessage(); m.setFrom(from); m.setTo(email); m.setSubject("Verify your RemaindU account");
    m.setText("Open this link within 24 hours:\n" + frontend + "/verify?token=" + token);
    try { mail.send(m); } catch (MailException ex) { users.delete(u); throw fail(HttpStatus.SERVICE_UNAVAILABLE, "Could not send email. Try again later."); }
  }
  public void verify(String token) {
    User u = users.findByTokenHash(hash(token)).filter(x -> x.tokenExpiry.isAfter(Instant.now()))
      .orElseThrow(() -> fail(HttpStatus.BAD_REQUEST, "Link is invalid or expired"));
    u.verified = true; u.tokenHash = null; u.tokenExpiry = null; users.save(u);
  }
  public Map<String,String> login(Login r) {
    User u = users.findByEmail(r.email().trim().toLowerCase()).filter(x -> enc.matches(r.password(), x.password))
      .orElseThrow(() -> fail(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
    if (!u.verified || !u.active) throw fail(HttpStatus.FORBIDDEN, "Account is unverified or disabled");
    var claims = JwtClaimsSet.builder().subject(u.id).issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(minutes*60)).build();
    String t = jwt.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    return Map.of("token", t, "name", u.name, "role", u.role);
  }
  private static String hash(String s) {
    try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8))); }
    catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
  }
  private static ResponseStatusException fail(HttpStatus s, String m) { return new ResponseStatusException(s, m); }
}
