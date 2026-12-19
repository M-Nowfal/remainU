package com.remaindu.service;

public class EmailTemplate {

  private EmailTemplate() {
  }

  public record Email(String subject, String text, String html) {
  }

  public static Email verification(String url) {
    return new Email(
        "RemaindU: Verify your email address",
        "Verify your RemaindU account\n\nOpen this link within 24 hours:\n" + url
            + "\n\nIf you did not create this account, you can ignore this email.",
        render("Verify your email", "Confirm your email address to activate your RemaindU account.", "Verify email",
            url,
            "This verification link expires in 24 hours.",
            "You received this email because an account was created on RemaindU. If it wasn't you, ignore this email."));
  }

  public static Email passwordReset(String url, long minutes) {
    return new Email(
        "RemaindU: Reset your password",
        "Reset your RemaindU password\n\nOpen this link within " + minutes + " minutes:\n" + url
            + "\n\nIf you did not request a password reset, you can ignore this email.",
        render("Reset your password", "Use the button below to choose a new password for your RemaindU account.",
            "Choose new password", url,
            "This link expires in " + minutes + " minutes.",
            "You received this email because a password reset was requested on RemaindU. If it wasn't you, ignore this email."));
  }

  private static String render(String title, String message, String action, String url, String expiry, String footer) {
    String safeUrl = escape(url);
    return "<!doctype html>"
        + "<html lang=\"en\"><head><meta charset=\"UTF-8\" /><meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" /><title>RemaindU</title></head>"
        + "<body style=\"margin:0;padding:0;background:#f4f6fb;font-family:Arial,Helvetica,sans-serif;color:#1f2937;\">"
        + "<div style=\"display:none;max-height:0;overflow:hidden;opacity:0;\">A secure link from RemaindU</div>"
        + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#f4f6fb;padding:32px 12px;\">"
        + "<tr><td align=\"center\">"
        + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 16px rgba(36,59,122,0.08);\">"
        + "<tr><td style=\"padding:28px 32px 8px 32px;\">"
        + "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\"><tr>"
        + "<td style=\"width:40px;height:40px;border-radius:12px;background:#243b7a;color:#ffffff;font-size:20px;font-weight:700;text-align:center;vertical-align:middle;\">R</td>"
        + "<td style=\"padding-left:12px;font-size:18px;font-weight:700;color:#243b7a;\">RemaindU</td>"
        + "</tr></table></td></tr>"
        + "<tr><td style=\"padding:16px 32px 8px 32px;font-size:22px;font-weight:700;line-height:1.3;color:#111827;\">"
        + title + "</td></tr>"
        + "<tr><td style=\"padding:0 32px 20px 32px;font-size:15px;line-height:1.6;color:#4b5563;\">" + message
        + "</td></tr>"
        + "<tr><td style=\"padding:0 32px 20px 32px;\">"
        + "<a href=\"" + safeUrl
        + "\" style=\"display:inline-block;background:#243b7a;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:13px 22px;border-radius:10px;\">"
        + action + " &rarr;</a>"
        + "</td></tr>"
        + "<tr><td style=\"padding:0 32px 24px 32px;font-size:13px;line-height:1.6;color:#6b7280;\">" + expiry
        + "<br /><span style=\"word-break:break-all;\">" + safeUrl + "</span></td></tr>"
        + "<tr><td style=\"background:#f9fafb;padding:18px 32px;font-size:12px;line-height:1.6;color:#6b7280;border-top:1px solid #e5e7eb;\">"
        + footer
        + "<br />&copy; RemaindU</td></tr>"
        + "</table></td></tr></table></body></html>";
  }

  private static String escape(String value) {
    return value.replace("&", "&amp;").replace("\"", "&quot;").replace("<", "&lt;").replace(">", "&gt;").replace("'",
        "&#39;");
  }
}
