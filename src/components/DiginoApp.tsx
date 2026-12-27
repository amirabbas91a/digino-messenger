"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BarChart2,
  BellOff,
  CheckCheck,
  Download,
  Info,
  Lock,
  Megaphone,
  MessageSquare,
  Mic,
  Paperclip,
  Pencil,
  Pin,
  Plus,
  Reply,
  Search,
  Send,
  Server,
  Settings,
  Shield,
  Smile,
  Sparkles,
  Square,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { DIGI_FOLDERS, STRINGS } from "@/lib/i18n";
import type {
  CyDriveNode,
  DigiChat,
  DigiMessage,
  DigiStory,
  DigiUser,
  Lang,
  ServerDiagnostics,
  ThemeId,
} from "@/lib/types";
import { AuthGate } from "./AuthGate";
import { CyDriveWorkspace } from "./CyDriveWorkspace";
import {
  DigiAppsServerModal,
  DigiPremiumModal,
  DigiSettingsModal,
  DigiStoriesModal,
  NewChatDirectoryModal,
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
  if (chat.kind === "secret") return "/brand/secret.webp";
  return null;
}

export function DiginoApp() {
  const [lang, setLang] = useState<Lang>("fa");
  const [theme, setTheme] = useState<ThemeId>("obsidian-violet");
  const [booting, setBooting] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState<DigiUser | null>(null);
  const [chats, setChats] = useState<DigiChat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string>("");
  const [messages, setMessages] = useState<DigiMessage[]>([]);
  const [stories, setStories] = useState<DigiStory[]>([]);
  const [cydriveNodes, setCydriveNodes] = useState<CyDriveNode[]>([]);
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

  // Real microphone voice recording
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const recordStartRef = useRef<number>(0);

  // Add member input inside Info Drawer
  const [memberUsername, setMemberUsername] = useState("");

  // Spoiler toggles
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});

  // Modals
  const [modal, setModal] = useState<
    null | "directory" | "premium" | "apps" | "settings" | "story-view" | "story-create"
  >(null);
  const [storyStartIdx, setStoryStartIdx] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const fileUploadRef = useRef<HTMLInputElement | null>(null);
  const lastTypingSentRef = useRef<number>(0);

  const t = STRINGS[lang];
  const isFa = lang === "fa";

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
    document.documentElement.setAttribute("data-theme", theme);
  }, [lang, theme]);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch("/api/bootstrap", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      setUser(data.user || null);
      const nextChats: DigiChat[] = data.chats || [];
      setChats(nextChats);
      setStories(data.stories || []);
      setCydriveNodes(data.cydriveNodes || []);
      setDiagnostics(data.diagnostics || null);
      setActiveChatId((prev) =>
        prev && nextChats.some((c) => c.id === prev)
          ? prev
          : nextChats[0]?.id || ""
      );
    } finally {
      setBooting(false);
    }
  }, []);

  const loadMessages = useCallback(async (chatId: string) => {
    if (!chatId) return;
    const res = await fetch(`/api/chats/${encodeURIComponent(chatId)}/messages`, {
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = await res.json();
    setMessages(data.messages || []);
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (authenticated && activeChatId) {
      void loadMessages(activeChatId);
    }
  }, [authenticated, activeChatId, loadMessages]);

  // Real-time background sync every 2.5 seconds while tab is visible
  useEffect(() => {
    if (!authenticated) return;
    const interval = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void loadBootstrap();
      if (activeChatId && viewMode === "chat") {
        void loadMessages(activeChatId);
      }
    }, 2500);
    return () => clearInterval(interval);
  }, [authenticated, activeChatId, viewMode, loadBootstrap, loadMessages]);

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
        c.kind === activeFolder ||
        (activeFolder === "dm" && (c.kind === "dm" || c.kind === "saved"));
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

  function notifyTyping() {
    if (!activeChat) return;
    const now = Date.now();
    if (now - lastTypingSentRef.current < 3000) return;
    lastTypingSentRef.current = now;
    void fetch(`/api/chats/${encodeURIComponent(activeChat.id)}/typing`, {
      method: "POST",
    });
  }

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
    } else {
      const json = (await res.json()) as { error?: string };
      showToast(json.error || "Send failed");
    }
  }

  async function startRealVoiceRecording() {
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast(isFa ? "مرورگر شما از ضبط صوت پشتیبانی نمی‌کند" : "Microphone recording unavailable");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      voiceChunksRef.current = [];
      recordStartRef.current = Date.now();
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (!activeChat || voiceChunksRef.current.length === 0) return;
        const duration = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000));
        const blob = new Blob(voiceChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const file = new File([blob], `voice-${Date.now()}.webm`, { type: blob.type });
        const fd = new FormData();
        fd.append("file", file);
        fd.append("encrypt", "true");
        const upRes = await fetch("/api/cydrive", { method: "POST", body: fd });
        const upJson = (await upRes.json()) as { node?: CyDriveNode };
        if (!upRes.ok || !upJson.node) {
          showToast(isFa ? "خطا در آپلود پیام صوتی" : "Voice upload failed");
          return;
        }
        await fetch(`/api/chats/${encodeURIComponent(activeChat.id)}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "voice",
            text: "",
            voiceDurationSec: duration,
            voiceNodeId: upJson.node.id,
          }),
        });
        await Promise.all([loadMessages(activeChat.id), loadBootstrap()]);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingVoice(true);
    } catch {
      showToast(isFa ? "دسترسی به میکروفن تایید نشد" : "Microphone permission denied");
    }
  }

  function stopRealVoiceRecording(cancel = false) {
    if (cancel) voiceChunksRef.current = [];
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setRecordingVoice(false);
  }

  async function handleAttachFile(file: File) {
    if (!activeChat) return;
    showToast(isFa ? "در حال رمزنگاری AES-256 و آپلود..." : "Encrypting with AES-256 & uploading...");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("encrypt", "true");
    const upRes = await fetch("/api/cydrive", { method: "POST", body: fd });
    const upJson = (await upRes.json()) as { node?: CyDriveNode; error?: string };
    if (!upRes.ok || !upJson.node) {
      showToast(upJson.error || "Upload failed");
      return;
    }

    const isImg = file.type.startsWith("image/");
    await fetch(`/api/chats/${encodeURIComponent(activeChat.id)}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: isImg ? "image" : "file",
        text: "",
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
    extra?: { emoji?: string; optionId?: string }
  ) {
    if (!activeChat) return;
    await fetch(`/api/chats/${encodeURIComponent(activeChat.id)}/messages`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, messageId, ...extra }),
    });
    await loadMessages(activeChat.id);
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

  async function handleLogout() {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setAuthenticated(false);
    setUser(null);
    setChats([]);
    setMessages([]);
    setModal(null);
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
          {parts.map((part, idx) =>
            part.startsWith("||") && part.endsWith("||") ? (
              <span
                key={idx}
                className={`spoiler-mask ${revealed ? "revealed" : ""}`}
                onClick={() =>
                  setRevealedSpoilers((s) => ({ ...s, [msg.id]: !s[msg.id] }))
                }
              >
                {part.slice(2, -2)}
              </span>
            ) : (
              <React.Fragment key={idx}>{part}</React.Fragment>
            )
          )}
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

  if (booting) {
    return (
      <div
        style={{
          height: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          background: "var(--bg-void)",
        }}
      >
        <img src="/brand/logo.webp" alt="Digino" style={{ width: 68, height: 68, borderRadius: 20 }} />
        <span style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>Digino</span>
      </div>
    );
  }

  if (!authenticated || !user) {
    return (
      <AuthGate
        lang={lang}
        onChangeLang={setLang}
        onSuccess={loadBootstrap}
        dbConnected={Boolean(diagnostics?.databaseConnected)}
      />
    );
  }

  const canSendInActiveChat =
    activeChat &&
    !(activeChat.kind === "channel" && activeChat.role === "member");

  return (
    <div className={`digino-shell ${mobileChatOpen ? "mobile-chat-open" : ""}`}>
      {/* ==================== 1. FOLDER RAIL ==================== */}
      <aside className="folder-rail" aria-label="Digino Rail">
        <button
          className="brand-orb-btn"
          title={`@${user.username}`}
          onClick={() => setModal("settings")}
        >
          <img src={getAppIconSrc(user.customAppIcon)} alt="Digino" />
        </button>

        <div className="rail-scroll">
          {DIGI_FOLDERS.map((f) => {
            const unread = chats
              .filter(
                (c) =>
                  f.id === "all" ||
                  c.kind === f.id ||
                  (f.id === "dm" && (c.kind === "dm" || c.kind === "saved"))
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

          <button
            className={`rail-item ${viewMode === "cydrive" ? "active" : ""}`}
            onClick={() => {
              setViewMode("cydrive");
              setMobileChatOpen(true);
            }}
            title="Digi Cloud (CyDrive)"
          >
            <img src="/brand/cloud.webp" alt="CyDrive" className="rail-img-icon" />
            <span className="rail-label">{t.digiCloud}</span>
          </button>

          <button
            className="rail-item"
            onClick={() => setModal("premium")}
            title="Digi Premium"
          >
            <img src="/brand/premium.webp" alt="Digi Premium" className="rail-img-icon" />
            <span className="rail-label">{t.digiPremium}</span>
          </button>

          <button
            className="rail-item"
            onClick={() => setModal("apps")}
            title={t.digiApps}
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

      {/* ==================== 2. CHAT LIST SIDEBAR ==================== */}
      <section className="chat-sidebar" aria-label="Chats">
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
            onClick={() => setModal("directory")}
          >
            <Plus size={18} />
          </button>
        </div>

        {/* Real User Stories Strip */}
        <div className="stories-bar">
          <button className="story-chip" onClick={() => setModal("story-create")}>
            <div className="story-ring add-ring">
              <div className="story-inner" style={{ background: user.avatarColor }}>
                {user.avatarInitials}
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
                  {st.authorInitials}
                </div>
              </div>
              <span className="story-name">{st.authorName}</span>
            </button>
          ))}
        </div>

        {/* Chats List */}
        <div className="chat-list">
          {filteredChats.map((chat) => {
            const isSelected = viewMode === "chat" && activeChat?.id === chat.id;
            const brandImg = getChatBrandImage(chat);
            const isTyping = (chat.typingUsers?.length || 0) > 0;
            return (
              <button
                key={chat.id}
                className={`chat-row ${isSelected ? "active" : ""}`}
                onClick={() => {
                  setViewMode("chat");
                  setActiveChatId(chat.id);
                  setMobileChatOpen(true);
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
                      {chat.isPremium && chat.premiumEmoji && (
                        <span className="digi-star-badge">{chat.premiumEmoji}</span>
                      )}
                    </div>
                    <span className="chat-time">{formatClock(chat.lastMessageAt)}</span>
                  </div>

                  <div className="chat-row-bottom">
                    <span
                      className="chat-preview"
                      style={isTyping ? { color: "var(--accent-bright)" } : undefined}
                    >
                      {isTyping ? t.typing : chat.lastMessageText}
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      {chat.pinned && <Pin size={12} style={{ color: "var(--text-muted)" }} />}
                      {chat.unreadCount > 0 && (
                        <span className="unread-pill">{chat.unreadCount}</span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}

          <button
            className="secondary-btn"
            style={{ margin: "10px 4px", height: 38 }}
            onClick={() => setModal("directory")}
          >
            <UserPlus size={15} />
            {isFa ? "شروع گفتگوی جدید با @کاربر" : "Start Chat with @user"}
          </button>
        </div>
      </section>

      {/* ==================== 3. MAIN STAGE ==================== */}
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
                <img src="/brand/cloud.webp" alt="CyDrive" style={{ width: 34, height: 34, borderRadius: 10 }} />
                <div>
                  <div className="stage-title">Digi Cloud (CyDrive)</div>
                  <div className="stage-subtitle">
                    {isFa ? "فضای ابری اختصاصی رمزنگاری‌شده با AES-256-GCM" : "Private AES-256-GCM Encrypted Cloud"}
                  </div>
                </div>
              </div>
              <button className="secondary-btn" style={{ height: 34 }} onClick={() => setViewMode("chat")}>
                {isFa ? "بازگشت به گفتگوها" : "Back to Chats"}
              </button>
            </header>

            <CyDriveWorkspace
              lang={lang}
              nodes={cydriveNodes}
              cydriveConfigured={Boolean(diagnostics?.cydriveBridgeActive)}
              onRefresh={loadBootstrap}
              onShareToChat={async (node) => {
                if (!activeChat) return;
                const isImg = node.mimeType.startsWith("image/");
                await fetch(`/api/chats/${encodeURIComponent(activeChat.id)}/messages`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    kind: isImg ? "image" : "file",
                    text: "",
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
                });
                setViewMode("chat");
                await Promise.all([loadMessages(activeChat.id), loadBootstrap()]);
                showToast(isFa ? `فایل به «${activeChat.title}» ارسال شد` : `Sent to ${activeChat.title}`);
              }}
              onToast={showToast}
            />
          </>
        ) : (
          activeChat && (
            <>
              {/* Header */}
              <header className="stage-header">
                <div className="stage-header-info" onClick={() => setShowInfoDrawer((v) => !v)}>
                  <button
                    className="icon-circle-btn mobile-back-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMobileChatOpen(false);
                    }}
                  >
                    <ArrowRight size={19} />
                  </button>

                  <div className="avatar-circle sm" style={{ background: activeChat.avatarColor }}>
                    {getChatBrandImage(activeChat) ? (
                      <img src={getChatBrandImage(activeChat)!} alt={activeChat.title} className="avatar-img" />
                    ) : (
                      activeChat.avatarInitials
                    )}
                    {activeChat.online && <span className="online-dot" />}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div className="stage-title">
                      <span>{activeChat.title}</span>
                      {activeChat.isPremium && activeChat.premiumEmoji && (
                        <span className="digi-star-badge">{activeChat.premiumEmoji}</span>
                      )}
                      {user.ghostMode && <span className="pill-badge" style={{ fontSize: 10 }}>Ghost</span>}
                    </div>
                    <div className="stage-subtitle">
                      {(activeChat.typingUsers?.length || 0) > 0
                        ? `${activeChat.typingUsers!.join("، ")} ${t.typing}`
                        : activeChat.kind === "channel" || activeChat.kind === "group"
                        ? `${activeChat.membersCount} ${t.members}`
                        : activeChat.kind === "secret"
                        ? `${t.secretChat} • ${activeChat.selfDestructSec || 30}s`
                        : activeChat.kind === "saved"
                        ? t.savedCloud
                        : activeChat.online
                        ? t.online
                        : t.offline}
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
                    title={isFa ? "جستجو در چت" : "Search"}
                    onClick={() => {
                      setMsgSearchOpen((v) => !v);
                      setMsgSearch("");
                    }}
                  >
                    <Search size={18} />
                  </button>
                  <button
                    className="icon-circle-btn"
                    title={isFa ? "اطلاعات گفتگو" : "Chat Info"}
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
                    <img src="/brand/secret.webp" alt="Secret" style={{ width: 20, height: 20, borderRadius: 5 }} />
                    <span>
                      {isFa
                        ? `گفتگوی محرمانه E2EE • حذف خودکار: ${activeChat.selfDestructSec || 30} ثانیه`
                        : `Secret Chat E2EE • Self-destruct: ${activeChat.selfDestructSec || 30}s`}
                    </span>
                  </div>
                  <span className="mono" style={{ fontSize: 11, color: "#c4b5fd" }}>
                    {activeChat.e2eeFingerprint?.slice(0, 19)}
                  </span>
                </div>
              )}

              {/* Pinned Message */}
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
                {visibleMessages.length === 0 && (
                  <div
                    className="system-pill"
                    style={{ alignSelf: "center", marginTop: 40, padding: "10px 18px" }}
                  >
                    {isFa ? "هنوز پیامی ارسال نشده است. اولین پیام را بنویسید." : "No messages yet. Say hello."}
                  </div>
                )}

                {visibleMessages.map((msg) => {
                  if (msg.kind === "system") {
                    return (
                      <div key={msg.id} className="msg-row system">
                        <div className="system-pill">{msg.text}</div>
                      </div>
                    );
                  }
                  const isMine = msg.senderId === user.id;

                  return (
                    <div key={msg.id} className={`msg-row ${isMine ? "outgoing" : "incoming"}`}>
                      <div className="msg-actions-bar">
                        {["👍", "❤️", "🔥"].map((em) => (
                          <button
                            key={em}
                            className="msg-action-mini"
                            onClick={() => void handleMessageAction(msg.id, "react", { emoji: em })}
                          >
                            {em}
                          </button>
                        ))}
                        <button className="msg-action-mini" title="Reply" onClick={() => setReplyTo(msg)}>
                          <Reply size={13} />
                        </button>
                        <button className="msg-action-mini" title="Pin" onClick={() => void handleMessageAction(msg.id, "pin")}>
                          <Pin size={13} />
                        </button>
                        {isMine && msg.kind === "text" && (
                          <button
                            className="msg-action-mini"
                            title="Edit"
                            onClick={() => {
                              setEditingMsg(msg);
                              setDraft(msg.text);
                            }}
                          >
                            <Pencil size={13} />
                          </button>
                        )}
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
                        {!isMine && activeChat.kind !== "dm" && activeChat.kind !== "secret" && (
                          <div className="msg-sender">
                            <span>{msg.senderName}</span>
                            {msg.senderPremium && msg.senderEmoji && <span>{msg.senderEmoji}</span>}
                          </div>
                        )}

                        {msg.replyPreview && (
                          <div className="msg-reply-box">
                            <div style={{ fontWeight: 700 }}>{msg.replyPreview.senderName}</div>
                            <div style={{ opacity: 0.8 }}>{msg.replyPreview.text}</div>
                          </div>
                        )}

                        {/* REAL AUDIO VOICE MESSAGE */}
                        {msg.kind === "voice" && msg.voiceNodeId && (
                          <div style={{ display: "grid", gap: 6, minWidth: 230 }}>
                            <audio
                              controls
                              src={`/api/cydrive/${msg.voiceNodeId}`}
                              style={{ width: "100%", height: 34 }}
                            />
                            <div style={{ fontSize: 11, opacity: 0.75 }}>
                              {isFa ? "پیام صوتی رمزنگاری‌شده" : "Encrypted Voice Note"} •{" "}
                              {msg.voiceDurationSec || 1}s
                            </div>
                          </div>
                        )}

                        {/* REAL INLINE IMAGE */}
                        {msg.kind === "image" && msg.fileMeta && (
                          <div style={{ display: "grid", gap: 6 }}>
                            <a
                              href={`/api/cydrive/${msg.fileMeta.nodeId}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <img
                                src={`/api/cydrive/${msg.fileMeta.nodeId}`}
                                alt={msg.fileMeta.fileName}
                                style={{
                                  maxWidth: "100%",
                                  maxHeight: 340,
                                  borderRadius: 12,
                                  display: "block",
                                }}
                              />
                            </a>
                            <div style={{ fontSize: 11, opacity: 0.75 }}>
                              {msg.fileMeta.fileName} ({formatBytes(msg.fileMeta.fileSize)})
                            </div>
                          </div>
                        )}

                        {/* REAL ENCRYPTED CYDRIVE FILE */}
                        {msg.kind === "file" && msg.fileMeta && (
                          <div className="file-card">
                            <img src="/brand/cloud.webp" alt="File" className="file-card-icon" />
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
                              <div style={{ fontSize: 11.5, opacity: 0.78 }}>
                                {formatBytes(msg.fileMeta.fileSize)} • AES-256-GCM
                              </div>
                            </div>
                            <a
                              href={`/api/cydrive/${msg.fileMeta.nodeId}`}
                              target="_blank"
                              rel="noreferrer"
                              className="voice-play-btn"
                              title="Decrypt & Download"
                            >
                              <Download size={16} />
                            </a>
                          </div>
                        )}

                        {/* REAL POLL */}
                        {msg.kind === "poll" && msg.poll && (
                          <div className="poll-card">
                            <div style={{ fontWeight: 700, fontSize: 14 }}>{msg.poll.question}</div>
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
                                    void handleMessageAction(msg.id, "vote", { optionId: opt.id })
                                  }
                                >
                                  <div className="poll-option-fill" style={{ width: `${pct}%` }} />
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
                              {msg.poll.totalVotes} {isFa ? "رأی" : "votes"}
                            </div>
                          </div>
                        )}

                        {msg.kind === "text" && renderMessageText(msg)}

                        {msg.reactions.length > 0 && (
                          <div className="reactions-row">
                            {msg.reactions.map((rx) => (
                              <button
                                key={rx.emoji}
                                className={`reaction-pill ${rx.reactedByMe ? "active" : ""}`}
                                onClick={() =>
                                  void handleMessageAction(msg.id, "react", { emoji: rx.emoji })
                                }
                              >
                                <span>{rx.emoji}</span>
                                <span>{rx.count}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="msg-meta">
                          {msg.silent && <BellOff size={11} />}
                          {msg.edited && <span>{t.edited}</span>}
                          <span>{formatClock(msg.createdAt)}</span>
                          {isMine && <CheckCheck size={14} style={{ color: "#93c5fd" }} />}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={feedEndRef} />
              </div>

              {/* COMPOSER */}
              {canSendInActiveChat ? (
                <div className="composer-dock">
                  {showPollMaker && (
                    <form onSubmit={handleSendPoll} className="card-tile" style={{ display: "grid", gap: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: 13, fontWeight: 700 }}>
                          {isFa ? "ساخت نظرسنجی" : "Create Poll"}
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
                    <div className="card-tile" style={{ display: "flex", gap: 6, flexWrap: "wrap", padding: "8px 12px" }}>
                      {["👍", "❤️", "🔥", "😂", "🙏", "👏", "🎉", "✨", "⚡", "💜", "👌", "🤝"].map((em) => (
                        <button
                          key={em}
                          className="secondary-btn"
                          style={{ width: 36, height: 34, padding: 0, fontSize: 16 }}
                          onClick={() => setDraft((d) => d + em)}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  )}

                  {(replyTo || editingMsg) && (
                    <div className="reply-bar">
                      <div>
                        <div style={{ fontWeight: 700, color: "var(--accent-bright)" }}>
                          {editingMsg
                            ? isFa
                              ? "ویرایش پیام"
                              : "Edit message"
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
                          setDraft("");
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
                      title={isFa ? "ارسال فایل یا عکس (رمزنگاری CyDrive)" : "Attach File / Image"}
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
                          color: "var(--danger)",
                          fontWeight: 700,
                        }}
                      >
                        <span>
                          ● {isFa ? "در حال ضبط صدا" : "Recording"} 0:{String(recordSec).padStart(2, "0")}
                        </span>
                        <button
                          type="button"
                          className="secondary-btn"
                          style={{ height: 30, marginInlineStart: "auto" }}
                          onClick={() => stopRealVoiceRecording(true)}
                        >
                          {isFa ? "لغو" : "Cancel"}
                        </button>
                      </div>
                    ) : (
                      <input
                        className="composer-input"
                        placeholder={t.composerPlaceholder}
                        value={draft}
                        onChange={(e) => {
                          setDraft(e.target.value);
                          notifyTyping();
                        }}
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
                      title={isFa ? "نظرسنجی" : "Poll"}
                      onClick={() => setShowPollMaker((v) => !v)}
                    >
                      <BarChart2 size={17} />
                    </button>

                    {draft.trim() ? (
                      <button type="submit" className="send-fab" title={t.send}>
                        <Send size={17} />
                      </button>
                    ) : recordingVoice ? (
                      <button
                        type="button"
                        className="send-fab"
                        title={isFa ? "توقف و ارسال صدا" : "Stop & Send"}
                        onClick={() => stopRealVoiceRecording(false)}
                      >
                        <Square size={15} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="send-fab"
                        title={isFa ? "ضبط پیام صوتی" : "Record Voice"}
                        onClick={() => void startRealVoiceRecording()}
                      >
                        <Mic size={17} />
                      </button>
                    )}
                  </form>
                </div>
              ) : (
                <div className="composer-dock">
                  <div className="card-tile" style={{ textAlign: "center", fontSize: 13, color: "var(--text-secondary)" }}>
                    {isFa ? "فقط مدیران این کانال مجاز به ارسال پیام هستند." : "Only channel admins can post messages."}
                  </div>
                </div>
              )}
            </>
          )
        )}
      </main>

      {/* ==================== 4. INFO DRAWER ==================== */}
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
            <span style={{ fontSize: 14, fontWeight: 700 }}>{isFa ? "اطلاعات گفتگو" : "Chat Info"}</span>
            <button className="icon-circle-btn" onClick={() => setShowInfoDrawer(false)}>
              <X size={17} />
            </button>
          </div>

          <div className="info-hero">
            <div className="avatar-circle lg" style={{ background: activeChat.avatarColor }}>
              {getChatBrandImage(activeChat) ? (
                <img src={getChatBrandImage(activeChat)!} alt={activeChat.title} className="avatar-img" />
              ) : (
                activeChat.avatarInitials
              )}
            </div>
            <div style={{ fontSize: 17, fontWeight: 800 }}>{activeChat.title}</div>
            {activeChat.handle && (
              <div className="mono" style={{ fontSize: 12.5, color: "var(--accent-bright)" }}>
                {activeChat.handle}
              </div>
            )}
            {activeChat.description && (
              <p style={{ fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                {activeChat.description}
              </p>
            )}
          </div>

          {(activeChat.kind === "group" || activeChat.kind === "channel") && (
            <div className="info-section">
              <div className="info-section-title">
                {isFa ? "افزودن عضو جدید با @username" : "Add Member by @username"}
              </div>
              <form
                style={{ display: "flex", gap: 6 }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!memberUsername.trim()) return;
                  const res = await fetch("/api/chats", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "addMember",
                      chatId: activeChat.id,
                      username: memberUsername.trim(),
                    }),
                  });
                  const json = (await res.json()) as { ok?: boolean; error?: string };
                  if (!res.ok) {
                    showToast(json.error || "Error");
                    return;
                  }
                  setMemberUsername("");
                  await loadBootstrap();
                  showToast(isFa ? "عضو جدید اضافه شد" : "Member added");
                }}
              >
                <input
                  className="field-input mono"
                  dir="ltr"
                  style={{ height: 36 }}
                  placeholder="@username"
                  value={memberUsername}
                  onChange={(e) => setMemberUsername(e.target.value)}
                />
                <button type="submit" className="primary-btn" style={{ height: 36, padding: "0 12px" }}>
                  <UserPlus size={15} />
                </button>
              </form>
            </div>
          )}

          {activeChat.e2eeFingerprint && (
            <div className="info-section">
              <div className="info-section-title">{isFa ? "اثر انگشت کلید E2EE" : "E2EE Key Fingerprint"}</div>
              <div className="mono card-tile" dir="ltr" style={{ fontSize: 11.5, color: "#c4b5fd" }}>
                {activeChat.e2eeFingerprint}
              </div>
            </div>
          )}
        </aside>
      )}

      {/* ==================== MODALS ==================== */}
      {modal === "directory" && (
        <NewChatDirectoryModal
          lang={lang}
          onClose={() => setModal(null)}
          onOpenChat={async (chat) => {
            await loadBootstrap();
            setActiveChatId(chat.id);
            setViewMode("chat");
            setMobileChatOpen(true);
          }}
          onToast={showToast}
        />
      )}

      {modal === "premium" && (
        <DigiPremiumModal
          lang={lang}
          user={user}
          onClose={() => setModal(null)}
          onUpdateProfile={handleUpdateProfile}
          onToast={showToast}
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
            showToast(isFa ? "استوری منتشر شد" : "Story published");
          }}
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

      {modal === "settings" && (
        <DigiSettingsModal
          lang={lang}
          theme={theme}
          user={user}
          onClose={() => setModal(null)}
          onChangeTheme={setTheme}
          onChangeLang={setLang}
          onUpdateProfile={handleUpdateProfile}
          onLogout={handleLogout}
          onToast={showToast}
        />
      )}

      {toast && (
        <div className="digino-toast" role="status">
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
