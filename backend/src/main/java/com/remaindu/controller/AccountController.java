package com.remaindu.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.remaindu.dto.Dtos.DeleteAccount;
import com.remaindu.service.AccountService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/account")
public class AccountController {

  private final AccountService accounts;

  @SuppressWarnings("unused")
  AccountController(AccountService accounts) {
    this.accounts = accounts;
  }

  @DeleteMapping
  public void delete(@Valid @RequestBody DeleteAccount r, Authentication a) {
    accounts.delete(a.getName(), r.password());
  }
}
