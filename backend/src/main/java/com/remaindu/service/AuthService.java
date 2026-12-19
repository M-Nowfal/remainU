package com.remaindu.service;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.remaindu.dto.Dtos.ForgotPassword;
import com.remaindu.dto.Dtos.Login;
import com.remaindu.dto.Dtos.Register;
import com.remaindu.dto.Dtos.ResetPassword;
import com.remaindu.model.User;
import com.remaindu.repository.UserRepository;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

@Service
public class AuthService {

  private static final Logger log = LoggerFactory.getLogger(AuthService.class);
  private static final SecureRandom RANDOM = new SecureRandom();
  private final UserRepository users;
  private final PasswordEncoder enc;
  private final JwtEncoder jwt;
  private final JavaMailSender mail;
  @Value("${FRONTEND_URL}")
  String frontend;
  @Value("${SMTP_USERNAME}")
  String from;
  @Value("${MAIL_FROM_NAME:RemaindU}")
  String fromName;
  @Value("${JWT_EXPIRATION_MINUTES:120}")
  long minutes;
  @Value("${RESET_TOKEN_MINUTES:15}")
  long resetMinutes;

  @SuppressWarnings("unused")
  AuthService(UserRepository u, PasswordEncoder e, JwtEncoder j, JavaMailSender m) {
    users = u;
    enc = e;
    jwt = j;
    mail = m;
  }

  public void register(Register r) {
    if (!r.password().equals(r.confirmPassword())) {
      throw fail(HttpStatus.BAD_REQUEST, "Passwords do not match");
    }
    String email = r.email().trim().toLowerCase();
    users.findByEmail(email).ifPresent(old -> {
      if (old.verified || old.tokenExpiry.isAfter(Instant.now())) {
        throw fail(HttpStatus.CONFLICT, "Email already registered");
      }
      users.delete(old);
    });
    String token = token();
    User u = new User();
    u.name = r.name().trim();
    u.phone = r.phone();
    u.email = email;
    u.password = enc.encode(r.password());
    u.tokenHash = hash(token);
    u.tokenExpiry = Instant.now().plus(Duration.ofHours(24));
    users.save(u);
    EmailTemplate.Email message = EmailTemplate.verification(link("/verify", token));
    try {
      send(email, message);
    } catch (MailException | MessagingException | UnsupportedEncodingException ex) {
      users.delete(u);
      throw fail(HttpStatus.SERVICE_UNAVAILABLE, "Could not send email. Try again later.");
    }
  }

  public void forgotPassword(ForgotPassword r) {
    String email = r.email().trim().toLowerCase();
    users.findByEmail(email).filter(u -> u.verified && u.active).ifPresent(u -> {
      String token = token();
      u.resetTokenHash = hash(token);
      u.resetTokenExpiry = Instant.now().plus(Duration.ofMinutes(resetMinutes));
      users.save(u);
      EmailTemplate.Email message = EmailTemplate.passwordReset(link("/reset-password", token), resetMinutes);
      try {
        send(email, message);
      } catch (MailException | MessagingException | UnsupportedEncodingException ex) {
        u.resetTokenHash = null;
        u.resetTokenExpiry = null;
        users.save(u);
        log.error("Could not send password reset email", ex);
      }
    });
  }

  public void resetPassword(ResetPassword r) {
    if (!r.password().equals(r.confirmPassword())) {
      throw fail(HttpStatus.BAD_REQUEST, "Passwords do not match");
    }
    User u = users.findByResetTokenHash(hash(r.token()))
        .filter(x -> x.resetTokenExpiry != null && x.resetTokenExpiry.isAfter(Instant.now()))
        .orElseThrow(() -> fail(HttpStatus.BAD_REQUEST, "Link is invalid or expired"));
    u.password = enc.encode(r.password());
    u.resetTokenHash = null;
    u.resetTokenExpiry = null;
    users.save(u);
  }

  public void verify(String token) {
    User u = users.findByTokenHash(hash(token)).filter(x -> x.tokenExpiry.isAfter(Instant.now()))
        .orElseThrow(() -> fail(HttpStatus.BAD_REQUEST, "Link is invalid or expired"));
    u.verified = true;
    u.tokenHash = null;
    u.tokenExpiry = null;
    users.save(u);
  }

  public Map<String, String> login(Login r) {
    User u = users.findByEmail(r.email().trim().toLowerCase()).filter(x -> enc.matches(r.password(), x.password))
        .orElseThrow(() -> fail(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
    if (!u.verified || !u.active) {
      throw fail(HttpStatus.FORBIDDEN, "Account is unverified or disabled");
    }
    var claims = JwtClaimsSet.builder().subject(u.id).issuedAt(Instant.now())
        .expiresAt(Instant.now().plusSeconds(minutes * 60)).build();
    String t = jwt.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
        .getTokenValue();
    return Map.of("token", t, "name", u.name, "role", u.role);
  }

  private void send(String to, EmailTemplate.Email message) throws MessagingException, UnsupportedEncodingException {
    MimeMessage mime = mail.createMimeMessage();
    MimeMessageHelper helper = new MimeMessageHelper(mime, true, StandardCharsets.UTF_8.name());
    helper.setFrom(from, fromName);
    helper.setTo(to);
    helper.setSubject(message.subject());
    helper.setText(message.text(), message.html());
    mime.addHeader("Auto-Submitted", "auto-generated");
    mime.addHeader("X-Auto-Response-Suppress", "OOF, AutoReply");
    mail.send(mime);
  }

  private static String hash(String s) {
    try {
      return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }

  private static String token() {
    byte[] raw = new byte[32];
    RANDOM.nextBytes(raw);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
  }

  private String link(String path, String token) {
    return frontend.replaceAll("/+$", "") + path + "?token=" + token;
  }

  private static ResponseStatusException fail(HttpStatus s, String m) {
    return new ResponseStatusException(s, m);
  }
}
