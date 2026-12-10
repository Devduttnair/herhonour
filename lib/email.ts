// Real email integration point (Resend free tier first, SMTP fallback).
//
// Env-gated: when no email key is configured this module is a safe
// no-op and the app keeps showing the demo email OTP on screen (see
// lib/api.ts requestOtp / requestEmailOtp). When keys are present,
// requestOtp sends the email code for real and the app hides the
// on-screen email code. The OTP value itself is never logged, and
// sendEmail never logs the message content.
//
// Devdutt must provide ONE of these (Vercel -> Environment Variables,
// Sensitive):
//   RESEND_API_KEY - Resend API key from resend.com (free tier: 100
//     emails/day, 3,000/month). Set EMAIL_FROM to a verified sender,
//     e.g. "HerHonour <hello@herhonour.com>" once herhonour.com is
//     bought and the domain is verified in Resend. Until a domain is
//     verified, Resend's free tier only delivers to the account
//     owner's own email address from onboarding@resend.dev, so real
//     email OTP to every user needs that domain step.
//   SMTP_HOST, SMTP_PORT (default 587), SMTP_USER, SMTP_PASS,
//     SMTP_FROM (optional), SMTP_SECURE ("true" for port 465)
//     - any SMTP mailbox, e.g. a Zoho / Gmail app-password mailbox.
//     Used only when RESEND_API_KEY is absent.
// No key is ever committed.

import nodemailer from "nodemailer";

export type EmailResult =
  | { sent: true; provider: "resend" | "smtp" }
  | { sent: false; provider?: "resend" | "smtp"; reason: "email_not_configured" | "email_failed" | "email_error" };

export interface EmailMessage {
  subject: string;
  text: string;
  html?: string;
}

export function emailProvider(): "resend" | "smtp" | null {
  if (process.env.RESEND_API_KEY) return "resend";
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) return "smtp";
  return null;
}

export function isEmailConfigured(): boolean {
  return emailProvider() !== null;
}

function emailBody(name: string, code: string): { subject: string; text: string; html: string } {
  const subject = `Your HerHonour verification code is ${code}`;
  const text = `Namaste ${name},\n\nYour HerHonour email verification code is ${code}. It expires in 10 minutes.\n\nEnter this code in the HerHonour signup page to verify your email address. If you did not ask for this code, please ignore this email.\n\nHerHonour — Protect Her Dignity\nhttps://herhonour.vercel.app`;
  const html = `<p>Namaste ${name},</p><p>Your HerHonour email verification code is <strong style="font-size:22px;letter-spacing:4px">${code}</strong>. It expires in 10 minutes.</p><p>Enter this code in the HerHonour signup page to verify your email address. If you did not ask for this code, please ignore this email.</p><p>HerHonour — Protect Her Dignity<br><a href="https://herhonour.vercel.app">herhonour.vercel.app</a></p>`;
  return { subject, text, html };
}

async function sendViaResend(to: string, message: EmailMessage): Promise<EmailResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { sent: false, reason: "email_not_configured" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? "HerHonour <onboarding@resend.dev>",
        to: [to],
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return { sent: false, provider: "resend", reason: "email_failed" };
    return { sent: true, provider: "resend" };
  } catch {
    return { sent: false, provider: "resend", reason: "email_error" };
  }
}

async function sendViaSmtp(to: string, message: EmailMessage): Promise<EmailResult> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return { sent: false, reason: "email_not_configured" };
  const port = Number(process.env.SMTP_PORT ?? 587);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM ?? process.env.EMAIL_FROM ?? user,
      to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    return { sent: true, provider: "smtp" };
  } catch {
    return { sent: false, provider: "smtp", reason: "email_error" };
  }
}

// Generic sender: reuses the same Resend-first / SMTP-fallback logic
// as the OTP sender. Used by server routes (e.g. /api/alerts/send)
// for non-OTP mail such as case alerts. Returns
// { sent: false, reason: "email_not_configured" } when no email key
// is set. The message content is never logged.
export async function sendEmail(to: string, subject: string, text: string, html?: string): Promise<EmailResult> {
  const provider = emailProvider();
  const message: EmailMessage = { subject, text, html };
  if (provider === "resend") return sendViaResend(to, message);
  if (provider === "smtp") return sendViaSmtp(to, message);
  return { sent: false, reason: "email_not_configured" };
}

export async function sendEmailOtp(to: string, code: string, name: string): Promise<EmailResult> {
  const { subject, text, html } = emailBody(name, code);
  return sendEmail(to, subject, text, html);
}
