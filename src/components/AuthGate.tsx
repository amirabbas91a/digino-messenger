"use client";

import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Globe, Lock, UserCheck } from "lucide-react";
import type { Lang } from "@/lib/types";

export function AuthGate({
  lang,
  onChangeLang,
  onSuccess,
  dbConnected,
}: {
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  onSuccess: () => Promise<void>;
  dbConnected: boolean;
}) {
  const isFa = lang === "fa";
  const [mode, setMode] = useState<"register" | "login">("register");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode,
          displayName: displayName.trim(),
          username: username.trim(),
          password,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || (isFa ? "خطا در احراز هویت" : "Authentication failed"));
        return;
      }
      await onSuccess();
    } catch {
      setError(isFa ? "خطا در ارتباط با سرور" : "Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100dvh",
        width: "100vw",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        position: "relative",
        background:
          "radial-gradient(ellipse 65% 50% at 20% 15%, rgba(75,107,255,0.16), transparent 65%), radial-gradient(ellipse 60% 55% at 80% 85%, rgba(124,58,237,0.18), transparent 65%), var(--bg-void)",
      }}
    >
      <button
        className="secondary-btn"
        style={{ position: "fixed", top: 18, insetInlineEnd: 18, height: 36 }}
        onClick={() => onChangeLang(isFa ? "en" : "fa")}
      >
        <Globe size={15} />
        {isFa ? "English" : "فارسی"}
      </button>

      <div
        className="modal-panel"
        style={{
          maxWidth: 430,
          padding: 28,
          gap: 20,
          background: "var(--bg-surface)",
          border: "1px solid var(--border-strong)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 10 }}>
          <img
            src="/brand/logo.webp"
            alt="Digino"
            style={{
              width: 78,
              height: 78,
              borderRadius: 22,
              boxShadow: "0 16px 40px var(--accent-glow)",
            }}
          />
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em" }}>
            Digino
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>
            {isFa
              ? "ورود و ساخت حساب فوری بدون نیاز به کد تایید پیامکی یا ایمیل"
              : "Instant sign up & login — no SMS or email verification code required"}
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <button
            type="button"
            className={mode === "register" ? "primary-btn" : "secondary-btn"}
            style={{ height: 38 }}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            {isFa ? "ساخت حساب جدید" : "Create Account"}
          </button>
          <button
            type="button"
            className={mode === "login" ? "primary-btn" : "secondary-btn"}
            style={{ height: 38 }}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            {isFa ? "ورود" : "Sign In"}
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
          {mode === "register" && (
            <div style={{ display: "grid", gap: 5 }}>
              <label style={{ fontSize: 12.5, color: "var(--text-secondary)", fontWeight: 600 }}>
                {isFa ? "نام نمایشی" : "Display Name"}
              </label>
              <input
                className="field-input"
                placeholder={isFa ? "مثلاً امیرعباس" : "e.g. Alex"}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                autoFocus
              />
            </div>
          )}

          <div style={{ display: "grid", gap: 5 }}>
            <label style={{ fontSize: 12.5, color: "var(--text-secondary)", fontWeight: 600 }}>
              {isFa ? "نام کاربری (انگلیسی)" : "Username"}
            </label>
            <input
              className="field-input mono"
              dir="ltr"
              placeholder="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus={mode === "login"}
            />
          </div>

          <div style={{ display: "grid", gap: 5 }}>
            <label style={{ fontSize: 12.5, color: "var(--text-secondary)", fontWeight: 600 }}>
              {isFa ? "رمز عبور" : "Password"}
            </label>
            <input
              className="field-input"
              type="password"
              dir="ltr"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <div
              role="alert"
              style={{
                padding: "9px 12px",
                borderRadius: 11,
                background: "rgba(251, 113, 133, 0.12)",
                border: "1px solid rgba(251, 113, 133, 0.35)",
                color: "var(--danger)",
                fontSize: 12.5,
              }}
            >
              {error}
            </div>
          )}

          <button type="submit" className="primary-btn" disabled={loading} style={{ marginTop: 4 }}>
            {loading ? (
              isFa ? "لطفاً صبر کنید..." : "Please wait..."
            ) : mode === "register" ? (
              <>
                <UserCheck size={16} />
                {isFa ? "ساخت فوری حساب بدون کد تایید" : "Create Account Instantly"}
              </>
            ) : (
              <>
                {isFa ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
                {isFa ? "ورود به Digino" : "Sign In"}
              </>
            )}
          </button>
        </form>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: 10,
            borderTop: "1px solid var(--border-subtle)",
            fontSize: 11.5,
            color: "var(--text-muted)",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Lock size={12} /> AES-256-GCM • CyDrive
          </span>
          <span style={{ color: dbConnected ? "var(--success)" : "var(--warning)" }}>
            {dbConnected
              ? isFa
                ? "PostgreSQL متصل"
                : "PostgreSQL Connected"
              : isFa
              ? "DATABASE_URL تنظیم نشده"
              : "DATABASE_URL missing"}
          </span>
        </div>
      </div>
    </div>
  );
}
