package com.remaindu;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.remaindu.model.User;
import com.remaindu.repository.UserRepository;

@SpringBootApplication
@EnableScheduling
@SuppressWarnings({ "all", "null", "unchecked" })
public class RemaindUApplication {

  public static void main(String[] args) {
    SpringApplication.run(RemaindUApplication.class, args);
  }

  @Bean
  @SuppressWarnings({ "all", "null", "unchecked", "unused" })
  CommandLineRunner admin(UserRepository users, PasswordEncoder enc, Environment env) {
    return args -> {
      String email = env.getProperty("ADMIN_EMAIL", "").trim().toLowerCase(),
          pw = env.getProperty("ADMIN_PASSWORD", "");
      if (email.isEmpty() || pw.length() < 12 || users.findByEmail(email).isPresent()) {
        return;
      }
      User u = new User();
      u.name = "Admin";
      u.email = email;
      u.password = enc.encode(pw);
      u.role = "ADMIN";
      u.verified = true;
      users.save(u);
    };
  }
}
