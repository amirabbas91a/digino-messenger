"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Database,
  EyeOff,
  Globe,
  HardDrive,
  Laptop,
  Lock,
  LogOut,
  Megaphone,
  MessageSquare,
  Monitor,
  Plus,
  Search,
  Server,
  Smartphone,
  Users,
  X,
} from "lucide-react";
import { DIGI_PREMIUM_EMOJIS } from "@/lib/i18n";
import type {
  ChatKind,
  DigiChat,
  DigiStory,
  DigiUser,
  Lang,
  ServerDiagnostics,
  ThemeId,
} from "@/lib/types";

/* ==================== 1. REAL DIRECTORY, NEW DM / SECRET / GROUP / CHANNEL ==================== */
export function NewChatDirectoryModal({
  lang,
  onClose,
  onOpenChat,
  onToast,
}: {
  lang: Lang;
  onClose: () => void;
  onOpenChat: (chat: DigiChat) => Promise<void>;
  onToast: (m: string) => void;
}) {
  const isFa = lang === "fa";
  const [tab, setTab] = useState<"find" | "create">("find");
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<DigiUser[]>([]);
  const [channels, setChannels] = useState<
    Array<{
      id: string;
      kind: ChatKind;
      title: string;
      handle: string;
      description: string;
      membersCount: number;
      avatarColor: string;
      avatarInitials: string;
    }>
  >([]);
  const [searching, setSearching] = useState(false);

  // Create group/channel state
  const [kind, setKind] = useState<"group" | "channel">("group");
  const [title, setTitle] = useState("");
  const [handle, setHandle] = useState("");
  const [description, setDescription] = useState("");
  const [membersRaw, setMembersRaw] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (tab !== "find") return;
    let cancelled = false;
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`);
        if (!res.ok || cancelled) return;
        const json = await res.json();
        setUsers(json.users || []);
        setChannels(json.channels || []);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, tab]);

  async function startDirect(targetUserId: string, chatKind: "dm" | "secret") {
    const res = await fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: chatKind, targetUserId }),
    });
    if (res.ok) {
      const json = (await res.json()) as { chat: DigiChat };
      await onOpenChat(json.chat);
      onClose();
    }
  }

  async function joinPublic(chatId: string) {
    const res = await fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "join", chatId }),
    });
    if (res.ok) {
      const json = (await res.json()) as { chat: DigiChat };
      await onOpenChat(json.chat);
      onToast(isFa ? "عضویت انجام شد" : "Joined");
      onClose();
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const memberUsernames = membersRaw
      .split(/[,\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create",
        title,
        kind,
        handle: handle.trim() || undefined,
        description,
        isPublic,
        memberUsernames,
      }),
    });
    const json = (await res.json()) as { chat?: DigiChat; error?: string };
    if (!res.ok || !json.chat) {
      setErr(json.error || "Error");
      return;
    }
    await onOpenChat(json.chat);
    onToast(isFa ? `«${json.chat.title}» ساخته شد` : `Created ${json.chat.title}`);
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className={tab === "find" ? "primary-btn" : "secondary-btn"}
              style={{ height: 34, padding: "0 14px", fontSize: 12.5 }}
              onClick={() => setTab("find")}
            >
              <Search size={14} /> {isFa ? "یافتن کاربر یا کانال" : "Find People & Channels"}
            </button>
            <button
              className={tab === "create" ? "primary-btn" : "secondary-btn"}
              style={{ height: 34, padding: "0 14px", fontSize: 12.5 }}
              onClick={() => setTab("create")}
            >
              <Plus size={14} /> {isFa ? "ساخت گروه / کانال" : "New Group / Channel"}
            </button>
          </div>
          <button className="icon-circle-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {tab === "find" ? (
            <>
              <div className="search-pill">
                <Search size={16} style={{ color: "var(--text-muted)" }} />
                <input
                  placeholder={isFa ? "نام کاربری (@username) یا نام کانال را وارد کنید..." : "Search @username or public channel..."}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoFocus
                />
              </div>

              {searching && (
                <div style={{ fontSize: 12.5, color: "var(--text-muted)", textAlign: "center" }}>
                  {isFa ? "در حال جستجو..." : "Searching..."}
                </div>
              )}

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 8 }}>
                  {isFa ? "کاربران ثبت‌نام‌شده در Digino" : "Registered Digino Users"}
                </div>
                {users.length === 0 ? (
                  <div className="card-tile" style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                    {isFa
                      ? "هنوز کاربر دیگری با این مشخصات ثبت‌نام نکرده است. لینک سایت را برای دوستانتان بفرستید تا بدون کد تایید عضو شوند."
                      : "No other users matched yet. Share your Digino URL so people can sign up instantly."}
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {users.map((u) => (
                      <div
                        key={u.id}
                        className="card-tile"
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                          <div className="avatar-circle sm" style={{ background: u.avatarColor }}>
                            {u.avatarInitials}
                            {u.online && <span className="online-dot" />}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                              {u.displayName} {u.isPremium ? u.premiumEmoji : ""}
                            </div>
                            <div className="mono" style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
                              @{u.username}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            className="primary-btn"
                            style={{ height: 32, padding: "0 12px", fontSize: 12 }}
                            onClick={() => void startDirect(u.id, "dm")}
                          >
                            <MessageSquare size={13} /> {isFa ? "گفتگو" : "Message"}
                          </button>
                          <button
                            className="secondary-btn"
                            style={{ height: 32, padding: "0 10px", fontSize: 12 }}
                            title={isFa ? "گفتگوی محرمانه E2EE" : "Secret Chat"}
                            onClick={() => void startDirect(u.id, "secret")}
                          >
                            <Lock size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {channels.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 8 }}>
                    {isFa ? "گروه‌ها و کانال‌های عمومی" : "Public Groups & Channels"}
                  </div>
                  <div style={{ display: "grid", gap: 8 }}>
                    {channels.map((ch) => (
                      <div
                        key={ch.id}
                        className="card-tile"
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div className="avatar-circle sm" style={{ background: ch.avatarColor }}>
                            {ch.avatarInitials}
                          </div>
                          <div>
                            <div style={{ fontSize: 13.5, fontWeight: 700 }}>{ch.title}</div>
                            <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
                              {ch.handle} • {ch.membersCount} {isFa ? "عضو" : "members"}
                            </div>
                          </div>
                        </div>
                        <button
                          className="secondary-btn"
                          style={{ height: 32, fontSize: 12 }}
                          onClick={() => void joinPublic(ch.id)}
                        >
                          {isFa ? "عضویت" : "Join"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <form onSubmit={handleCreate} style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button
                  type="button"
                  className={kind === "group" ? "primary-btn" : "secondary-btn"}
                  style={{ height: 38 }}
                  onClick={() => setKind("group")}
                >
                  <Users size={15} /> {isFa ? "گروه دیجی" : "Digi Group"}
                </button>
                <button
                  type="button"
                  className={kind === "channel" ? "primary-btn" : "secondary-btn"}
                  style={{ height: 38 }}
                  onClick={() => setKind("channel")}
                >
                  <Megaphone size={15} /> {isFa ? "کانال دیجی" : "Digi Channel"}
                </button>
              </div>

              <input
                className="field-input"
                placeholder={isFa ? "نام گروه یا کانال..." : "Group or channel name..."}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <input
                className="field-input mono"
                dir="ltr"
                placeholder="@public_handle (optional)"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
              />
              <input
                className="field-input"
                placeholder={isFa ? "توضیحات (اختیاری)" : "Description (optional)"}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <input
                className="field-input mono"
                dir="ltr"
                placeholder={isFa ? "افزودن اعضا با نام کاربری (اختیاری): @ali @reza" : "Add members by @username (optional)"}
                value={membersRaw}
                onChange={(e) => setMembersRaw(e.target.value)}
              />

              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                />
                {isFa ? "عمومی (قابل جستجو و عضویت برای همه کاربران)" : "Public (searchable and joinable)"}
              </label>

              {err && <div style={{ fontSize: 12.5, color: "var(--danger)" }}>{err}</div>}
              <button type="submit" className="primary-btn">
                <Plus size={16} /> {isFa ? "ساخت" : "Create"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== 2. DIGI PREMIUM SETTINGS MODAL ==================== */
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
  const appIcons: Array<{ id: DigiUser["customAppIcon"]; label: string; src: string }> = [
    { id: "obsidian", label: "Obsidian D", src: "/brand/logo.webp" },
    { id: "premium", label: "Crystal Star", src: "/brand/premium.webp" },
    { id: "stars", label: "Amethyst", src: "/brand/stars.webp" },
    { id: "cloud", label: "CyDrive", src: "/brand/cloud.webp" },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img src="/brand/premium.webp" alt="Digi Premium" style={{ width: 40, height: 40, borderRadius: 11 }} />
            <div>
              <h2 style={{ fontSize: 16.5, fontWeight: 800 }}>Digi Premium</h2>
              <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {isFa ? "تنظیمات اختصاصی حریم خصوصی و ظاهر کاربری" : "Exclusive privacy & identity controls"}
              </p>
            </div>
          </div>
          <button className="icon-circle-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="card-tile" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                {isFa ? "حالت روح (Digi Ghost Mode)" : "Digi Ghost Mode"}
              </div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {isFa
                  ? "پیام‌ها بدون ارسال تیک خوانده‌شدن و وضعیت «در حال نوشتن» باز می‌شوند"
                  : "Suppresses read receipts and typing indicators across all chats"}
              </div>
            </div>
            <button
              className={user.ghostMode ? "primary-btn" : "secondary-btn"}
              style={{ height: 34 }}
              onClick={async () => {
                await onUpdateProfile({ ghostMode: !user.ghostMode });
                onToast(!user.ghostMode ? (isFa ? "حالت روح فعال شد" : "Ghost Mode enabled") : isFa ? "حالت روح خاموش شد" : "Ghost Mode disabled");
              }}
            >
              <EyeOff size={14} />
              {user.ghostMode ? (isFa ? "فعال" : "ON") : isFa ? "خاموش" : "OFF"}
            </button>
          </div>

          <div className="card-tile" style={{ display: "grid", gap: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>
              {isFa ? "نشان کنار نام کاربری" : "Profile Status Badge"}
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

          <div className="card-tile" style={{ display: "grid", gap: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>
              {isFa ? "آیکون اختصاصی Digino" : "Custom App Icon"}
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
                    borderColor: user.customAppIcon === ic.id ? "var(--accent-blue)" : "var(--border-subtle)",
                  }}
                  onClick={async () => {
                    await onUpdateProfile({ customAppIcon: ic.id });
                    onToast(isFa ? `آیکون به ${ic.label} تغییر یافت` : `Icon updated to ${ic.label}`);
                  }}
                >
                  <img src={ic.src} alt={ic.label} style={{ width: 44, height: 44, borderRadius: 12 }} />
                  <span style={{ fontSize: 11, fontWeight: 600 }}>{ic.label}</span>
                </button>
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
        <div className="modal-panel" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <img src="/brand/stories.webp" alt="Digi Stories" style={{ width: 34, height: 34, borderRadius: 9 }} />
              <h2 style={{ fontSize: 16, fontWeight: 800 }}>
                {isFa ? "انتشار استوری جدید" : "New Digi Story"}
              </h2>
            </div>
            <button className="icon-circle-btn" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
          <div className="modal-body">
            <div
              style={{
                height: 180,
                borderRadius: 16,
                background: gradients[gradientIdx],
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 20,
                textAlign: "center",
                border: "1px solid rgba(167,139,250,0.3)",
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 600, color: "#fff" }}>
                {caption || (isFa ? "متن استوری شما..." : "Your story text...")}
              </div>
            </div>

            <input
              className="field-input"
              placeholder={isFa ? "متن استوری..." : "Write your story..."}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              autoFocus
            />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", gap: 6 }}>
                {gradients.map((g, i) => (
                  <button
                    key={g}
                    onClick={() => setGradientIdx(i)}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 9,
                      background: g,
                      border: i === gradientIdx ? "2px solid #fff" : "1px solid var(--border-strong)",
                    }}
                  />
                ))}
              </div>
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
                  mediaEmoji: "",
                  expiresHours,
                });
                onClose();
              }}
            >
              {isFa ? "انتشار استوری" : "Publish Story"}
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
                  style={{ width: i < idx ? "100%" : i === idx ? `${progress}%` : "0%" }}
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
                <div style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>{story.authorName}</div>
                <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.72)" }}>{story.authorHandle}</div>
              </div>
            </div>
            <button className="icon-circle-btn" style={{ color: "#fff" }} onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div style={{ textAlign: "center", padding: "0 14px" }}>
          <p style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.75, color: "#fff" }}>{story.caption}</p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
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
            {idx + 1 < stories.length ? (isFa ? "بعدی" : "Next") : isFa ? "بستن" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==================== 4. NATIVE APPS & CUSTOM SERVER HUB ==================== */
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
    { name: "Digino Android", icon: <Smartphone size={18} />, repo: "https://github.com/amirabbas91a/digino-android" },
    { name: "Digino macOS", icon: <Laptop size={18} />, repo: "https://github.com/amirabbas91a/digino-macos" },
    { name: "Digino Windows (Unigram)", icon: <Monitor size={18} />, repo: "https://github.com/amirabbas91a/digino-windows" },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img src="/brand/logo.webp" alt="Digino" style={{ width: 38, height: 38, borderRadius: 11 }} />
            <div>
              <h2 style={{ fontSize: 16.5, fontWeight: 800 }}>
                {isFa ? "سرور اختصاصی و کلاینت‌های بومی Digino" : "Self-Hosted Server & Native Clients"}
              </h2>
              <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                Android • macOS • Windows (Unigram) • Docker VPS
              </p>
            </div>
          </div>
          <button className="icon-circle-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
            <div className="card-tile">
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
                <Database size={14} /> PostgreSQL
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 4, color: diagnostics?.databaseConnected ? "var(--success)" : "var(--danger)" }}>
                {diagnostics?.databaseConnected ? (isFa ? "متصل و آماده" : "Connected") : isFa ? "قطع" : "Disconnected"}
              </div>
            </div>
            <div className="card-tile">
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
                <HardDrive size={14} /> CyDrive Storage
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 4, color: "#c4b5fd" }}>
                {diagnostics?.cydriveBridgeActive ? "Telegram Unlimited Bridge" : "PostgreSQL AES-256 Vault"}
              </div>
            </div>
            <div className="card-tile">
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
                <Server size={14} /> MTProto Server
              </div>
              <div className="mono" style={{ fontSize: 12, fontWeight: 700, marginTop: 4, color: "#93c5fd" }}>
                {diagnostics?.mtprotoHost || "mtproto.digino.app"}:{diagnostics?.mtprotoPort || 443}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            {clients.map((c) => (
              <div key={c.name} className="card-tile" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13.5, fontWeight: 700 }}>
                  {c.icon} {c.name}
                </div>
                <a href={c.repo} target="_blank" rel="noreferrer" className="secondary-btn" style={{ textDecoration: "none", height: 32 }}>
                  <Globe size={13} /> GitHub
                </a>
              </div>
            ))}
          </div>

          <div className="card-tile" style={{ display: "grid", gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>
              {isFa ? "دستور نصب یک‌خطی روی سرور شخصی (VPS)" : "One-Command VPS Deployment"}
            </div>
            <pre
              className="mono"
              dir="ltr"
              style={{
                background: "var(--bg-void)",
                padding: "10px 12px",
                borderRadius: 10,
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
                onToast(isFa ? "دستور کپی شد" : "Command copied");
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? (isFa ? "کپی شد" : "Copied") : isFa ? "کپی دستور" : "Copy Command"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 5. SETTINGS & PROFILE MODAL ==================== */
export function DigiSettingsModal({
  lang,
  theme,
  user,
  onClose,
  onChangeTheme,
  onChangeLang,
  onUpdateProfile,
  onLogout,
  onToast,
}: {
  lang: Lang;
  theme: ThemeId;
  user: DigiUser;
  onClose: () => void;
  onChangeTheme: (t: ThemeId) => void;
  onChangeLang: (l: Lang) => void;
  onUpdateProfile: (patch: Partial<DigiUser>) => Promise<void>;
  onLogout: () => Promise<void>;
  onToast: (m: string) => void;
}) {
  const isFa = lang === "fa";
  const [displayName, setDisplayName] = useState(user.displayName);
  const [bio, setBio] = useState(user.bio);

  const themes: Array<{ id: ThemeId; name: string; swatch: string }> = [
    { id: "obsidian-violet", name: isFa ? "ابسیدین بنفش‌آبی" : "Obsidian Violet", swatch: "linear-gradient(135deg, #07070D, #4B6BFF, #7C3AED)" },
    { id: "amoled-void", name: isFa ? "مشکی خالص AMOLED" : "AMOLED Black", swatch: "linear-gradient(135deg, #000000, #3B4CFF, #8B5CF6)" },
    { id: "sapphire-midnight", name: isFa ? "یاقوت کبود نیمه‌شب" : "Sapphire Midnight", swatch: "linear-gradient(135deg, #050A18, #2563EB, #6366F1)" },
    { id: "amethyst-mist", name: isFa ? "آمیتیست روشن" : "Amethyst Light", swatch: "linear-gradient(135deg, #F1F2FB, #4B6BFF, #7C3AED)" },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ fontSize: 16.5, fontWeight: 800 }}>
            {isFa ? "تنظیمات و پروفایل" : "Settings & Profile"}
          </h2>
          <button className="icon-circle-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <form
            className="card-tile"
            style={{ display: "grid", gap: 10 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await onUpdateProfile({ displayName: displayName.trim(), bio: bio.trim() });
              onToast(isFa ? "پروفایل ذخیره شد" : "Profile saved");
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span className="mono" style={{ fontSize: 13, color: "var(--accent-bright)" }}>
                @{user.username}
              </span>
              <button type="button" className="secondary-btn" style={{ height: 32, color: "var(--danger)" }} onClick={() => void onLogout()}>
                <LogOut size={14} /> {isFa ? "خروج از حساب" : "Logout"}
              </button>
            </div>
            <input
              className="field-input"
              placeholder={isFa ? "نام نمایشی" : "Display Name"}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            <input
              className="field-input"
              placeholder={isFa ? "بیوگرافی..." : "Bio..."}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
            <button type="submit" className="primary-btn" style={{ height: 36 }}>
              {isFa ? "ذخیره پروفایل" : "Save Profile"}
            </button>
          </form>

          <div>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
              {isFa ? "تم رنگی" : "Color Theme"}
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
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ width: 26, height: 26, borderRadius: 8, background: t.swatch }} />
                    <span style={{ fontSize: 13.5, fontWeight: 600 }}>{t.name}</span>
                  </div>
                  {theme === t.id && <Check size={16} style={{ color: "var(--accent-bright)" }} />}
                </button>
              ))}
            </div>
          </div>

          <div className="card-tile" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 13.5, fontWeight: 700 }}>{isFa ? "زبان" : "Language"}</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button className={lang === "fa" ? "primary-btn" : "secondary-btn"} style={{ height: 34 }} onClick={() => onChangeLang("fa")}>
                فارسی
              </button>
              <button className={lang === "en" ? "primary-btn" : "secondary-btn"} style={{ height: 34 }} onClick={() => onChangeLang("en")}>
                English
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
