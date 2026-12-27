"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BarChart2,
  BellOff,
  Bot,
  Check,
  CheckCheck,
  Download,
  Eye,
  Flame,
  Gift,
  Info,
  Languages,
  Lock,
  Megaphone,
  MessageSquare,
  Mic,
  Paperclip,
  Pause,
  Phone,
  Pin,
  Play,
  Plus,
  Reply,
  Search,
  Send,
  Server,
  Settings,
  Shield,
  Smile,
  Sparkles,
  Trash2,
  User,
  Users,
  Video,
  X,
  Zap,
} from "lucide-react";
import { DIGI_FOLDERS, STRINGS } from "@/lib/i18n";
import type {
  ChatKind,
  CyDriveNode,
  DigiChat,
  DigiMessage,
  DigiStory,
  DigiUser,
  Lang,
  ServerDiagnostics,
  StarTransaction,
  ThemeId,
} from "@/lib/types";
import { CyDriveWorkspace } from "./CyDriveWorkspace";
import {
  DigiAppsServerModal,
  DigiCallModal,
  DigiPremiumModal,
  DigiSettingsAuthModal,
  DigiStarsModal,
  DigiStoriesModal,
} from "./DiginoModals";

function formatClock(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getAppIconSrc(icon: DigiUser["customAppIcon"] | undefined): string {
  if (icon === "premium") return "/brand/premium.webp";
  if (icon === "stars") return "/brand/stars.webp";
  if (icon === "cloud") return "/brand/cloud.webp";
  return "/brand/logo.webp";
}

function getChatBrandImage(chat: DigiChat): string | null {
  if (chat.kind === "saved") return "/brand/cloud.webp";
  if (chat.id === "chat_official") return "/brand/logo.webp";
  if (chat.kind === "secret") return "/brand/secret.webp";
  if (chat.id === "chat_cydrive_bot") return "/brand/cloud.webp";
  if (chat.id === "chat_wallet_bot") return "/brand/stars.webp";
  if (chat.kind === "bot") return "/brand/bots.webp";
  if (chat.kind === "channel") return "/brand/channels.webp";
  return null;
}

export function DiginoApp() {
  const [lang, setLang] = useState<Lang>("fa");
  const [theme, setTheme] = useState<ThemeId>("obsidian-violet");
  const [user, setUser] = useState<DigiUser | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [chats, setChats] = useState<DigiChat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string>("chat_official");
  const [messages, setMessages] = useState<DigiMessage[]>([]);
  const [stories, setStories] = useState<DigiStory[]>([]);
  const [cydriveNodes, setCydriveNodes] = useState<CyDriveNode[]>([]);
  const [transactions, setTransactions] = useState<StarTransaction[]>([]);
  const [diagnostics, setDiagnostics] = useState<ServerDiagnostics | null>(null);

  const [activeFolder, setActiveFolder] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"chat" | "cydrive">("chat");
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);

  const [chatSearch, setChatSearch] = useState("");
  const [msgSearchOpen, setMsgSearchOpen] = useState(false);
  const [msgSearch, setMsgSearch] = useState("");

  // Composer state
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<DigiMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<DigiMessage | null>(null);
  const [spoilerMode, setSpoilerMode] = useState(false);
  const [silentMode, setSilentMode] = useState(false);
  const [showEmojiBar, setShowEmojiBar] = useState(false);
  const [showPollMaker, setShowPollMaker] = useState(false);
  const [pollQ, setPollQ] = useState("");
  const [pollOpts, setPollOpts] = useState(["", ""]);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [recordSec, setRecordSec] = useState(0);

  // Per-message interactive toggles
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});
  const [translatedIds, setTranslatedIds] = useState<Record<string, boolean>>({});
  const [transcribedIds, setTranscribedIds] = useState<Record<string, boolean>>({});
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);

  // Modals
  const [modal, setModal] = useState<
    | null
    | "premium"
    | "stars"
    | "apps"
    | "settings"
    | "auth"
    | "new-chat"
    | "story-view"
    | "story-create"
    | "call-voice"
    | "call-video"
  >(null);
  const [storyStartIdx, setStoryStartIdx] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const fileUploadRef = useRef<HTMLInputElement | null>(null);

  const t = STRINGS[lang];
  const isFa = lang === "fa";

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  // Sync HTML dir/lang/theme
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
    document.documentElement.setAttribute("data-theme", theme);
  }, [lang, theme]);

  const loadBootstrap = useCallback(async () => {
    const res = await fetch("/api/bootstrap");
    if (!res.ok) return;
    const data = await res.json();
    setUser(data.user);
    setAuthenticated(Boolean(data.authenticated));
    setChats(data.chats || []);
    setStories(data.stories || []);
    setCydriveNodes(data.cydriveNodes || []);
    setTransactions(data.transactions || []);
    setDiagnostics(data.diagnostics || null);
  }, []);

  const loadMessages = useCallback(async (chatId: string) => {
    const res = await fetch(`/api/chats/${encodeURIComponent(chatId)}/messages`);
    if (!res.ok) return;
    const data = await res.json();
    setMessages(data.messages || []);
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (activeChatId) {
      void loadMessages(activeChatId);
    }
  }, [activeChatId, loadMessages]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, activeChatId]);

  useEffect(() => {
    if (!recordingVoice) {
      setRecordSec(0);
      return;
    }
    const id = setInterval(() => setRecordSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recordingVoice]);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || chats[0] || null,
    [chats, activeChatId]
  );

  const filteredChats = useMemo(() => {
    return chats.filter((c) => {
      const folderOk =
        activeFolder === "all" ||
        c.folderIds.includes(activeFolder) ||
        c.kind === activeFolder;
      const q = chatSearch.trim().toLowerCase();
      const searchOk =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.lastMessageText.toLowerCase().includes(q);
      return folderOk && searchOk;
    });
  }, [chats, activeFolder, chatSearch]);

  const visibleMessages = useMemo(() => {
    if (!msgSearch.trim()) return messages;
    const q = msgSearch.trim().toLowerCase();
    return messages.filter(
      (m) =>
        m.text.toLowerCase().includes(q) ||
        m.senderName.toLowerCase().includes(q) ||
        m.fileMeta?.fileName.toLowerCase().includes(q)
    );
  }, [messages, msgSearch]);

  const pinnedMessage = useMemo(
    () => messages.find((m) => m.pinned) || null,
    [messages]
  );

  async function handleSendText(e?: React.FormEvent) {
    e?.preventDefault();
    if (!activeChat) return;
    const trimmed = draft.trim();
    if (!trimmed) return;

    if (editingMsg) {
      await fetch(`/api/chats/${encodeURIComponent(activeChat.id)}/messages`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "edit",
          messageId: editingMsg.id,
          newText: trimmed,
        }),
      });
      setEditingMsg(null);
      setDraft("");
      await loadMessages(activeChat.id);
      showToast(isFa ? "پیام ویرایش شد" : "Message edited");
      return;
    }

    const res = await fetch(
      `/api/chats/${encodeURIComponent(activeChat.id)}/messages`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "text",
          text: trimmed,
          spoiler: spoilerMode || /\|\|.+?\|\|/.test(trimmed),
          silent: silentMode,
          selfDestructSec: activeChat.selfDestructSec,
          replyToId: replyTo?.id,
          replyPreview: replyTo
            ? { senderName: replyTo.senderName, text: replyTo.text.slice(0, 72) }
            : undefined,
        }),
      }
    );

    if (res.ok) {
      setDraft("");
      setReplyTo(null);
      setSpoilerMode(false);
      setSilentMode(false);
      await Promise.all([loadMessages(activeChat.id), loadBootstrap()]);
    }
  }

  async function handleSendVoice() {
    if (!activeChat) return;
    const dur = Math.max(2, recordSec);
    setRecordingVoice(false);
    const wave = Array.from({ length: 24 }, (_, i) =>
      Math.max(18, Math.round(35 + Math.sin(i * 0.7) * 28 + ((i * 19) % 32)))
    );
    await fetch(`/api/chats/${encodeURIComponent(activeChat.id)}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "voice",
        text: isFa ? "پیام صوتی دیجی" : "Digi Voice Message",
        voiceDurationSec: dur,
        voiceWaveform: wave,
        voiceTranscript: isFa
          ? "رونویسی هوشمند Digi Premium: پیام صوتی با کیفیت استودیویی در سرور اختصاصی ذخیره شد."
          : "Digi Premium Transcript: Studio-quality voice note recorded on your custom server.",
      }),
    });
    await Promise.all([loadMessages(activeChat.id), loadBootstrap()]);
    showToast(isFa ? "پیام صوتی ارسال شد" : "Voice message sent");
  }

  async function handleAttachFile(file: File) {
    if (!activeChat) return;
    showToast(isFa ? "در حال رمزنگاری AES-256 و آپلود به CyDrive..." : "Encrypting with AES-256 & uploading to CyDrive...");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("encrypt", "true");
    const upRes = await fetch("/api/cydrive", { method: "POST", body: fd });
    const upJson = (await upRes.json()) as { node?: CyDriveNode; error?: string };
    if (!upRes.ok || !upJson.node) {
      showToast(upJson.error || "Upload failed");
      return;
    }

    await fetch(`/api/chats/${encodeURIComponent(activeChat.id)}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "file",
        text: isFa ? "ارسال‌شده از طریق موتور رمزنگاری CyDrive" : "Shared via CyDrive Encrypted Engine",
        fileMeta: {
          nodeId: upJson.node.id,
          fileName: upJson.node.name,
          fileSize: upJson.node.sizeBytes,
          mimeType: upJson.node.mimeType,
          encrypted: upJson.node.encrypted,
          sha256: upJson.node.sha256,
          storageProvider: upJson.node.storageProvider,
        },
      }),
    });
    await Promise.all([loadMessages(activeChat.id), loadBootstrap()]);
    showToast(isFa ? "فایل در CyDrive رمزنگاری و در چت ارسال شد ✦" : "Encrypted in CyDrive & shared in chat ✦");
  }

  async function handleSendPoll(e: React.FormEvent) {
    e.preventDefault();
    if (!activeChat || !pollQ.trim()) return;
    const cleanOpts = pollOpts.map((o) => o.trim()).filter(Boolean);
    if (cleanOpts.length < 2) return;
    await fetch(`/api/chats/${encodeURIComponent(activeChat.id)}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "poll",
        text: pollQ.trim(),
        poll: { question: pollQ.trim(), options: cleanOpts },
      }),
    });
    setPollQ("");
    setPollOpts(["", ""]);
    setShowPollMaker(false);
    await Promise.all([loadMessages(activeChat.id), loadBootstrap()]);
  }

  async function handleMessageAction(
    messageId: string,
    action: "react" | "vote" | "delete" | "pin",
    extra?: { emoji?: string; isStarReaction?: boolean; optionId?: string }
  ) {
    if (!activeChat) return;
    await fetch(`/api/chats/${encodeURIComponent(activeChat.id)}/messages`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, messageId, ...extra }),
    });
    await loadMessages(activeChat.id);
    if (action === "pin") showToast(isFa ? "پیام سنجاق شد" : "Message pinned");
    if (action === "delete") showToast(isFa ? "پیام حذف شد" : "Message deleted");
  }

  async function handleUpdateProfile(patch: Partial<DigiUser>) {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updateProfile", patch }),
    });
    if (res.ok) {
      const json = await res.json();
      setUser(json.user);
    }
  }

  async function handleBoostChannel() {
    if (!activeChat) return;
    const res = await fetch("/api/chats", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "boost", chatId: activeChat.id }),
    });
    if (res.ok) {
      await loadBootstrap();
      showToast(isFa ? "کانال با قدرت Digi Premium بوست شد ⚡" : "Channel boosted with Digi Premium ⚡");
    }
  }

  function renderFolderIcon(icon: string) {
    switch (icon) {
      case "dm":
        return <User size={19} />;
      case "group":
        return <Users size={19} />;
      case "channel":
        return <Megaphone size={19} />;
      case "secret":
        return <Shield size={19} />;
      case "bot":
        return <Bot size={19} />;
      default:
        return <MessageSquare size={19} />;
    }
  }

  function renderMessageText(msg: DigiMessage) {
    const parts = msg.text.split(/(\|\|.+?\|\|)/g);
    const revealed = Boolean(revealedSpoilers[msg.id]);
    if (parts.length > 1) {
      return (
        <div className="msg-text" dir="auto">
          {parts.map((part, idx) => {
            if (part.startsWith("||") && part.endsWith("||")) {
              return (
                <span
                  key={idx}
                  className={`spoiler-mask ${revealed ? "revealed" : ""}`}
                  onClick={() =>
                    setRevealedSpoilers((s) => ({ ...s, [msg.id]: !s[msg.id] }))
                  }
                  title={isFa ? "برای نمایش کلیک کنید" : "Click to reveal spoiler"}
                >
                  {part.slice(2, -2)}
                </span>
              );
            }
            return <React.Fragment key={idx}>{part}</React.Fragment>;
          })}
        </div>
      );
    }
    if (msg.spoiler) {
      return (
        <div
          className={`msg-text spoiler-mask ${revealed ? "revealed" : ""}`}
          dir="auto"
          onClick={() =>
            setRevealedSpoilers((s) => ({ ...s, [msg.id]: !s[msg.id] }))
          }
        >
          {msg.text}
        </div>
      );
    }
    return (
      <div className="msg-text" dir="auto">
        {msg.text}
      </div>
    );
  }

  return (
    <div className={`digino-shell ${mobileChatOpen ? "mobile-chat-open" : ""}`}>
      {/* ==================== 1. FOLDER & BRAND RAIL ==================== */}
      <aside className="folder-rail" aria-label="Digino Navigation Rail">
        <button
          className="brand-orb-btn"
          title="Digino — Account & Server"
          onClick={() => setModal("auth")}
        >
          <img src={getAppIconSrc(user?.customAppIcon)} alt="Digino Logo" />
        </button>

        <div className="rail-scroll">
          {DIGI_FOLDERS.map((f) => {
            const unread = chats
              .filter(
                (c) =>
                  f.id === "all" || c.folderIds.includes(f.id) || c.kind === f.id
              )
              .reduce((a, b) => a + (b.unreadCount || 0), 0);
            const active = viewMode === "chat" && activeFolder === f.id;
            return (
              <button
                key={f.id}
                className={`rail-item ${active ? "active" : ""}`}
                onClick={() => {
                  setViewMode("chat");
                  setActiveFolder(f.id);
                }}
              >
                {renderFolderIcon(f.icon)}
                <span className="rail-label">{isFa ? f.nameFa : f.nameEn}</span>
                {unread > 0 && <span className="rail-badge">{unread}</span>}
              </button>
            );
          })}

          <div className="rail-divider" />

          {/* Digi Cloud (CyDrive) */}
          <button
            className={`rail-item ${viewMode === "cydrive" ? "active" : ""}`}
            onClick={() => {
              setViewMode("cydrive");
              setMobileChatOpen(true);
            }}
            title="Digi Cloud (CyDrive)"
          >
            <img src="/brand/cloud.webp" alt="Digi Cloud" className="rail-img-icon" />
            <span className="rail-label">{t.digiCloud}</span>
          </button>

          {/* Digi Premium */}
          <button
            className="rail-item"
            onClick={() => setModal("premium")}
            title="Digi Premium"
          >
            <img src="/brand/premium.webp" alt="Digi Premium" className="rail-img-icon" />
            <span className="rail-label">{t.digiPremium}</span>
          </button>

          {/* Digi Stars & Gifts */}
          <button
            className="rail-item"
            onClick={() => setModal("stars")}
            title="Digi Stars & Gifts"
          >
            <img src="/brand/stars.webp" alt="Digi Stars" className="rail-img-icon" />
            <span className="rail-label">{t.digiStars}</span>
          </button>

          {/* Native Apps & Self-Host Server */}
          <button
            className="rail-item"
            onClick={() => setModal("apps")}
            title="Android / macOS / Unigram & Custom Server"
          >
            <Server size={19} />
            <span className="rail-label">{t.digiApps}</span>
          </button>
        </div>

        <button
          className="rail-item"
          style={{ minHeight: 44 }}
          onClick={() => setModal("settings")}
          title={t.settings}
        >
          <Settings size={19} />
        </button>
      </aside>

      {/* ==================== 2. CHAT LIST & STORIES SIDEBAR ==================== */}
      <section className="chat-sidebar" aria-label="Chats and Stories">
        <div className="sidebar-header">
          <div className="search-pill">
            <Search size={16} style={{ color: "var(--text-muted)" }} />
            <input
              placeholder={t.searchPlaceholder}
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
            />
          </div>
          <button
            className="icon-circle-btn accent"
            title={t.newChat}
            onClick={() => setModal("new-chat")}
          >
            <Plus size={18} />
          </button>
        </div>

        {/* Digi Stories Strip */}
        <div className="stories-bar">
          <button className="story-chip" onClick={() => setModal("story-create")}>
            <div className="story-ring add-ring">
              <div
                className="story-inner"
                style={{ background: user?.avatarColor || "var(--accent-gradient)" }}
              >
                {user?.avatarInitials || "DG"}
              </div>
              <span className="story-plus">
                <Plus size={11} />
              </span>
            </div>
            <span className="story-name">{t.myStory}</span>
          </button>

          {stories.map((st, idx) => (
            <button
              key={st.id}
              className="story-chip"
              onClick={() => {
                setStoryStartIdx(idx);
                setModal("story-view");
              }}
            >
              <div className="story-ring">
                <div className="story-inner" style={{ background: st.authorColor }}>
                  {st.imageUrl ? (
                    <img src={st.imageUrl} alt={st.authorName} />
                  ) : (
                    st.authorInitials
                  )}
                </div>
              </div>
              <span className="story-name">{st.authorName}</span>
            </button>
          ))}
        </div>

        {/* Chats Feed */}
        <div className="chat-list">
          {filteredChats.map((chat) => {
            const isSelected = viewMode === "chat" && activeChat?.id === chat.id;
            const brandImg = getChatBrandImage(chat);
            return (
              <button
                key={chat.id}
                className={`chat-row ${isSelected ? "active" : ""}`}
                onClick={() => {
                  setViewMode("chat");
                  setActiveChatId(chat.id);
                  setMobileChatOpen(true);
                  setChats((prev) =>
                    prev.map((c) => (c.id === chat.id ? { ...c, unreadCount: 0 } : c))
                  );
                }}
              >
                <div className="avatar-circle" style={{ background: chat.avatarColor }}>
                  {brandImg ? (
                    <img src={brandImg} alt={chat.title} className="avatar-img" />
                  ) : (
                    chat.avatarInitials
                  )}
                  {chat.online && <span className="online-dot" />}
                </div>

                <div className="chat-row-body">
                  <div className="chat-row-top">
                    <div className="chat-title-wrap">
                      {chat.kind === "secret" && (
                        <Lock size={13} style={{ color: "#a78bfa", flexShrink: 0 }} />
                      )}
                      <span className="chat-title">{chat.title}</span>
                      {(chat.isPremium || chat.verified) && (
                        <span className="digi-star-badge" title="Digi Verified / Premium">
                          {chat.premiumEmoji || "✦"}
                        </span>
                      )}
                    </div>
                    <span className="chat-time">{formatClock(chat.lastMessageAt)}</span>
                  </div>

                  <div className="chat-row-bottom">
                    <span className="chat-preview">{chat.lastMessageText}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      {chat.pinned && (
                        <Pin size={12} style={{ color: "var(--text-muted)" }} />
                      )}
                      {chat.unreadCount > 0 && (
                        <span className="unread-pill">{chat.unreadCount}</span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ==================== 3. MAIN STAGE (CHAT OR CYDRIVE) ==================== */}
      <main className="main-stage">
        <div className="chat-wallpaper-pattern" />

        {viewMode === "cydrive" ? (
          <>
            <header className="stage-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button
                  className="icon-circle-btn mobile-back-btn"
                  onClick={() => setMobileChatOpen(false)}
                >
                  <ArrowRight size={19} />
                </button>
                <img
                  src="/brand/cloud.webp"
                  alt="CyDrive"
                  style={{ width: 34, height: 34, borderRadius: 10 }}
                />
                <div>
                  <div className="stage-title">Digi Cloud (CyDrive Engine)</div>
                  <div className="stage-subtitle">
                    {isFa
                      ? "موتور فایل‌سیستم ابری رمزنگاری‌شده نامحدود"
                      : "Encrypted Unlimited Virtual Cloud Filesystem"}
                  </div>
                </div>
              </div>
              <button
                className="secondary-btn"
                style={{ height: 34 }}
                onClick={() => setViewMode("chat")}
              >
                {isFa ? "بازگشت به گفتگوها" : "Back to Chats"}
              </button>
            </header>

            <CyDriveWorkspace
              lang={lang}
              nodes={cydriveNodes}
              cydriveConfigured={Boolean(diagnostics?.cydriveConfigured)}
              onRefresh={loadBootstrap}
              onShareToChat={async (node) => {
                if (!activeChat) return;
                await fetch(
                  `/api/chats/${encodeURIComponent(activeChat.id)}/messages`,
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      kind: "file",
                      text: isFa
                        ? `اشتراک‌گذاری مستقیم از Digi Cloud (${node.name})`
                        : `Shared from Digi Cloud (${node.name})`,
                      fileMeta: {
                        nodeId: node.id,
                        fileName: node.name,
                        fileSize: node.sizeBytes,
                        mimeType: node.mimeType,
                        encrypted: node.encrypted,
                        sha256: node.sha256,
                        storageProvider: node.storageProvider,
                      },
                    }),
                  }
                );
                setViewMode("chat");
                await Promise.all([loadMessages(activeChat.id), loadBootstrap()]);
                showToast(
                  isFa
                    ? `فایل به «${activeChat.title}» ارسال شد`
                    : `Shared into ${activeChat.title}`
                );
              }}
              onToast={showToast}
            />
          </>
        ) : (
          activeChat && (
            <>
              {/* Chat Header */}
              <header className="stage-header">
                <div
                  className="stage-header-info"
                  onClick={() => setShowInfoDrawer((v) => !v)}
                >
                  <button
                    className="icon-circle-btn mobile-back-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMobileChatOpen(false);
                    }}
                  >
                    <ArrowRight size={19} />
                  </button>

                  <div
                    className="avatar-circle sm"
                    style={{ background: activeChat.avatarColor }}
                  >
                    {getChatBrandImage(activeChat) ? (
                      <img
                        src={getChatBrandImage(activeChat)!}
                        alt={activeChat.title}
                        className="avatar-img"
                      />
                    ) : (
                      activeChat.avatarInitials
                    )}
                    {activeChat.online && <span className="online-dot" />}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div className="stage-title">
                      <span>{activeChat.title}</span>
                      {(activeChat.isPremium || activeChat.verified) && (
                        <span className="digi-star-badge">
                          {activeChat.premiumEmoji || "✦"}
                        </span>
                      )}
                      {user?.ghostMode && (
                        <span className="pill-badge" style={{ fontSize: 10 }}>
                          Ghost
                        </span>
                      )}
                    </div>
                    <div className="stage-subtitle">
                      {activeChat.kind === "channel"
                        ? `${(activeChat.membersCount || 0).toLocaleString("en-US")} ${t.members} • ${t.boostLevel} ${activeChat.boostLevel || 1}`
                        : activeChat.kind === "group"
                        ? `${(activeChat.membersCount || 0).toLocaleString("en-US")} ${t.members}`
                        : activeChat.kind === "secret"
                        ? `${t.secretChat} • ${activeChat.selfDestructSec || 30}s`
                        : activeChat.kind === "saved"
                        ? t.savedCloud
                        : activeChat.kind === "bot"
                        ? t.bot
                        : activeChat.online
                        ? t.online
                        : activeChat.handle}
                    </div>
                  </div>
                </div>

                <div className="stage-actions">
                  {msgSearchOpen && (
                    <div className="search-pill" style={{ width: 190, height: 34 }}>
                      <Search size={14} style={{ color: "var(--text-muted)" }} />
                      <input
                        placeholder={isFa ? "جستجو در پیام‌ها..." : "Search chat..."}
                        value={msgSearch}
                        onChange={(e) => setMsgSearch(e.target.value)}
                        autoFocus
                      />
                    </div>
                  )}
                  <button
                    className="icon-circle-btn"
                    title={isFa ? "جستجو در چت" : "Search messages"}
                    onClick={() => {
                      setMsgSearchOpen((v) => !v);
                      setMsgSearch("");
                    }}
                  >
                    <Search size={18} />
                  </button>
                  <button
                    className="icon-circle-btn"
                    title="Digi Voice Call"
                    onClick={() => setModal("call-voice")}
                  >
                    <Phone size={18} />
                  </button>
                  <button
                    className="icon-circle-btn"
                    title="Digi Video Call"
                    onClick={() => setModal("call-video")}
                  >
                    <Video size={18} />
                  </button>
                  <button
                    className="icon-circle-btn"
                    title="Info Drawer"
                    onClick={() => setShowInfoDrawer((v) => !v)}
                  >
                    <Info size={18} />
                  </button>
                </div>
              </header>

              {/* Secret E2EE Banner */}
              {activeChat.kind === "secret" && (
                <div className="secret-strip">
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <img
                      src="/brand/secret.webp"
                      alt="Digi Secret"
                      style={{ width: 22, height: 22, borderRadius: 6 }}
                    />
                    <span>
                      {isFa
                        ? `رمزنگاری سرتاسری Digi Secret فعال است • تایمر حذف خودکار: ${activeChat.selfDestructSec || 30} ثانیه`
                        : `Digi Secret E2EE Active • Self-destruct timer: ${activeChat.selfDestructSec || 30}s`}
                    </span>
                  </div>
                  <span className="mono" style={{ fontSize: 11, color: "#c4b5fd" }}>
                    KEY: {activeChat.e2eeFingerprint?.slice(0, 14)}…
                  </span>
                </div>
              )}

              {/* Channel Boost Bar */}
              {activeChat.kind === "channel" && (
                <div className="boost-strip">
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <img
                      src="/brand/channels.webp"
                      alt="Digi Boost"
                      style={{ width: 24, height: 24, borderRadius: 7 }}
                    />
                    <span>
                      {t.boostLevel} <strong>{activeChat.boostLevel || 1}</strong>
                    </span>
                    <div className="boost-meter">
                      <div
                        className="boost-meter-fill"
                        style={{ width: `${activeChat.boostProgress || 50}%` }}
                      />
                    </div>
                  </div>
                  <button
                    className="pill-badge"
                    style={{ cursor: "pointer" }}
                    onClick={() => void handleBoostChannel()}
                  >
                    <Zap size={12} /> {t.boostChannel}
                  </button>
                </div>
              )}

              {/* Pinned Message Banner */}
              {pinnedMessage && (
                <div className="pinned-banner">
                  <div className="pinned-bar-content">
                    <div>
                      <div className="pinned-label">{t.pinnedMessage}</div>
                      <div className="pinned-text">{pinnedMessage.text}</div>
                    </div>
                  </div>
                  <Pin size={14} style={{ color: "var(--accent-bright)", flexShrink: 0 }} />
                </div>
              )}

              {/* Messages Feed */}
              <div className="messages-feed">
                {visibleMessages.map((msg) => {
                  if (msg.kind === "system") {
                    return (
                      <div key={msg.id} className="msg-row system">
                        <div className="system-pill">{msg.text}</div>
                      </div>
                    );
                  }
                  const isMine = msg.senderId === user?.id;
                  const showTrans = Boolean(translatedIds[msg.id]);
                  const showTranscript = Boolean(transcribedIds[msg.id]);
                  const isPlaying = playingVoiceId === msg.id;

                  return (
                    <div
                      key={msg.id}
                      className={`msg-row ${isMine ? "outgoing" : "incoming"}`}
                    >
                      {/* Hover Quick Actions */}
                      <div className="msg-actions-bar">
                        {["🔥", "💜", "⚡"].map((em) => (
                          <button
                            key={em}
                            className="msg-action-mini"
                            onClick={() =>
                              void handleMessageAction(msg.id, "react", { emoji: em })
                            }
                          >
                            {em}
                          </button>
                        ))}
                        <button
                          className="msg-action-mini"
                          title="Digi Star Reaction"
                          onClick={() =>
                            void handleMessageAction(msg.id, "react", {
                              emoji: "✦",
                              isStarReaction: true,
                            })
                          }
                        >
                          ✦
                        </button>
                        <button
                          className="msg-action-mini"
                          title="Reply"
                          onClick={() => setReplyTo(msg)}
                        >
                          <Reply size={13} />
                        </button>
                        <button
                          className="msg-action-mini"
                          title={t.translate}
                          onClick={() =>
                            setTranslatedIds((s) => ({ ...s, [msg.id]: !s[msg.id] }))
                          }
                        >
                          <Languages size={13} />
                        </button>
                        <button
                          className="msg-action-mini"
                          title="Pin"
                          onClick={() => void handleMessageAction(msg.id, "pin")}
                        >
                          <Pin size={13} />
                        </button>
                        {isMine && (
                          <button
                            className="msg-action-mini"
                            title="Delete"
                            onClick={() => void handleMessageAction(msg.id, "delete")}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>

                      <div className="msg-bubble">
                        {!isMine && (
                          <div className="msg-sender">
                            <span>{msg.senderName}</span>
                            {msg.senderPremium && (
                              <span>{msg.senderEmoji || "✦"}</span>
                            )}
                          </div>
                        )}

                        {msg.replyPreview && (
                          <div className="msg-reply-box">
                            <div style={{ fontWeight: 700 }}>
                              {msg.replyPreview.senderName}
                            </div>
                            <div style={{ opacity: 0.8 }}>{msg.replyPreview.text}</div>
                          </div>
                        )}

                        {/* VOICE NOTE */}
                        {msg.kind === "voice" && (
                          <div>
                            <div className="voice-card">
                              <button
                                className="voice-play-btn"
                                onClick={() =>
                                  setPlayingVoiceId((curr) =>
                                    curr === msg.id ? null : msg.id
                                  )
                                }
                              >
                                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                              </button>
                              <div className="voice-bars">
                                {(msg.voiceWaveform || [30, 50, 70, 45, 85, 60, 40, 75, 55, 65, 90, 50, 35, 60, 70, 45]).map(
                                  (h, i) => (
                                    <span
                                      key={i}
                                      className={`voice-bar ${
                                        isPlaying && i % 2 === 0 ? "active" : i < 7 ? "active" : ""
                                      }`}
                                      style={{ height: `${Math.max(20, h)}%` }}
                                    />
                                  )
                                )}
                              </div>
                              <span className="mono" style={{ fontSize: 11.5 }}>
                                0:{String(msg.voiceDurationSec || 12).padStart(2, "0")}
                              </span>
                              <button
                                className="pill-badge"
                                style={{
                                  cursor: "pointer",
                                  background: "rgba(255,255,255,0.14)",
                                  color: "#fff",
                                }}
                                title={t.voiceToText}
                                onClick={() =>
                                  setTranscribedIds((s) => ({
                                    ...s,
                                    [msg.id]: !s[msg.id],
                                  }))
                                }
                              >
                                →A
                              </button>
                            </div>
                            {showTranscript && msg.voiceTranscript && (
                              <div className="voice-transcript">
                                {msg.voiceTranscript}
                              </div>
                            )}
                          </div>
                        )}

                        {/* CYDRIVE FILE */}
                        {msg.kind === "file" && msg.fileMeta && (
                          <div style={{ display: "grid", gap: 6 }}>
                            <div className="file-card">
                              <img
                                src="/brand/cloud.webp"
                                alt="CyDrive File"
                                className="file-card-icon"
                              />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div
                                  style={{
                                    fontSize: 13.5,
                                    fontWeight: 700,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {msg.fileMeta.fileName}
                                </div>
                                <div
                                  style={{
                                    fontSize: 11.5,
                                    opacity: 0.78,
                                    display: "flex",
                                    gap: 6,
                                    alignItems: "center",
                                  }}
                                >
                                  <span>{formatBytes(msg.fileMeta.fileSize)}</span>
                                  {msg.fileMeta.encrypted && <span>• 🔐 AES-256</span>}
                                </div>
                              </div>
                              {msg.fileMeta.nodeId && (
                                <a
                                  href={`/api/cydrive/${msg.fileMeta.nodeId}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="voice-play-btn"
                                  title="Decrypt & Download"
                                >
                                  <Download size={16} />
                                </a>
                              )}
                            </div>
                            {msg.text && <div style={{ fontSize: 13 }}>{msg.text}</div>}
                          </div>
                        )}

                        {/* POLL */}
                        {msg.kind === "poll" && msg.poll && (
                          <div className="poll-card">
                            <div style={{ fontWeight: 700, fontSize: 14.5 }}>
                              📊 {msg.poll.question}
                            </div>
                            {msg.poll.options.map((opt) => {
                              const pct =
                                msg.poll!.totalVotes > 0
                                  ? Math.round((opt.votes / msg.poll!.totalVotes) * 100)
                                  : 0;
                              return (
                                <button
                                  key={opt.id}
                                  className="poll-option-btn"
                                  onClick={() =>
                                    void handleMessageAction(msg.id, "vote", {
                                      optionId: opt.id,
                                    })
                                  }
                                >
                                  <div
                                    className="poll-option-fill"
                                    style={{ width: `${pct}%` }}
                                  />
                                  <div className="poll-option-inner">
                                    <span>
                                      {opt.votedByMe ? "✓ " : ""}
                                      {opt.text}
                                    </span>
                                    <span className="mono" style={{ fontSize: 12, fontWeight: 700 }}>
                                      {pct}%
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                            <div style={{ fontSize: 11.5, opacity: 0.7 }}>
                              {msg.poll.totalVotes.toLocaleString("en-US")}{" "}
                              {isFa ? "رأی ثبت‌شده" : "votes"}
                            </div>
                          </div>
                        )}

                        {/* DIGI GIFT */}
                        {msg.kind === "gift" && msg.gift && (
                          <div className="gift-card">
                            <span className="rarity-tag">
                              Digi Gift • {msg.gift.rarity}
                            </span>
                            <img src={msg.gift.icon} alt={msg.gift.title} />
                            <div style={{ fontSize: 15, fontWeight: 800 }}>
                              {msg.gift.title}
                            </div>
                            <div style={{ fontSize: 12.5, opacity: 0.85 }}>
                              {msg.gift.note}
                            </div>
                            <div className="mono" style={{ fontSize: 12, color: "#c4b5fd" }}>
                              ✦ {msg.gift.starsCost} Digi Stars
                            </div>
                          </div>
                        )}

                        {/* STANDARD TEXT */}
                        {msg.kind === "text" && renderMessageText(msg)}

                        {/* DIGI PREMIUM TRANSLATION */}
                        {showTrans && (
                          <div className="msg-translated">
                            <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.8, marginBottom: 2 }}>
                              ✦ Digi Premium Translate:
                            </div>
                            {msg.translatedText ||
                              (isFa
                                ? `ترجمه هوشمند: ${msg.text}`
                                : `Translated via Digi AI: ${msg.text}`)}
                          </div>
                        )}

                        {/* REACTIONS */}
                        {msg.reactions.length > 0 && (
                          <div className="reactions-row">
                            {msg.reactions.map((rx) => (
                              <button
                                key={rx.emoji}
                                className={`reaction-pill ${
                                  rx.reactedByMe ? "active" : ""
                                } ${rx.isStarReaction ? "star-rx" : ""}`}
                                onClick={() =>
                                  void handleMessageAction(msg.id, "react", {
                                    emoji: rx.emoji,
                                    isStarReaction: rx.isStarReaction,
                                  })
                                }
                              >
                                <span>{rx.emoji}</span>
                                <span>{rx.count}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        {/* FOOTER META */}
                        <div className="msg-meta">
                          {msg.selfDestructSec ? (
                            <span>🔥 {msg.selfDestructSec}s</span>
                          ) : null}
                          {msg.silent && <BellOff size={11} />}
                          {msg.views && activeChat.kind === "channel" ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                              <Eye size={11} /> {msg.views.toLocaleString("en-US")}
                            </span>
                          ) : null}
                          {msg.edited && <span>{t.edited}</span>}
                          <span>{formatClock(msg.createdAt)}</span>
                          {isMine &&
                            (msg.status === "read" ? (
                              <CheckCheck size={14} style={{ color: "#93c5fd" }} />
                            ) : (
                              <Check size={14} />
                            ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={feedEndRef} />
              </div>

              {/* COMPOSER DOCK */}
              <div className="composer-dock">
                {showPollMaker && (
                  <form
                    onSubmit={handleSendPoll}
                    className="card-tile"
                    style={{ display: "grid", gap: 8 }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>
                        {isFa ? "ساخت نظرسنجی Digi Poll" : "Create Digi Poll"}
                      </span>
                      <button type="button" onClick={() => setShowPollMaker(false)}>
                        <X size={15} />
                      </button>
                    </div>
                    <input
                      className="field-input"
                      placeholder={isFa ? "سوال نظرسنجی..." : "Poll question..."}
                      value={pollQ}
                      onChange={(e) => setPollQ(e.target.value)}
                      required
                    />
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      {pollOpts.map((opt, idx) => (
                        <input
                          key={idx}
                          className="field-input"
                          placeholder={`${isFa ? "گزینه" : "Option"} ${idx + 1}`}
                          value={opt}
                          onChange={(e) =>
                            setPollOpts((arr) =>
                              arr.map((v, i) => (i === idx ? e.target.value : v))
                            )
                          }
                          required
                        />
                      ))}
                    </div>
                    <button type="submit" className="primary-btn" style={{ height: 36 }}>
                      {isFa ? "ارسال نظرسنجی" : "Post Poll"}
                    </button>
                  </form>
                )}

                {showEmojiBar && (
                  <div
                    className="card-tile"
                    style={{ display: "flex", gap: 6, flexWrap: "wrap", padding: "8px 12px" }}
                  >
                    {["✦", "⚡", "🔥", "💜", "💎", "🚀", "🛡", "👑", "🤩", "🎉", "☁", "🔐"].map(
                      (em) => (
                        <button
                          key={em}
                          className="secondary-btn"
                          style={{ width: 36, height: 34, padding: 0, fontSize: 16 }}
                          onClick={() => setDraft((d) => d + em)}
                        >
                          {em}
                        </button>
                      )
                    )}
                  </div>
                )}

                {(replyTo || editingMsg) && (
                  <div className="reply-bar">
                    <div>
                      <div style={{ fontWeight: 700, color: "var(--accent-bright)" }}>
                        {editingMsg
                          ? isFa
                            ? "در حال ویرایش پیام"
                            : "Editing message"
                          : `${isFa ? "پاسخ به" : "Reply to"} ${replyTo?.senderName}`}
                      </div>
                      <div style={{ color: "var(--text-secondary)" }}>
                        {(editingMsg || replyTo)?.text.slice(0, 70)}
                      </div>
                    </div>
                    <button
                      className="icon-circle-btn"
                      onClick={() => {
                        setReplyTo(null);
                        setEditingMsg(null);
                      }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}

                <form className="composer-box" onSubmit={handleSendText}>
                  <button
                    type="button"
                    className="icon-circle-btn"
                    title={isFa ? "پیوست فایل رمزنگاری‌شده CyDrive" : "Attach CyDrive Encrypted File"}
                    onClick={() => fileUploadRef.current?.click()}
                  >
                    <Paperclip size={18} />
                  </button>
                  <input
                    ref={fileUploadRef}
                    type="file"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleAttachFile(f);
                      e.target.value = "";
                    }}
                  />

                  <button
                    type="button"
                    className="icon-circle-btn"
                    title="Emoji & Digi Stickers"
                    onClick={() => setShowEmojiBar((v) => !v)}
                  >
                    <Smile size={18} />
                  </button>

                  {recordingVoice ? (
                    <div
                      style={{
                        flex: 1,
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        paddingInline: 8,
                        color: "#fb7185",
                        fontWeight: 700,
                      }}
                    >
                      <Flame size={16} />
                      <span>
                        {isFa ? "در حال ضبط پیام صوتی" : "Recording Digi Voice"} 0:
                        {String(recordSec).padStart(2, "0")}
                      </span>
                      <button
                        type="button"
                        className="secondary-btn"
                        style={{ height: 30, marginInlineStart: "auto" }}
                        onClick={() => setRecordingVoice(false)}
                      >
                        {isFa ? "لغو" : "Cancel"}
                      </button>
                    </div>
                  ) : (
                    <input
                      className="composer-input"
                      placeholder={t.composerPlaceholder}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                  )}

                  <button
                    type="button"
                    className={`composer-flag-btn ${spoilerMode ? "on" : ""}`}
                    title={t.spoiler}
                    onClick={() => setSpoilerMode((v) => !v)}
                  >
                    <Sparkles size={14} />
                  </button>

                  <button
                    type="button"
                    className={`composer-flag-btn ${silentMode ? "on" : ""}`}
                    title={t.silent}
                    onClick={() => setSilentMode((v) => !v)}
                  >
                    <BellOff size={14} />
                  </button>

                  <button
                    type="button"
                    className="icon-circle-btn"
                    title="Digi Poll"
                    onClick={() => setShowPollMaker((v) => !v)}
                  >
                    <BarChart2 size={17} />
                  </button>

                  <button
                    type="button"
                    className="icon-circle-btn"
                    title="Send Digi Gift"
                    onClick={() => setModal("stars")}
                  >
                    <Gift size={17} style={{ color: "#c4b5fd" }} />
                  </button>

                  {draft.trim() ? (
                    <button type="submit" className="send-fab" title={t.send}>
                      <Send size={17} />
                    </button>
                  ) : recordingVoice ? (
                    <button
                      type="button"
                      className="send-fab"
                      onClick={() => void handleSendVoice()}
                    >
                      <Send size={17} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="send-fab"
                      title="Record Digi Voice"
                      onClick={() => setRecordingVoice(true)}
                    >
                      <Mic size={17} />
                    </button>
                  )}
                </form>
              </div>
            </>
          )
        )}
      </main>

      {/* ==================== 4. RIGHT INFO DRAWER ==================== */}
      {showInfoDrawer && activeChat && (
        <aside className="info-drawer" aria-label="Chat Info">
          <div
            style={{
              padding: "14px 16px",
              borderBottom: "1px solid var(--border-subtle)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span style={{ fontSize: 14, fontWeight: 700 }}>
              {isFa ? "اطلاعات گفتگو" : "Chat Info"}
            </span>
            <button
              className="icon-circle-btn"
              onClick={() => setShowInfoDrawer(false)}
            >
              <X size={17} />
            </button>
          </div>

          <div className="info-hero">
            <div className="avatar-circle lg" style={{ background: activeChat.avatarColor }}>
              {getChatBrandImage(activeChat) ? (
                <img
                  src={getChatBrandImage(activeChat)!}
                  alt={activeChat.title}
                  className="avatar-img"
                />
              ) : (
                activeChat.avatarInitials
              )}
            </div>
            <div style={{ fontSize: 17, fontWeight: 800 }}>
              {activeChat.title} {activeChat.premiumEmoji || ""}
            </div>
            <div className="mono" style={{ fontSize: 12.5, color: "var(--accent-bright)" }}>
              {activeChat.handle}
            </div>
            <p style={{ fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.6 }}>
              {activeChat.description}
            </p>
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              <button
                className="secondary-btn"
                style={{ height: 34 }}
                onClick={() => setModal("call-voice")}
              >
                <Phone size={14} /> {isFa ? "تماس" : "Call"}
              </button>
              <button
                className="secondary-btn"
                style={{ height: 34 }}
                onClick={() => setModal("stars")}
              >
                <Gift size={14} /> {isFa ? "هدیه دیجی" : "Digi Gift"}
              </button>
            </div>
          </div>

          {activeChat.e2eeFingerprint && (
            <div className="info-section">
              <div className="info-section-title">
                {isFa ? "اثر انگشت رمزنگاری سرتاسری E2EE" : "E2EE Key Fingerprint"}
              </div>
              <div
                className="mono card-tile"
                dir="ltr"
                style={{ fontSize: 11.5, color: "#c4b5fd", letterSpacing: "0.06em" }}
              >
                {activeChat.e2eeFingerprint}
              </div>
            </div>
          )}

          <div className="info-section">
            <div className="info-section-title">
              {isFa ? "فایل‌های رمزنگاری‌شده CyDrive" : "Shared CyDrive Files"}
            </div>
            {cydriveNodes
              .filter((n) => !n.isFolder)
              .slice(0, 4)
              .map((n) => (
                <a
                  key={n.id}
                  href={`/api/cydrive/${n.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="card-tile"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "9px 12px",
                    textDecoration: "none",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {n.name}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                      {formatBytes(n.sizeBytes)} {n.encrypted ? "• AES-256" : ""}
                    </div>
                  </div>
                  <Download size={14} style={{ color: "var(--accent-bright)", flexShrink: 0 }} />
                </a>
              ))}
          </div>
        </aside>
      )}

      {/* ==================== MODALS ==================== */}
      {modal === "premium" && user && (
        <DigiPremiumModal
          lang={lang}
          user={user}
          onClose={() => setModal(null)}
          onUpdateProfile={handleUpdateProfile}
          onToast={showToast}
        />
      )}

      {modal === "stars" && user && (
        <DigiStarsModal
          lang={lang}
          user={user}
          activeChat={activeChat}
          transactions={transactions}
          onClose={() => setModal(null)}
          onTopUp={async (amount) => {
            await fetch("/api/stars", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "topup", amount }),
            });
            await loadBootstrap();
            showToast(`+${amount} Digi Stars ✦`);
          }}
          onSendGift={async (gift) => {
            if (!activeChat) return;
            const res = await fetch("/api/stars", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "sendGift",
                chatId: activeChat.id,
                gift,
              }),
            });
            if (res.ok) {
              await Promise.all([loadMessages(activeChat.id), loadBootstrap()]);
              showToast(isFa ? `هدیه ${gift.title} ارسال شد 🎁` : `${gift.title} sent 🎁`);
            }
          }}
        />
      )}

      {(modal === "story-view" || modal === "story-create") && (
        <DigiStoriesModal
          lang={lang}
          stories={stories}
          initialIndex={storyStartIdx}
          createMode={modal === "story-create"}
          onClose={() => setModal(null)}
          onCreateStory={async (data) => {
            await fetch("/api/stories", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(data),
            });
            await loadBootstrap();
            showToast(isFa ? "Digi Story جدید منتشر شد ✦" : "Digi Story published ✦");
          }}
        />
      )}

      {(modal === "call-voice" || modal === "call-video") && activeChat && (
        <DigiCallModal
          lang={lang}
          chat={activeChat}
          videoInitial={modal === "call-video"}
          onClose={() => setModal(null)}
        />
      )}

      {modal === "apps" && (
        <DigiAppsServerModal
          lang={lang}
          diagnostics={diagnostics}
          onClose={() => setModal(null)}
          onToast={showToast}
        />
      )}

      {(modal === "settings" || modal === "auth" || modal === "new-chat") && user && (
        <DigiSettingsAuthModal
          lang={lang}
          theme={theme}
          user={user}
          authenticated={authenticated}
          initialTab={modal}
          onClose={() => setModal(null)}
          onChangeTheme={setTheme}
          onChangeLang={setLang}
          onAuthChange={loadBootstrap}
          onCreateChat={async (data: { title: string; kind: ChatKind; description: string }) => {
            const res = await fetch("/api/chats", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(data),
            });
            if (res.ok) {
              const json = (await res.json()) as { chat: DigiChat };
              await loadBootstrap();
              setActiveChatId(json.chat.id);
              setViewMode("chat");
              setMobileChatOpen(true);
              showToast(isFa ? `«${json.chat.title}» ساخته شد` : `Created ${json.chat.title}`);
            }
          }}
          onToast={showToast}
        />
      )}

      {toast && (
        <div className="digino-toast" role="status">
          <Sparkles size={15} style={{ color: "#a78bfa" }} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
