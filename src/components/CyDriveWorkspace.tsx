"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Folder,
  FolderPlus,
  Lock,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { CyDriveNode, Lang } from "@/lib/types";

interface CyDriveWorkspaceProps {
  lang: Lang;
  nodes: CyDriveNode[];
  cydriveConfigured: boolean;
  onRefresh: () => Promise<void>;
  onShareToChat: (node: CyDriveNode) => Promise<void>;
  onToast: (msg: string) => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function CyDriveWorkspace({
  lang,
  nodes,
  cydriveConfigured,
  onRefresh,
  onShareToChat,
  onToast,
}: CyDriveWorkspaceProps) {
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [encryptOn, setEncryptOn] = useState(true);
  const [passphrase, setPassphrase] = useState("");
  const [showBridgeCfg, setShowBridgeCfg] = useState(false);
  const [botToken, setBotToken] = useState("");
  const [chatId, setChatId] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const isFa = lang === "fa";

  const breadcrumbs = useMemo(() => {
    const trail: CyDriveNode[] = [];
    let cursor = currentFolderId;
    while (cursor) {
      const found = nodes.find((n) => n.id === cursor);
      if (!found) break;
      trail.unshift(found);
      cursor = found.parentId;
    }
    return trail;
  }, [nodes, currentFolderId]);

  const visibleNodes = useMemo(() => {
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return nodes.filter((n) => n.name.toLowerCase().includes(q));
    }
    return nodes.filter((n) => (n.parentId || null) === currentFolderId);
  }, [nodes, currentFolderId, search]);

  const stats = useMemo(() => {
    const files = nodes.filter((n) => !n.isFolder);
    const totalBytes = files.reduce((acc, f) => acc + f.sizeBytes, 0);
    const encryptedCount = files.filter((f) => f.encrypted).length;
    return {
      filesCount: files.length,
      foldersCount: nodes.filter((n) => n.isFolder).length,
      totalBytes,
      encryptedCount,
    };
  }, [nodes]);

  async function handleCreateFolder(e: React.FormEvent) {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const res = await fetch("/api/cydrive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newFolderName.trim(),
        parentId: currentFolderId,
        encrypted: encryptOn,
      }),
    });
    if (res.ok) {
      setNewFolderName("");
      setCreatingFolder(false);
      await onRefresh();
      onToast(isFa ? "پوشه جدید در CyDrive ساخته شد" : "Folder created in CyDrive");
    }
  }

  async function handleUploadFile(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (currentFolderId) fd.append("parentId", currentFolderId);
      fd.append("encrypt", String(encryptOn));
      if (passphrase.trim()) fd.append("passphrase", passphrase.trim());
      if (botToken.trim()) fd.append("botToken", botToken.trim());
      if (chatId.trim()) fd.append("chatId", chatId.trim());

      const res = await fetch("/api/cydrive", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        telegramUploaded?: boolean;
        error?: string;
      };
      if (!res.ok) {
        onToast(json.error || "Upload error");
        return;
      }
      await onRefresh();
      onToast(
        json.telegramUploaded
          ? isFa
            ? "فایل با AES-256 رمزنگاری و روی پل نامحدود CyDrive تلگرام آپلود شد!"
            : "Encrypted with AES-256 & uploaded to Telegram CyDrive bridge!"
          : isFa
          ? "فایل با رمزنگاری AES-256-GCM در Digi Cloud ذخیره شد ✦"
          : "File encrypted (AES-256-GCM) & stored in Digi Cloud ✦"
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/cydrive?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await onRefresh();
      onToast(isFa ? "آیتم از Digi Cloud حذف شد" : "Deleted from Digi Cloud");
    }
  }

  return (
    <div className="cydrive-stage">
      {/* Hero Banner */}
      <div className="cydrive-hero">
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <img
            src="/brand/cloud.webp"
            alt="Digi Cloud CyDrive"
            style={{
              width: 68,
              height: 68,
              borderRadius: 18,
              objectFit: "cover",
              boxShadow: "0 12px 32px rgba(75,107,255,0.35)",
            }}
          />
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <h1 style={{ fontSize: 20, fontWeight: 800 }}>
                {isFa ? "Digi Cloud — موتور ذخیره‌سازی CyDrive" : "Digi Cloud — CyDrive Vault"}
              </h1>
              <span className="pill-badge">
                <ShieldCheck size={13} />
                {cydriveConfigured || (botToken && chatId)
                  ? isFa
                    ? "پل تلگرام نامحدود متصل"
                    : "Telegram Bridge Live"
                  : isFa
                  ? "AES-256-GCM Zero-Knowledge"
                  : "AES-256-GCM Vault"}
              </span>
            </div>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
              {isFa
                ? `${stats.filesCount} فایل • ${stats.foldersCount} پوشه • ${formatSize(
                    stats.totalBytes
                  )} ذخیره‌شده (ظرفیت نامحدود با تکه کردن خودکار و هش SHA-256)`
                : `${stats.filesCount} files • ${stats.foldersCount} folders • ${formatSize(
                    stats.totalBytes
                  )} stored (Unlimited chunked VFS with SHA-256 deduplication)`}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button
            className="secondary-btn"
            onClick={() => setEncryptOn((v) => !v)}
            title="AES-256-GCM Encryption"
          >
            <Lock size={15} style={{ color: encryptOn ? "#34d399" : "var(--text-muted)" }} />
            {encryptOn
              ? isFa
                ? "رمزنگاری AES-256 روشن"
                : "AES-256 Active"
              : isFa
              ? "رمزنگاری خاموش"
              : "Encryption Off"}
          </button>

          <button className="secondary-btn" onClick={() => setShowBridgeCfg((v) => !v)}>
            <Settings2 size={15} />
            {isFa ? "اتصال ربات CyDrive" : "CyDrive Bridge"}
          </button>

          <button className="secondary-btn" onClick={() => setCreatingFolder((v) => !v)}>
            <FolderPlus size={15} />
            {isFa ? "پوشه جدید" : "New Folder"}
          </button>

          <button
            className="primary-btn"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
          >
            <UploadCloud size={16} />
            {uploading
              ? isFa
                ? "در حال رمزنگاری و آپلود..."
                : "Encrypting..."
              : isFa
              ? "آپلود فایل"
              : "Upload File"}
          </button>
          <input
            ref={fileRef}
            type="file"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleUploadFile(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {/* Optional Telegram Bot Bridge Runtime Config */}
      {showBridgeCfg && (
        <div className="card-tile" style={{ display: "grid", gap: 10 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>
            {isFa
              ? "اتصال مستقیم به کانال ذخیره‌سازی نامحدود تلگرام (معماری thecynetx/CyDrive)"
              : "Direct Unlimited Telegram Channel Bridge (thecynetx/CyDrive architecture)"}
          </div>
          <p style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
            {isFa
              ? "برای ذخیره نامحدود فایل‌ها روی کانال خصوصی خودتان، متغیرهای CYDRIVE_BOT_TOKEN و CYDRIVE_STORAGE_CHAT_ID را در Vercel ست کنید یا همین‌جا به‌صورت موقت وارد کنید:"
              : "Configure CYDRIVE_BOT_TOKEN & CYDRIVE_STORAGE_CHAT_ID in Vercel env vars, or test live right here:"}
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
            <input
              className="field-input mono"
              placeholder="Bot Token (from @BotFather)"
              type="password"
              value={botToken}
              onChange={(e) => setBotToken(e.target.value)}
            />
            <input
              className="field-input mono"
              placeholder="Storage Chat/Channel ID (e.g. -100123456789)"
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
            />
            <input
              className="field-input"
              placeholder={isFa ? "کلید رمزنگاری دلخواه AES-256 (اختیاری)" : "Custom AES-256 Passphrase (optional)"}
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* New Folder Bar */}
      {creatingFolder && (
        <form onSubmit={handleCreateFolder} className="card-tile" style={{ display: "flex", gap: 10 }}>
          <input
            className="field-input"
            placeholder={isFa ? "نام پوشه جدید در درخت فایل CyDrive..." : "New VFS folder name..."}
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            autoFocus
          />
          <button type="submit" className="primary-btn">
            {isFa ? "ساخت پوشه" : "Create"}
          </button>
        </form>
      )}

      {/* Breadcrumbs + Search */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
          <button
            className="secondary-btn"
            style={{ height: 34, padding: "0 11px" }}
            onClick={() => setCurrentFolderId(null)}
          >
            {isFa ? "درایو اصلی (Y:)" : "Root Drive (Y:)"}
          </button>
          {breadcrumbs.map((b) => (
            <React.Fragment key={b.id}>
              {isFa ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
              <button
                className="secondary-btn"
                style={{ height: 34, padding: "0 11px" }}
                onClick={() => setCurrentFolderId(b.id)}
              >
                {b.name}
              </button>
            </React.Fragment>
          ))}
        </div>

        <div className="search-pill" style={{ maxWidth: 280 }}>
          <Search size={15} style={{ color: "var(--text-muted)" }} />
          <input
            placeholder={isFa ? "جستجو در فایل‌های CyDrive..." : "Search CyDrive VFS..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Files & Folders Grid */}
      <div className="cydrive-grid">
        {visibleNodes.map((node) => (
          <div key={node.id} className="cydrive-card">
            <div
              style={{ display: "flex", alignItems: "center", gap: 11, cursor: node.isFolder ? "pointer" : "default" }}
              onClick={() => {
                if (node.isFolder) setCurrentFolderId(node.id);
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: node.isFolder
                    ? "linear-gradient(135deg, rgba(75,107,255,0.22), rgba(124,58,237,0.28))"
                    : "rgba(75,107,255,0.12)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--accent-bright)",
                  flexShrink: 0,
                }}
              >
                {node.isFolder ? <Folder size={22} /> : <FileText size={20} />}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 700,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                  title={node.name}
                >
                  {node.name}
                </div>
                <div style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 2 }}>
                  {node.isFolder
                    ? isFa
                      ? "پوشه سلسله‌مراتبی"
                      : "VFS Folder"
                    : `${formatSize(node.sizeBytes)} • ${node.chunksCount} chunk`}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, flexWrap: "wrap" }}>
              <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                {node.encrypted && (
                  <span className="pill-badge" style={{ fontSize: 10 }}>
                    <Lock size={10} /> AES-256
                  </span>
                )}
                {!node.isFolder && node.sha256 && (
                  <span className="mono" style={{ fontSize: 10, color: "var(--text-muted)" }}>
                    #{node.sha256.slice(0, 8)}
                  </span>
                )}
              </div>

              <div style={{ display: "flex", gap: 4 }}>
                {!node.isFolder && (
                  <>
                    <button
                      className="icon-circle-btn"
                      style={{ width: 30, height: 30 }}
                      title={isFa ? "ارسال در چت فعلی" : "Send to active chat"}
                      onClick={() => void onShareToChat(node)}
                    >
                      <Send size={14} />
                    </button>
                    <a
                      href={`/api/cydrive/${node.id}${
                        passphrase ? `?passphrase=${encodeURIComponent(passphrase)}` : ""
                      }`}
                      target="_blank"
                      rel="noreferrer"
                      className="icon-circle-btn"
                      style={{ width: 30, height: 30 }}
                      title={isFa ? "رمزگشایی و دانلود" : "Decrypt & Download"}
                    >
                      <Download size={14} />
                    </a>
                  </>
                )}
                <button
                  className="icon-circle-btn"
                  style={{ width: 30, height: 30, color: "var(--danger)" }}
                  title={isFa ? "حذف" : "Delete"}
                  onClick={() => void handleDelete(node.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {visibleNodes.length === 0 && (
        <div
          className="card-tile"
          style={{ textAlign: "center", padding: 38, color: "var(--text-secondary)" }}
        >
          {isFa
            ? "این پوشه خالی است. روی «آپلود فایل» کلیک کنید تا فایل شما با رمزنگاری AES-256-GCM ذخیره شود."
            : "This folder is empty. Click Upload File to encrypt with AES-256-GCM and store it."}
        </div>
      )}
    </div>
  );
}
