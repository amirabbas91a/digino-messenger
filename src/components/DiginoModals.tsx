"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Database,
  EyeOff,
  Gift,
  Globe,
  HardDrive,
  Laptop,
  Mic,
  MicOff,
  Monitor,
  PhoneOff,
  Plus,
  Server,
  Shield,
  Smartphone,
  Sparkles,
  Video,
  VideoOff,
  Volume2,
  X,
} from "lucide-react";
import { DIGI_GIFTS_CATALOG, DIGI_PREMIUM_EMOJIS } from "@/lib/i18n";
import type {
  ChatKind,
  DigiChat,
  DigiStory,
  DigiUser,
  Lang,
  ServerDiagnostics,
  StarTransaction,
  ThemeId,
} from "@/lib/types";

/* ==================== 1. DIGI PREMIUM MODAL ==================== */
export function DigiPremiumModal({
  lang,
  user,
  onClose,
  onUpdateProfile,
  onToast,
}: {
  lang: Lang;
  user: DigiUser;
  onClose: () => void;
  onUpdateProfile: (patch: Partial<DigiUser>) => Promise<void>;
  onToast: (m: string) => void;
}) {
  const isFa = lang === "fa";
  const perks = isFa
    ? [
        ["آپلود فایل تا ۴ گیگابایت و نامحدود با CyDrive", "رمزنگاری AES-256-GCM بدون اشغال فضای دیسک"],
        ["حالت روح اختصاصی (Digi Ghost Mode)", "خواندن پیام‌ها بدون تیک دوم و مخفی‌سازی وضعیت تایپ"],
        ["تبدیل فوری پیام صوتی به متن (Voice-to-Text)", "رونویسی هوشمند پیام‌های صوتی فارسی و انگلیسی"],
        ["ترجمه زنده تمام گفتگوها و کانال‌ها", "ترجمه یک‌کلیک در لحظه برای هر پیام"],
        ["بوست اختصاصی کانال‌ها و استوری‌های ۴۸ ساعته", "نشان کریستالی متحرک کنار نام کاربری شما"],
        ["آیکون اختصاصی اپ با طراحی Nano Banana", "انتخاب میان ۴ لوگوی کریستالی ابسیدین و بنفش‌آبی"],
      ]
    : [
        ["4GB+ Unlimited CyDrive Uploads", "AES-256-GCM encrypted chunked storage"],
        ["Exclusive Digi Ghost Mode", "Read quietly without sending read receipts or typing status"],
        ["Instant Voice-to-Text", "One-tap smart voice note transcription"],
        ["Real-Time Message Translation", "Instant translation inside any chat or channel"],
        ["Digi Boosts & 48h Stories", "Animated crystalline badge next to your handle"],
        ["Nano Banana Custom App Icons", "Switch between 4 obsidian-violet crystal icons"],
      ];

  const appIcons: Array<{ id: DigiUser["customAppIcon"]; label: string; src: string }> = [
    { id: "obsidian", label: "Obsidian D", src: "/brand/logo.webp" },
    { id: "premium", label: "Crystal Star", src: "/brand/premium.webp" },
    { id: "stars", label: "Amethyst", src: "/brand/stars.webp" },
    { id: "cloud", label: "CyDrive", src: "/brand/cloud.webp" },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img
              src="/brand/premium.webp"
              alt="Digi Premium"
              style={{ width: 42, height: 42, borderRadius: 12 }}
            />
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 800 }}>Digi Premium</h2>
              <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {user.isPremium
                  ? isFa
                    ? "اشتراک اختصاصی شما فعال است ✦"
                    : "Your exclusive membership is active ✦"
                  : isFa
                  ? "امکانات ویژه دیجی‌نو را فعال کنید"
                  : "Unlock exclusive Digino capabilities"}
              </p>
            </div>
          </div>
          <button className="icon-circle-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Interactive Controls */}
          <div className="card-tile" style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                  {isFa ? "حالت روح (Digi Ghost Mode)" : "Digi Ghost Mode"}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  {isFa ? "مخفی کردن تیک خوانده‌شدن و وضعیت آنلاین" : "Hide read receipts and typing indicator"}
                </div>
              </div>
              <button
                className={user.ghostMode ? "primary-btn" : "secondary-btn"}
                style={{ height: 34 }}
                onClick={async () => {
                  await onUpdateProfile({ ghostMode: !user.ghostMode });
                  onToast(
                    !user.ghostMode
                      ? isFa
                        ? "حالت روح Digi Ghost فعال شد 👻"
                        : "Digi Ghost Mode enabled"
                      : isFa
                      ? "حالت روح غیرفعال شد"
                      : "Digi Ghost Mode disabled"
                  );
                }}
              >
                <EyeOff size={14} />
                {user.ghostMode ? (isFa ? "فعال" : "ON") : isFa ? "خاموش" : "OFF"}
              </button>
            </div>

            <div>
              <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>
                {isFa ? "نشان اختصاصی کنار نام شما (Custom Emoji Status)" : "Custom Emoji Status"}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {DIGI_PREMIUM_EMOJIS.map((em) => (
                  <button
                    key={em}
                    className={user.premiumEmoji === em ? "primary-btn" : "secondary-btn"}
                    style={{ width: 42, height: 38, padding: 0, fontSize: 16 }}
                    onClick={() => void onUpdateProfile({ premiumEmoji: em })}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>
                {isFa ? "آیکون اختصاصی Digino (طراحی Nano Banana)" : "Nano Banana Custom App Icon"}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                {appIcons.map((ic) => (
                  <button
                    key={ic.id}
                    className="card-tile"
                    style={{
                      padding: 10,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 6,
                      borderColor:
                        user.customAppIcon === ic.id
                          ? "var(--accent-blue)"
                          : "var(--border-subtle)",
                    }}
                    onClick={async () => {
                      await onUpdateProfile({ customAppIcon: ic.id });
                      onToast(isFa ? `آیکون اپ به ${ic.label} تغییر یافت` : `App icon set to ${ic.label}`);
                    }}
                  >
                    <img
                      src={ic.src}
                      alt={ic.label}
                      style={{ width: 44, height: 44, borderRadius: 12 }}
                    />
                    <span style={{ fontSize: 11, fontWeight: 600 }}>{ic.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Perks list */}
          <div style={{ display: "grid", gap: 8 }}>
            {perks.map(([title, desc]) => (
              <div
                key={title}
                className="card-tile"
                style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 14px" }}
              >
                <Sparkles size={18} style={{ color: "#a78bfa", flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>{title}</div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 2. DIGI STARS & GIFTS MODAL ==================== */
export function DigiStarsModal({
  lang,
  user,
  activeChat,
  transactions,
  onClose,
  onTopUp,
  onSendGift,
}: {
  lang: Lang;
  user: DigiUser;
  activeChat: DigiChat | null;
  transactions: StarTransaction[];
  onClose: () => void;
  onTopUp: (amount: number) => Promise<void>;
  onSendGift: (gift: {
    giftId: string;
    title: string;
    starsCost: number;
    icon: string;
    note: string;
    rarity: "Legendary" | "Obsidian" | "Mythic" | "Cosmic";
  }) => Promise<void>;
}) {
  const isFa = lang === "fa";
  const [note, setNote] = useState(
    isFa ? "هدیه اختصاصی از دیجی‌نو ✦" : "Exclusive Digino collectible gift ✦"
  );
  const [sendingId, setSendingId] = useState<string | null>(null);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img
              src="/brand/stars.webp"
              alt="Digi Stars"
              style={{ width: 42, height: 42, borderRadius: 12 }}
            />
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 800 }}>Digi Stars & Digi Gifts</h2>
              <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {isFa
                  ? `موجودی فعلی: ${user.starsBalance.toLocaleString("fa-IR")} ستاره`
                  : `Balance: ${user.starsBalance.toLocaleString("en-US")} Digi Stars`}
              </p>
            </div>
          </div>
          <button className="icon-circle-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Quick Top-Up */}
          <div className="card-tile" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                {isFa ? "موجودی کیف‌پول Digi Stars" : "Digi Stars Balance"}
              </div>
              <div style={{ fontSize: 26, fontWeight: 800, color: "#c4b5fd" }}>
                ✦ {user.starsBalance.toLocaleString("en-US")}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {[500, 1500, 5000].map((amt) => (
                <button
                  key={amt}
                  className="secondary-btn"
                  onClick={() => void onTopUp(amt)}
                >
                  +{amt} ★
                </button>
              ))}
            </div>
          </div>

          {/* Collectible Digi Gifts */}
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>
              {isFa
                ? `ارسال هدیه کلکسیونی Digi Gift به «${activeChat?.title || "چت فعلی"}»`
                : `Send Collectible Digi Gift to ${activeChat?.title || "Active Chat"}`}
            </div>
            <input
              className="field-input"
              style={{ marginBottom: 12 }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={isFa ? "متن یادداشت روی هدیه..." : "Gift note..."}
            />

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: 10 }}>
              {DIGI_GIFTS_CATALOG.map((g) => (
                <div
                  key={g.giftId}
                  className="card-tile"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    textAlign: "center",
                    gap: 8,
                    padding: 12,
                  }}
                >
                  <span className="rarity-tag">{g.rarity}</span>
                  <img
                    src={g.icon}
                    alt={g.titleEn}
                    style={{ width: 64, height: 64, borderRadius: 15 }}
                  />
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                    {isFa ? g.titleFa : g.titleEn}
                  </div>
                  <button
                    className="primary-btn"
                    style={{ width: "100%", height: 34, fontSize: 12 }}
                    disabled={sendingId === g.giftId || !activeChat}
                    onClick={async () => {
                      setSendingId(g.giftId);
                      try {
                        await onSendGift({
                          giftId: g.giftId,
                          title: isFa ? g.titleFa : g.titleEn,
                          starsCost: g.starsCost,
                          icon: g.icon,
                          note,
                          rarity: g.rarity,
                        });
                        onClose();
                      } finally {
                        setSendingId(null);
                      }
                    }}
                  >
                    <Gift size={13} />
                    {g.starsCost} ★
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Transactions */}
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 8 }}>
              {isFa ? "تاریخچه تراکنش‌های Digi Stars" : "Recent Transactions"}
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              {transactions.slice(0, 6).map((tx) => (
                <div
                  key={tx.id}
                  className="card-tile"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    fontSize: 12.5,
                  }}
                >
                  <span>{tx.title}</span>
                  <span
                    className="mono"
                    style={{
                      fontWeight: 700,
                      color: tx.amount >= 0 ? "var(--success)" : "#c4b5fd",
                    }}
                  >
                    {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} ★
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 3. DIGI STORIES VIEWER & CREATOR ==================== */
export function DigiStoriesModal({
  lang,
  stories,
  initialIndex,
  createMode,
  onClose,
  onCreateStory,
}: {
  lang: Lang;
  stories: DigiStory[];
  initialIndex: number;
  createMode: boolean;
  onClose: () => void;
  onCreateStory: (data: {
    caption: string;
    gradient: string;
    mediaEmoji: string;
    expiresHours: number;
  }) => Promise<void>;
}) {
  const isFa = lang === "fa";
  const [idx, setIdx] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [caption, setCaption] = useState("");
  const [emoji, setEmoji] = useState("✦");
  const [expiresHours, setExpiresHours] = useState(24);
  const [gradientIdx, setGradientIdx] = useState(0);

  const gradients = [
    "linear-gradient(150deg, #090A16 0%, #1E1B4B 48%, #5B21B6 100%)",
    "linear-gradient(150deg, #050A18 0%, #1D4ED8 52%, #6D28D9 100%)",
    "linear-gradient(150deg, #07070D 0%, #3B0764 52%, #4B6BFF 100%)",
    "linear-gradient(150deg, #000000 0%, #1E1B4B 55%, #312E81 100%)",
  ];

  useEffect(() => {
    if (createMode) return;
    setProgress(0);
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          if (idx + 1 < stories.length) {
            setIdx((i) => i + 1);
            return 0;
          }
          return 100;
        }
        return p + 3.5;
      });
    }, 180);
    return () => clearInterval(timer);
  }, [idx, createMode, stories.length]);

  if (createMode) {
    return (
      <div className="modal-backdrop" onClick={onClose}>
        <div className="modal-panel" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <img src="/brand/stories.webp" alt="Digi Stories" style={{ width: 38, height: 38, borderRadius: 10 }} />
              <h2 style={{ fontSize: 16, fontWeight: 800 }}>
                {isFa ? "انتشار Digi Story جدید" : "Publish New Digi Story"}
              </h2>
            </div>
            <button className="icon-circle-btn" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
          <div className="modal-body">
            <div
              style={{
                height: 200,
                borderRadius: 18,
                background: gradients[gradientIdx],
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: 20,
                textAlign: "center",
                gap: 10,
                border: "1px solid rgba(167,139,250,0.3)",
              }}
            >
              <span style={{ fontSize: 40 }}>{emoji}</span>
              <div style={{ fontSize: 15, fontWeight: 600, color: "#fff" }}>
                {caption || (isFa ? "پیش‌نمایش استوری دیجی شما..." : "Your Digi Story preview...")}
              </div>
            </div>

            <input
              className="field-input"
              placeholder={isFa ? "متن استوری خود را بنویسید..." : "Write your story caption..."}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />

            <div style={{ display: "flex", gap: 8, justifyContent: "space-between", flexWrap: "wrap" }}>
              <div style={{ display: "flex", gap: 6 }}>
                {gradients.map((g, i) => (
                  <button
                    key={g}
                    onClick={() => setGradientIdx(i)}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 10,
                      background: g,
                      border: i === gradientIdx ? "2px solid #fff" : "1px solid var(--border-strong)",
                    }}
                  />
                ))}
              </div>
              <div style={{ display: "flex", gap: 5 }}>
                {["✦", "⚡", "🔥", "💎", "🚀"].map((em) => (
                  <button
                    key={em}
                    className={emoji === em ? "primary-btn" : "secondary-btn"}
                    style={{ width: 34, height: 34, padding: 0 }}
                    onClick={() => setEmoji(em)}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                {isFa ? "زمان ماندگاری (ویژه Digi Premium تا ۴۸ ساعت):" : "Expiration (Digi Premium up to 48h):"}
              </span>
              <div style={{ display: "flex", gap: 6 }}>
                {[6, 12, 24, 48].map((h) => (
                  <button
                    key={h}
                    className={expiresHours === h ? "primary-btn" : "secondary-btn"}
                    style={{ height: 30, padding: "0 10px", fontSize: 12 }}
                    onClick={() => setExpiresHours(h)}
                  >
                    {h}h
                  </button>
                ))}
              </div>
            </div>

            <button
              className="primary-btn"
              disabled={!caption.trim()}
              onClick={async () => {
                await onCreateStory({
                  caption: caption.trim(),
                  gradient: gradients[gradientIdx],
                  mediaEmoji: emoji,
                  expiresHours,
                });
                onClose();
              }}
            >
              <Plus size={16} />
              {isFa ? "انتشار Digi Story" : "Publish Digi Story"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const story = stories[idx] || stories[0];
  if (!story) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="story-viewer-card"
        style={{ background: story.gradient }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "grid", gap: 12 }}>
          <div className="story-progress-row">
            {stories.map((s, i) => (
              <div key={s.id} className="story-progress-bar">
                <div
                  className="story-progress-fill"
                  style={{
                    width: i < idx ? "100%" : i === idx ? `${progress}%` : "0%",
                  }}
                />
              </div>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div className="avatar-circle sm" style={{ background: story.authorColor }}>
                {story.authorInitials}
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>
                  {story.authorName} {story.authorPremium && "✦"}
                </div>
                <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.72)" }}>
                  {story.authorHandle} • {story.views.toLocaleString("en-US")} {isFa ? "بازدید" : "views"}
                </div>
              </div>
            </div>
            <button className="icon-circle-btn" style={{ color: "#fff" }} onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 18,
            padding: "0 12px",
          }}
        >
          {story.imageUrl ? (
            <img
              src={story.imageUrl}
              alt={story.authorName}
              style={{
                width: 144,
                height: 144,
                borderRadius: 30,
                boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
              }}
            />
          ) : (
            <div style={{ fontSize: 64 }}>{story.mediaEmoji || "✦"}</div>
          )}
          <p style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.7, color: "#fff" }}>
            {story.caption}
          </p>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          <button
            className="secondary-btn"
            style={{ flex: 1, background: "rgba(0,0,0,0.35)", color: "#fff" }}
            disabled={idx === 0}
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
          >
            {isFa ? "قبلی" : "Prev"}
          </button>
          <button
            className="primary-btn"
            style={{ flex: 1 }}
            onClick={() => {
              if (idx + 1 < stories.length) setIdx((i) => i + 1);
              else onClose();
            }}
          >
            {idx + 1 < stories.length ? (isFa ? "بعدی" : "Next") : isFa ? "بستن" : "Done"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==================== 4. DIGI CALLS OVERLAY ==================== */
export function DigiCallModal({
  lang,
  chat,
  videoInitial,
  onClose,
}: {
  lang: Lang;
  chat: DigiChat;
  videoInitial: boolean;
  onClose: () => void;
}) {
  const isFa = lang === "fa";
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [videoOn, setVideoOn] = useState(videoInitial);

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        style={{
          maxWidth: 420,
          background: "linear-gradient(160deg, #07070D 0%, #151435 55%, #2E1065 100%)",
          padding: 28,
          alignItems: "center",
          textAlign: "center",
          gap: 18,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pill-badge">
          <Shield size={12} /> E2EE Key: 🛡 ⚡ ✦ 💎
        </div>

        <div style={{ position: "relative", width: 108, height: 108, margin: "10px 0" }}>
          <div className="call-pulse-ring" />
          <img
            src="/brand/calls.webp"
            alt="Digi Call"
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "50%",
              objectFit: "cover",
              border: "3px solid rgba(167,139,250,0.65)",
            }}
          />
        </div>

        <div>
          <h2 style={{ fontSize: 21, fontWeight: 800 }}>{chat.title}</h2>
          <p className="mono" style={{ fontSize: 13.5, color: "#c4b5fd", marginTop: 4 }}>
            {seconds < 2
              ? isFa
                ? "در حال برقراری تماس امن Digi Call..."
                : "Connecting encrypted Digi Call..."
              : `${videoOn ? "HD Video" : "Voice"} • ${mm}:${ss}`}
          </p>
        </div>

        <div style={{ display: "flex", gap: 14, marginTop: 14 }}>
          <button
            className="secondary-btn"
            style={{ width: 52, height: 52, borderRadius: "50%", padding: 0 }}
            onClick={() => setMuted((v) => !v)}
          >
            {muted ? <MicOff size={20} /> : <Mic size={20} />}
          </button>
          <button
            className="secondary-btn"
            style={{ width: 52, height: 52, borderRadius: "50%", padding: 0 }}
            onClick={() => setVideoOn((v) => !v)}
          >
            {videoOn ? <Video size={20} /> : <VideoOff size={20} />}
          </button>
          <button
            className="secondary-btn"
            style={{ width: 52, height: 52, borderRadius: "50%", padding: 0 }}
          >
            <Volume2 size={20} />
          </button>
          <button
            style={{
              width: 56,
              height: 52,
              borderRadius: "50%",
              background: "#ef4444",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 8px 24px rgba(239,68,68,0.45)",
            }}
            onClick={onClose}
          >
            <PhoneOff size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==================== 5. NATIVE APPS & CUSTOM SERVER HUB ==================== */
export function DigiAppsServerModal({
  lang,
  diagnostics,
  onClose,
  onToast,
}: {
  lang: Lang;
  diagnostics: ServerDiagnostics | null;
  onClose: () => void;
  onToast: (m: string) => void;
}) {
  const isFa = lang === "fa";
  const [copied, setCopied] = useState(false);

  const dockerCmd =
    "git clone https://github.com/amirabbas91a/digino-messenger && cd digino-messenger/digino-server && ./scripts/generate-keys.sh && docker compose up -d";

  const clients = [
    {
      name: "Digino Android",
      base: "Telegram-Android",
      icon: <Smartphone size={20} />,
      repo: "https://github.com/amirabbas91a/digino-android",
      descFa: "پچ‌شده با سرور اختصاصی MTProto، تم مشکی-بنفش‌آبی، لوگوهای Nano Banana و بیلد خودکار APK",
      descEn: "Patched for custom MTProto server, Obsidian Violet theme, Nano Banana icons & CI APK build",
    },
    {
      name: "Digino macOS",
      base: "telegram-macos (Swift)",
      icon: <Laptop size={20} />,
      repo: "https://github.com/amirabbas91a/digino-macos",
      descFa: "ریبرند کامل نسخه Swift مک با تم Obsidian، برندینگ Digi و اتصال به سرور اختصاصی",
      descEn: "Rebranded native Swift macOS client with Obsidian palette, Digi branding & custom server config",
    },
    {
      name: "Digino Windows",
      base: "Unigram (WinUI)",
      icon: <Monitor size={20} />,
      repo: "https://github.com/amirabbas91a/digino-windows",
      descFa: "ریبرند کامل Unigram ویندوز با پالت مشکی-بنفش‌آبی، آیکون‌های Nano Banana و سرور اختصاصی",
      descEn: "Rebranded Windows Unigram client with custom server config, Obsidian theme & Nano Banana assets",
    },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img src="/brand/logo.webp" alt="Digino" style={{ width: 42, height: 42, borderRadius: 12 }} />
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 800 }}>
                {isFa ? "اپلیکیشن‌های بومی و سرور اختصاصی Digino" : "Digino Native Apps & Self-Hosted Server"}
              </h2>
              <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {isFa
                  ? "اتصال کامل Android، macOS، Windows (Unigram) و Web به سرور خودتان"
                  : "Connect Android, macOS, Windows (Unigram) & Web to your own infrastructure"}
              </p>
            </div>
          </div>
          <button className="icon-circle-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Live Diagnostics */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
            <div className="card-tile">
              <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: "var(--text-secondary)" }}>
                <Database size={14} /> PostgreSQL
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, marginTop: 5, color: diagnostics?.databaseConnected ? "var(--success)" : "#c4b5fd" }}>
                {diagnostics?.databaseConnected
                  ? isFa
                    ? "متصل و فعال"
                    : "Connected"
                  : isFa
                  ? "آماده اتصال (حالت دمو زنده)"
                  : "Ready (Live Demo Mode)"}
              </div>
            </div>
            <div className="card-tile">
              <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: "var(--text-secondary)" }}>
                <HardDrive size={14} /> CyDrive Storage
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, marginTop: 5, color: diagnostics?.cydriveConfigured ? "var(--success)" : "#c4b5fd" }}>
                {diagnostics?.cydriveConfigured
                  ? isFa
                    ? "پل تلگرام فعال"
                    : "Telegram Bridge Active"
                  : isFa
                  ? "AES-256 Hybrid Vault"
                  : "AES-256 Hybrid Vault"}
              </div>
            </div>
            <div className="card-tile">
              <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: "var(--text-secondary)" }}>
                <Server size={14} /> Custom MTProto DC
              </div>
              <div className="mono" style={{ fontSize: 12.5, fontWeight: 700, marginTop: 5, color: "#93c5fd" }}>
                {diagnostics?.mtprotoHost || "mtproto.digino.app"}:{diagnostics?.mtprotoPort || 443}
              </div>
            </div>
          </div>

          {/* Native Client Repos */}
          <div style={{ display: "grid", gap: 10 }}>
            {clients.map((c) => (
              <div
                key={c.name}
                className="card-tile"
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 220 }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      background: "var(--accent-gradient)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#fff",
                      flexShrink: 0,
                    }}
                  >
                    {c.icon}
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>
                      {c.name}{" "}
                      <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 500 }}>
                        ({c.base})
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                      {isFa ? c.descFa : c.descEn}
                    </div>
                  </div>
                </div>
                <a
                  href={c.repo}
                  target="_blank"
                  rel="noreferrer"
                  className="secondary-btn"
                  style={{ textDecoration: "none", height: 34 }}
                >
                  <Globe size={14} /> GitHub
                </a>
              </div>
            ))}
          </div>

          {/* Self-Host MTProto One-liner */}
          <div className="card-tile" style={{ display: "grid", gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>
              {isFa
                ? "راه‌اندازی سرور MTProto اختصاصی خودتان با یک دستور (Teamgram + CyDrive + Postgres)"
                : "Launch Your Own Custom MTProto Server in 1 Command (Teamgram + CyDrive + Postgres)"}
            </div>
            <pre
              className="mono"
              dir="ltr"
              style={{
                background: "var(--bg-void)",
                padding: "11px 13px",
                borderRadius: 12,
                fontSize: 11.5,
                overflowX: "auto",
                color: "#a5b4fc",
                border: "1px solid var(--border-subtle)",
              }}
            >
              {dockerCmd}
            </pre>
            <button
              className="secondary-btn"
              style={{ justifySelf: "start", height: 34 }}
              onClick={() => {
                void navigator.clipboard.writeText(dockerCmd);
                setCopied(true);
                onToast(isFa ? "دستور راه‌اندازی سرور کپی شد!" : "Server setup command copied!");
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? (isFa ? "کپی شد" : "Copied") : isFa ? "کپی دستور Docker" : "Copy Docker Command"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 6. SETTINGS, THEMES, AUTH & NEW CHAT MODAL ==================== */
export function DigiSettingsAuthModal({
  lang,
  theme,
  user,
  authenticated,
  initialTab,
  onClose,
  onChangeTheme,
  onChangeLang,
  onAuthChange,
  onCreateChat,
  onToast,
}: {
  lang: Lang;
  theme: ThemeId;
  user: DigiUser;
  authenticated: boolean;
  initialTab: "settings" | "auth" | "new-chat";
  onClose: () => void;
  onChangeTheme: (t: ThemeId) => void;
  onChangeLang: (l: Lang) => void;
  onAuthChange: () => Promise<void>;
  onCreateChat: (data: { title: string; kind: ChatKind; description: string }) => Promise<void>;
  onToast: (m: string) => void;
}) {
  const isFa = lang === "fa";
  const [tab, setTab] = useState(initialTab);

  // Auth fields
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [authErr, setAuthErr] = useState("");

  // New chat fields
  const [chatTitle, setChatTitle] = useState("");
  const [chatKind, setChatKind] = useState<ChatKind>("group");
  const [chatDesc, setChatDesc] = useState("");

  const themes: Array<{ id: ThemeId; name: string; swatch: string }> = [
    { id: "obsidian-violet", name: isFa ? "ابسیدین بنفش‌آبی (پیش‌فرض)" : "Obsidian Violet (Default)", swatch: "linear-gradient(135deg, #07070D, #4B6BFF, #7C3AED)" },
    { id: "amoled-void", name: isFa ? "مشکی خالص AMOLED" : "AMOLED Void Black", swatch: "linear-gradient(135deg, #000000, #3B4CFF, #8B5CF6)" },
    { id: "sapphire-midnight", name: isFa ? "یاقوت کبود نیمه‌شب" : "Sapphire Midnight", swatch: "linear-gradient(135deg, #050A18, #2563EB, #6366F1)" },
    { id: "amethyst-mist", name: isFa ? "آمیتیست روشن لوکس" : "Amethyst Mist Light", swatch: "linear-gradient(135deg, #F1F2FB, #4B6BFF, #7C3AED)" },
  ];

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthErr("");
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: authMode,
        username,
        displayName,
        password,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setAuthErr(json.error || "Error");
      return;
    }
    await onAuthChange();
    onToast(authMode === "register" ? (isFa ? "حساب Digino شما ساخته شد ✦" : "Digino account created ✦") : isFa ? "خوش آمدید!" : "Welcome back!");
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: "flex", gap: 6 }}>
            <button
              className={tab === "settings" ? "primary-btn" : "secondary-btn"}
              style={{ height: 34, padding: "0 12px", fontSize: 12.5 }}
              onClick={() => setTab("settings")}
            >
              {isFa ? "تنظیمات و تم" : "Appearance"}
            </button>
            <button
              className={tab === "new-chat" ? "primary-btn" : "secondary-btn"}
              style={{ height: 34, padding: "0 12px", fontSize: 12.5 }}
              onClick={() => setTab("new-chat")}
            >
              {isFa ? "ساخت گفتگو/کانال" : "New Chat"}
            </button>
            <button
              className={tab === "auth" ? "primary-btn" : "secondary-btn"}
              style={{ height: 34, padding: "0 12px", fontSize: 12.5 }}
              onClick={() => setTab("auth")}
            >
              {isFa ? "حساب کاربری" : "Account"}
            </button>
          </div>
          <button className="icon-circle-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {tab === "settings" && (
            <>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                  {isFa ? "پالت رنگی لوکس Digino" : "Digino Luxury Theme"}
                </div>
                <div style={{ display: "grid", gap: 8 }}>
                  {themes.map((t) => (
                    <button
                      key={t.id}
                      className="card-tile"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        borderColor: theme === t.id ? "var(--accent-blue)" : "var(--border-subtle)",
                      }}
                      onClick={() => onChangeTheme(t.id)}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 9,
                            background: t.swatch,
                            border: "1px solid rgba(255,255,255,0.2)",
                          }}
                        />
                        <span style={{ fontSize: 13.5, fontWeight: 600 }}>{t.name}</span>
                      </div>
                      {theme === t.id && <Check size={16} style={{ color: "var(--accent-bright)" }} />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="card-tile" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 13.5, fontWeight: 700 }}>
                  {isFa ? "زبان رابط کاربری" : "Interface Language"}
                </span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    className={lang === "fa" ? "primary-btn" : "secondary-btn"}
                    style={{ height: 34 }}
                    onClick={() => onChangeLang("fa")}
                  >
                    فارسی (RTL)
                  </button>
                  <button
                    className={lang === "en" ? "primary-btn" : "secondary-btn"}
                    style={{ height: 34 }}
                    onClick={() => onChangeLang("en")}
                  >
                    English (LTR)
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === "new-chat" && (
            <form
              style={{ display: "grid", gap: 12 }}
              onSubmit={async (e) => {
                e.preventDefault();
                if (!chatTitle.trim()) return;
                await onCreateChat({ title: chatTitle, kind: chatKind, description: chatDesc });
                onClose();
              }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
                {(
                  [
                    ["dm", isFa ? "شخصی" : "Direct"],
                    ["group", isFa ? "گروه دیجی" : "Digi Group"],
                    ["channel", isFa ? "کانال دیجی" : "Digi Channel"],
                    ["secret", isFa ? "محرمانه E2EE" : "Digi Secret"],
                  ] as Array<[ChatKind, string]>
                ).map(([k, lbl]) => (
                  <button
                    type="button"
                    key={k}
                    className={chatKind === k ? "primary-btn" : "secondary-btn"}
                    style={{ height: 36, fontSize: 12 }}
                    onClick={() => setChatKind(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <input
                className="field-input"
                placeholder={isFa ? "نام گفتگو، گروه یا کانال..." : "Chat, group or channel title..."}
                value={chatTitle}
                onChange={(e) => setChatTitle(e.target.value)}
                required
              />
              <input
                className="field-input"
                placeholder={isFa ? "توضیحات (اختیاری)" : "Description (optional)"}
                value={chatDesc}
                onChange={(e) => setChatDesc(e.target.value)}
              />
              <button type="submit" className="primary-btn">
                <Plus size={16} />
                {isFa ? "ساخت و باز کردن گفتگو" : "Create & Open Chat"}
              </button>
            </form>
          )}

          {tab === "auth" && (
            <div style={{ display: "grid", gap: 14 }}>
              <div className="card-tile" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>
                    {user.displayName} {user.premiumEmoji}
                  </div>
                  <div className="mono" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                    @{user.username} {authenticated ? "• Signed In" : "• Instant Session"}
                  </div>
                </div>
                {authenticated && (
                  <button
                    className="secondary-btn"
                    onClick={async () => {
                      await fetch("/api/auth", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "logout" }),
                      });
                      await onAuthChange();
                      onToast(isFa ? "از حساب خارج شدید" : "Logged out");
                    }}
                  >
                    {isFa ? "خروج" : "Logout"}
                  </button>
                )}
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className={authMode === "register" ? "primary-btn" : "secondary-btn"}
                  style={{ flex: 1, height: 36 }}
                  onClick={() => setAuthMode("register")}
                >
                  {isFa ? "ثبت‌نام اکانت جدید" : "Register Account"}
                </button>
                <button
                  className={authMode === "login" ? "primary-btn" : "secondary-btn"}
                  style={{ flex: 1, height: 36 }}
                  onClick={() => setAuthMode("login")}
                >
                  {isFa ? "ورود با نام کاربری" : "Sign In"}
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} style={{ display: "grid", gap: 10 }}>
                {authMode === "register" && (
                  <input
                    className="field-input"
                    placeholder={isFa ? "نام نمایشی (مثلاً امیرعباس)" : "Display name"}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                  />
                )}
                <input
                  className="field-input mono"
                  placeholder="username (e.g. digino_founder)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
                <input
                  className="field-input"
                  type="password"
                  placeholder={isFa ? "رمز عبور" : "Password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                {authErr && <div style={{ fontSize: 12.5, color: "var(--danger)" }}>{authErr}</div>}
                <button type="submit" className="primary-btn">
                  {authMode === "register"
                    ? isFa
                      ? "ساخت اکانت اختصاصی Digino"
                      : "Create Digino Account"
                    : isFa
                    ? "ورود به Digino"
                    : "Sign In to Digino"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
