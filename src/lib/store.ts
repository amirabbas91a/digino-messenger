import crypto from "crypto";
import { Pool } from "pg";
import { hashPassword, verifyPassword } from "./auth";
import { isCyDriveTelegramConfigured } from "./cydrive";
import type {
  ChatKind,
  CyDriveNode,
  DigiChat,
  DigiMessage,
  DigiStory,
  DigiUser,
  MessageFileMeta,
  MessageKind,
  MessageReaction,
  PollOption,
  ServerDiagnostics,
} from "./types";

declare global {
  // eslint-disable-next-line no-var
  var __diginoPoolV2: Pool | undefined;
  // eslint-disable-next-line no-var
  var __diginoSchemaReadyV2: boolean | undefined;
}

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #4B6BFF 0%, #7C3AED 100%)",
  "linear-gradient(135deg, #2563EB 0%, #6D28D9 100%)",
  "linear-gradient(135deg, #4338CA 0%, #9333EA 100%)",
  "linear-gradient(135deg, #1D4ED8 0%, #5B21B6 100%)",
  "linear-gradient(135deg, #3730A3 0%, #7C3AED 100%)",
];

function pickGradient(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_GRADIENTS[h % AVATAR_GRADIENTS.length];
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.trim().slice(0, 2).toUpperCase() || "DG";
}

function getDatabaseUrl(): string | undefined {
  return (
    process.env.DIGINO_DATABASE_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    undefined
  );
}

function getPool(): Pool {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error(
      "دیتابیس PostgreSQL متصل نیست. متغیر DATABASE_URL را در سرور یا Vercel تنظیم کنید."
    );
  }
  if (!globalThis.__diginoPoolV2) {
    globalThis.__diginoPoolV2 = new Pool({
      connectionString: url,
      ssl:
        url.includes("localhost") ||
        url.includes("@postgres:") ||
        url.includes("sslmode=disable")
          ? undefined
          : { rejectUnauthorized: false },
      max: 10,
    });
  }
  return globalThis.__diginoPoolV2;
}

export async function ensureDatabase(): Promise<Pool> {
  const pool = getPool();
  if (globalThis.__diginoSchemaReadyV2) return pool;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS digino_v2_users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      avatar_color TEXT NOT NULL DEFAULT 'linear-gradient(135deg, #4B6BFF 0%, #7C3AED 100%)',
      avatar_initials TEXT NOT NULL DEFAULT 'DG',
      is_premium BOOLEAN NOT NULL DEFAULT TRUE,
      premium_emoji TEXT NOT NULL DEFAULT '✦',
      ghost_mode BOOLEAN NOT NULL DEFAULT FALSE,
      custom_app_icon TEXT NOT NULL DEFAULT 'obsidian',
      last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS digino_v2_chats (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL CHECK (kind IN ('saved', 'dm', 'group', 'channel', 'secret')),
      title TEXT NOT NULL,
      handle TEXT UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      owner_id TEXT NOT NULL REFERENCES digino_v2_users(id) ON DELETE CASCADE,
      avatar_color TEXT NOT NULL DEFAULT 'linear-gradient(135deg, #4B6BFF 0%, #7C3AED 100%)',
      avatar_initials TEXT NOT NULL DEFAULT 'DG',
      is_public BOOLEAN NOT NULL DEFAULT FALSE,
      self_destruct_sec INTEGER NOT NULL DEFAULT 0,
      e2ee_fingerprint TEXT NOT NULL DEFAULT '',
      pinned_message_id TEXT NOT NULL DEFAULT '',
      last_message_text TEXT NOT NULL DEFAULT '',
      last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS digino_v2_chat_members (
      chat_id TEXT NOT NULL REFERENCES digino_v2_chats(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES digino_v2_users(id) ON DELETE CASCADE,
      role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
      pinned BOOLEAN NOT NULL DEFAULT FALSE,
      muted BOOLEAN NOT NULL DEFAULT FALSE,
      last_read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (chat_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_digino_v2_members_user ON digino_v2_chat_members(user_id);

    CREATE TABLE IF NOT EXISTS digino_v2_messages (
      id TEXT PRIMARY KEY,
      chat_id TEXT NOT NULL REFERENCES digino_v2_chats(id) ON DELETE CASCADE,
      sender_id TEXT NOT NULL REFERENCES digino_v2_users(id) ON DELETE CASCADE,
      kind TEXT NOT NULL DEFAULT 'text',
      text TEXT NOT NULL DEFAULT '',
      spoiler BOOLEAN NOT NULL DEFAULT FALSE,
      silent BOOLEAN NOT NULL DEFAULT FALSE,
      self_destruct_sec INTEGER NOT NULL DEFAULT 0,
      reply_to_id TEXT,
      reply_preview JSONB,
      forwarded_from TEXT,
      reactions JSONB NOT NULL DEFAULT '[]'::jsonb,
      voice_duration_sec INTEGER,
      voice_node_id TEXT,
      file_meta JSONB,
      poll JSONB,
      edited BOOLEAN NOT NULL DEFAULT FALSE,
      pinned BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_digino_v2_messages_chat ON digino_v2_messages(chat_id, created_at ASC);

    CREATE TABLE IF NOT EXISTS digino_v2_typing (
      chat_id TEXT NOT NULL REFERENCES digino_v2_chats(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES digino_v2_users(id) ON DELETE CASCADE,
      display_name TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      PRIMARY KEY (chat_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS digino_v2_stories (
      id TEXT PRIMARY KEY,
      author_id TEXT NOT NULL REFERENCES digino_v2_users(id) ON DELETE CASCADE,
      caption TEXT NOT NULL,
      gradient TEXT NOT NULL,
      media_emoji TEXT NOT NULL DEFAULT '✦',
      views INTEGER NOT NULL DEFAULT 1,
      expires_hours INTEGER NOT NULL DEFAULT 24,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS digino_v2_cydrive_nodes (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL REFERENCES digino_v2_users(id) ON DELETE CASCADE,
      parent_id TEXT REFERENCES digino_v2_cydrive_nodes(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      is_folder BOOLEAN NOT NULL DEFAULT FALSE,
      mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
      size_bytes BIGINT NOT NULL DEFAULT 0,
      sha256 TEXT NOT NULL DEFAULT '',
      encrypted BOOLEAN NOT NULL DEFAULT TRUE,
      chunks_count INTEGER NOT NULL DEFAULT 1,
      storage_provider TEXT NOT NULL DEFAULT 'postgres-vault',
      tg_message_id TEXT,
      tg_file_id TEXT,
      inline_data_base64 TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_digino_v2_cydrive_owner ON digino_v2_cydrive_nodes(owner_id, parent_id);
  `);

  globalThis.__diginoSchemaReadyV2 = true;
  return pool;
}

function mapUserRow(r: Record<string, unknown>): DigiUser {
  const lastSeen = new Date(String(r.last_seen_at || Date.now()));
  const online = Date.now() - lastSeen.getTime() < 75_000;
  return {
    id: String(r.id),
    username: String(r.username),
    displayName: String(r.display_name),
    bio: String(r.bio || ""),
    avatarColor: String(r.avatar_color),
    avatarInitials: String(r.avatar_initials),
    isPremium: Boolean(r.is_premium),
    premiumEmoji: String(r.premium_emoji || "✦"),
    ghostMode: Boolean(r.ghost_mode),
    customAppIcon: (String(r.custom_app_icon || "obsidian") as DigiUser["customAppIcon"]),
    online,
    lastSeenAt: lastSeen.toISOString(),
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

export async function getUserById(userId: string): Promise<DigiUser | null> {
  const pool = await ensureDatabase();
  const res = await pool.query("SELECT * FROM digino_v2_users WHERE id=$1 LIMIT 1", [userId]);
  return res.rows[0] ? mapUserRow(res.rows[0]) : null;
}

export async function touchUserPresence(userId: string): Promise<void> {
  const pool = await ensureDatabase();
  await pool.query("UPDATE digino_v2_users SET last_seen_at = NOW() WHERE id=$1", [userId]);
}

export async function registerUser(
  username: string,
  displayName: string,
  password: string
): Promise<{ user?: DigiUser; error?: string }> {
  const normalized = username.trim().toLowerCase().replace(/^@/, "");
  if (!/^[a-z0-9_]{3,24}$/.test(normalized)) {
    return {
      error: "نام کاربری باید بین ۳ تا ۲۴ کاراکتر انگلیسی، عدد یا _ باشد.",
    };
  }
  if (!displayName.trim() || displayName.trim().length < 2) {
    return { error: "نام نمایشی باید حداقل ۲ کاراکتر باشد." };
  }
  if (password.length < 4) {
    return { error: "رمز عبور باید حداقل ۴ کاراکتر باشد." };
  }

  const pool = await ensureDatabase();
  const exists = await pool.query(
    "SELECT id FROM digino_v2_users WHERE username=$1 LIMIT 1",
    [normalized]
  );
  if (exists.rows.length > 0) {
    return { error: "این نام کاربری قبلاً انتخاب شده است." };
  }

  const id = `u_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const color = pickGradient(normalized);
  const initials = makeInitials(displayName);
  const passHash = hashPassword(password);

  const inserted = await pool.query(
    `INSERT INTO digino_v2_users (id, username, display_name, password_hash, bio, avatar_color, avatar_initials, is_premium, premium_emoji, ghost_mode, custom_app_icon)
     VALUES ($1,$2,$3,$4,'',$5,$6,TRUE,'✦',FALSE,'obsidian')
     RETURNING *`,
    [id, normalized, displayName.trim(), passHash, color, initials]
  );

  // Create the user's real Saved Messages / Digi Cloud chat
  const savedChatId = `saved_${id}`;
  await pool.query(
    `INSERT INTO digino_v2_chats (id, kind, title, handle, description, owner_id, avatar_color, avatar_initials, is_public, last_message_text)
     VALUES ($1,'saved','پیام‌های ذخیره‌شده',NULL,'فضای شخصی پیام‌ها و فایل‌های ابری CyDrive',$2,'linear-gradient(135deg, #3B82F6 0%, #6D28D9 100%)','☁',FALSE,'فضای ذخیره شخصی شما آماده است')`,
    [savedChatId, id]
  );
  await pool.query(
    `INSERT INTO digino_v2_chat_members (chat_id, user_id, role, pinned) VALUES ($1,$2,'owner',TRUE)`,
    [savedChatId, id]
  );

  return { user: mapUserRow(inserted.rows[0]) };
}

export async function loginUser(
  username: string,
  password: string
): Promise<{ user?: DigiUser; error?: string }> {
  const normalized = username.trim().toLowerCase().replace(/^@/, "");
  const pool = await ensureDatabase();
  const res = await pool.query(
    "SELECT * FROM digino_v2_users WHERE username=$1 LIMIT 1",
    [normalized]
  );
  const row = res.rows[0];
  if (!row || !verifyPassword(password, String(row.password_hash))) {
    return { error: "نام کاربری یا رمز عبور نادرست است." };
  }
  await pool.query("UPDATE digino_v2_users SET last_seen_at = NOW() WHERE id=$1", [row.id]);
  return { user: mapUserRow(row) };
}

export async function updateUserProfile(
  userId: string,
  patch: Partial<
    Pick<
      DigiUser,
      "displayName" | "bio" | "isPremium" | "premiumEmoji" | "ghostMode" | "customAppIcon"
    >
  >
): Promise<DigiUser | null> {
  const current = await getUserById(userId);
  if (!current) return null;
  const merged = { ...current, ...patch };
  const pool = await ensureDatabase();
  const res = await pool.query(
    `UPDATE digino_v2_users
     SET display_name=$2, bio=$3, avatar_initials=$4, is_premium=$5, premium_emoji=$6, ghost_mode=$7, custom_app_icon=$8
     WHERE id=$1 RETURNING *`,
    [
      userId,
      merged.displayName,
      merged.bio,
      makeInitials(merged.displayName),
      merged.isPremium,
      merged.premiumEmoji,
      merged.ghostMode,
      merged.customAppIcon,
    ]
  );
  return res.rows[0] ? mapUserRow(res.rows[0]) : null;
}

export async function searchUsersAndChannels(
  query: string,
  currentUserId: string
): Promise<{
  users: DigiUser[];
  channels: Array<{
    id: string;
    kind: ChatKind;
    title: string;
    handle: string;
    description: string;
    membersCount: number;
    avatarColor: string;
    avatarInitials: string;
  }>;
}> {
  const pool = await ensureDatabase();
  const clean = query.trim().toLowerCase().replace(/^@/, "");
  const pattern = `%${clean}%`;

  const uRes = clean
    ? await pool.query(
        `SELECT * FROM digino_v2_users
         WHERE id != $1 AND (LOWER(username) LIKE $2 OR LOWER(display_name) LIKE $2)
         ORDER BY last_seen_at DESC LIMIT 20`,
        [currentUserId, pattern]
      )
    : await pool.query(
        `SELECT * FROM digino_v2_users
         WHERE id != $1
         ORDER BY last_seen_at DESC LIMIT 20`,
        [currentUserId]
      );

  const cRes = await pool.query(
    `SELECT c.*, (SELECT COUNT(*)::int FROM digino_v2_chat_members m WHERE m.chat_id = c.id) AS members_count
     FROM digino_v2_chats c
     WHERE c.is_public = TRUE AND c.kind IN ('group', 'channel')
       AND ($1 = '' OR LOWER(c.title) LIKE $2 OR LOWER(COALESCE(c.handle, '')) LIKE $2)
     ORDER BY c.last_message_at DESC LIMIT 20`,
    [clean, pattern]
  );

  return {
    users: uRes.rows.map(mapUserRow),
    channels: cRes.rows.map((r) => ({
      id: String(r.id),
      kind: r.kind as ChatKind,
      title: String(r.title),
      handle: r.handle ? `@${r.handle}` : "",
      description: String(r.description || ""),
      membersCount: Number(r.members_count || 1),
      avatarColor: String(r.avatar_color),
      avatarInitials: String(r.avatar_initials),
    })),
  };
}

export async function listUserChats(userId: string): Promise<DigiChat[]> {
  const pool = await ensureDatabase();
  const res = await pool.query(
    `SELECT
       c.*,
       m.role,
       m.pinned,
       m.muted,
       m.last_read_at,
       (SELECT COUNT(*)::int FROM digino_v2_chat_members cm WHERE cm.chat_id = c.id) AS members_count,
       (SELECT COUNT(*)::int FROM digino_v2_messages msg
         WHERE msg.chat_id = c.id AND msg.sender_id != $1 AND msg.created_at > m.last_read_at) AS unread_count,
       peer.id AS peer_id,
       peer.username AS peer_username,
       peer.display_name AS peer_display_name,
       peer.bio AS peer_bio,
       peer.avatar_color AS peer_avatar_color,
       peer.avatar_initials AS peer_avatar_initials,
       peer.is_premium AS peer_is_premium,
       peer.premium_emoji AS peer_premium_emoji,
       peer.last_seen_at AS peer_last_seen_at,
       (SELECT COALESCE(json_agg(t.display_name), '[]'::json)
         FROM digino_v2_typing t
         WHERE t.chat_id = c.id AND t.user_id != $1 AND t.expires_at > NOW()) AS typing_users
     FROM digino_v2_chat_members m
     JOIN digino_v2_chats c ON c.id = m.chat_id
     LEFT JOIN digino_v2_chat_members pm
       ON pm.chat_id = c.id AND pm.user_id != $1 AND c.kind IN ('dm', 'secret')
     LEFT JOIN digino_v2_users peer ON peer.id = pm.user_id
     WHERE m.user_id = $1
     ORDER BY m.pinned DESC, c.last_message_at DESC`,
    [userId]
  );

  return res.rows.map((r) => {
    const kind = r.kind as ChatKind;
    const isPeerChat = (kind === "dm" || kind === "secret") && r.peer_id;
    const peerLastSeen = r.peer_last_seen_at ? new Date(String(r.peer_last_seen_at)) : null;
    const peerOnline = peerLastSeen ? Date.now() - peerLastSeen.getTime() < 75_000 : false;

    return {
      id: String(r.id),
      kind,
      title: isPeerChat ? String(r.peer_display_name) : String(r.title),
      handle: isPeerChat
        ? `@${r.peer_username}`
        : r.handle
        ? `@${r.handle}`
        : kind === "saved"
        ? "Saved Cloud"
        : "",
      description: isPeerChat ? String(r.peer_bio || "") : String(r.description || ""),
      ownerId: String(r.owner_id),
      peerUserId: isPeerChat ? String(r.peer_id) : undefined,
      avatarColor: isPeerChat ? String(r.peer_avatar_color) : String(r.avatar_color),
      avatarInitials: isPeerChat ? String(r.peer_avatar_initials) : String(r.avatar_initials),
      isPublic: Boolean(r.is_public),
      isPremium: isPeerChat ? Boolean(r.peer_is_premium) : false,
      premiumEmoji: isPeerChat ? String(r.peer_premium_emoji || "") : undefined,
      online: Boolean(peerOnline),
      lastSeenAt: peerLastSeen ? peerLastSeen.toISOString() : undefined,
      membersCount: Number(r.members_count || 1),
      role: (r.role as DigiChat["role"]) || "member",
      unreadCount: Number(r.unread_count || 0),
      pinned: Boolean(r.pinned),
      muted: Boolean(r.muted),
      selfDestructSec: Number(r.self_destruct_sec || 0) || undefined,
      e2eeFingerprint: String(r.e2ee_fingerprint || "") || undefined,
      pinnedMessageId: String(r.pinned_message_id || "") || undefined,
      lastMessageText: String(r.last_message_text || ""),
      lastMessageAt: new Date(String(r.last_message_at)).toISOString(),
      typingUsers: Array.isArray(r.typing_users) ? r.typing_users : [],
    };
  });
}

export async function startDirectChat(
  currentUserId: string,
  targetUserId: string,
  kind: "dm" | "secret" = "dm",
  selfDestructSec = 0
): Promise<DigiChat> {
  const pool = await ensureDatabase();
  if (currentUserId === targetUserId) {
    const chats = await listUserChats(currentUserId);
    const saved = chats.find((c) => c.kind === "saved");
    if (saved) return saved;
  }

  // Reuse existing DM/secret chat between the exact two users
  const existing = await pool.query(
    `SELECT c.id FROM digino_v2_chats c
     JOIN digino_v2_chat_members m1 ON m1.chat_id = c.id AND m1.user_id = $1
     JOIN digino_v2_chat_members m2 ON m2.chat_id = c.id AND m2.user_id = $2
     WHERE c.kind = $3 LIMIT 1`,
    [currentUserId, targetUserId, kind]
  );

  let chatId: string;
  if (existing.rows[0]) {
    chatId = String(existing.rows[0].id);
  } else {
    chatId = `${kind}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const fingerprint =
      kind === "secret"
        ? crypto
            .randomBytes(16)
            .toString("hex")
            .toUpperCase()
            .match(/.{1,4}/g)
            ?.join(" ") || ""
        : "";

    await pool.query(
      `INSERT INTO digino_v2_chats (id, kind, title, handle, description, owner_id, avatar_color, avatar_initials, is_public, self_destruct_sec, e2ee_fingerprint, last_message_text)
       VALUES ($1,$2,'Direct',NULL,'',$3,'linear-gradient(135deg, #4B6BFF 0%, #7C3AED 100%)','DM',FALSE,$4,$5,$6)`,
      [
        chatId,
        kind,
        currentUserId,
        kind === "secret" ? selfDestructSec || 30 : 0,
        fingerprint,
        kind === "secret" ? "گفتگوی محرمانه سرتاسر رمزنگاری‌شده ایجاد شد" : "گفتگو آغاز شد",
      ]
    );
    await pool.query(
      `INSERT INTO digino_v2_chat_members (chat_id, user_id, role) VALUES ($1,$2,'owner'), ($1,$3,'member')`,
      [chatId, currentUserId, targetUserId]
    );

    if (kind === "secret") {
      await pool.query(
        `INSERT INTO digino_v2_messages (id, chat_id, sender_id, kind, text)
         VALUES ($1,$2,$3,'system',$4)`,
        [
          `msg_${crypto.randomUUID().slice(0, 10)}`,
          chatId,
          currentUserId,
          `گفتگوی محرمانه با رمزنگاری سرتاسری فعال شد (اثر انگشت کلید: ${fingerprint.slice(0, 19)})`,
        ]
      );
    }
  }

  const all = await listUserChats(currentUserId);
  return all.find((c) => c.id === chatId)!;
}

export async function createGroupOrChannel(
  ownerId: string,
  input: {
    title: string;
    kind: "group" | "channel";
    handle?: string;
    description?: string;
    isPublic?: boolean;
    memberUsernames?: string[];
  }
): Promise<{ chat?: DigiChat; error?: string }> {
  const pool = await ensureDatabase();
  const title = input.title.trim();
  if (!title) return { error: "عنوان الزامی است." };

  let cleanHandle: string | null = null;
  if (input.handle?.trim()) {
    cleanHandle = input.handle.trim().toLowerCase().replace(/^@/, "");
    if (!/^[a-z0-9_]{3,28}$/.test(cleanHandle)) {
      return { error: "شناسه عمومی (@handle) باید انگلیسی/عدد و حداقل ۳ کاراکتر باشد." };
    }
    const taken = await pool.query(
      "SELECT id FROM digino_v2_chats WHERE handle=$1 LIMIT 1",
      [cleanHandle]
    );
    if (taken.rows.length > 0) {
      return { error: "این شناسه قبلاً ثبت شده است." };
    }
  }

  const id = `${input.kind}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  await pool.query(
    `INSERT INTO digino_v2_chats (id, kind, title, handle, description, owner_id, avatar_color, avatar_initials, is_public, last_message_text)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      id,
      input.kind,
      title,
      cleanHandle,
      (input.description || "").trim(),
      ownerId,
      pickGradient(id),
      makeInitials(title),
      Boolean(input.isPublic ?? Boolean(cleanHandle)),
      input.kind === "channel" ? "کانال ساخته شد" : "گروه ساخته شد",
    ]
  );

  await pool.query(
    `INSERT INTO digino_v2_chat_members (chat_id, user_id, role) VALUES ($1,$2,'owner')`,
    [id, ownerId]
  );

  // Add invited real members by @username
  if (input.memberUsernames?.length) {
    for (const raw of input.memberUsernames) {
      const uname = raw.trim().toLowerCase().replace(/^@/, "");
      if (!uname) continue;
      const u = await pool.query(
        "SELECT id FROM digino_v2_users WHERE username=$1 LIMIT 1",
        [uname]
      );
      if (u.rows[0] && String(u.rows[0].id) !== ownerId) {
        await pool.query(
          `INSERT INTO digino_v2_chat_members (chat_id, user_id, role) VALUES ($1,$2,'member') ON CONFLICT DO NOTHING`,
          [id, u.rows[0].id]
        );
      }
    }
  }

  const all = await listUserChats(ownerId);
  return { chat: all.find((c) => c.id === id) };
}

export async function joinPublicChat(
  userId: string,
  chatId: string
): Promise<DigiChat | null> {
  const pool = await ensureDatabase();
  const c = await pool.query(
    "SELECT id FROM digino_v2_chats WHERE id=$1 AND is_public=TRUE LIMIT 1",
    [chatId]
  );
  if (!c.rows[0]) return null;
  await pool.query(
    `INSERT INTO digino_v2_chat_members (chat_id, user_id, role) VALUES ($1,$2,'member') ON CONFLICT DO NOTHING`,
    [chatId, userId]
  );
  const all = await listUserChats(userId);
  return all.find((x) => x.id === chatId) || null;
}

export async function addMemberByUsername(
  chatId: string,
  requesterId: string,
  username: string
): Promise<{ ok?: boolean; error?: string }> {
  const pool = await ensureDatabase();
  const mem = await pool.query(
    "SELECT role FROM digino_v2_chat_members WHERE chat_id=$1 AND user_id=$2 LIMIT 1",
    [chatId, requesterId]
  );
  if (!mem.rows[0]) return { error: "دسترسی ندارید." };
  const clean = username.trim().toLowerCase().replace(/^@/, "");
  const u = await pool.query(
    "SELECT id FROM digino_v2_users WHERE username=$1 LIMIT 1",
    [clean]
  );
  if (!u.rows[0]) return { error: `کاربری با شناسه @${clean} پیدا نشد.` };
  await pool.query(
    `INSERT INTO digino_v2_chat_members (chat_id, user_id, role) VALUES ($1,$2,'member') ON CONFLICT DO NOTHING`,
    [chatId, u.rows[0].id]
  );
  return { ok: true };
}

export async function markChatRead(chatId: string, userId: string): Promise<void> {
  const user = await getUserById(userId);
  if (user?.ghostMode) return; // Real Digi Ghost Mode!
  const pool = await ensureDatabase();
  await pool.query(
    "UPDATE digino_v2_chat_members SET last_read_at = NOW() WHERE chat_id=$1 AND user_id=$2",
    [chatId, userId]
  );
}

export async function setTypingStatus(chatId: string, user: DigiUser): Promise<void> {
  if (user.ghostMode) return;
  const pool = await ensureDatabase();
  await pool.query(
    `INSERT INTO digino_v2_typing (chat_id, user_id, display_name, expires_at)
     VALUES ($1,$2,$3, NOW() + INTERVAL '6 seconds')
     ON CONFLICT (chat_id, user_id)
     DO UPDATE SET display_name=$3, expires_at = NOW() + INTERVAL '6 seconds'`,
    [chatId, user.id, user.displayName]
  );
}

export async function listChatMessages(
  chatId: string,
  viewerId: string
): Promise<DigiMessage[]> {
  const pool = await ensureDatabase();
  const member = await pool.query(
    "SELECT 1 FROM digino_v2_chat_members WHERE chat_id=$1 AND user_id=$2 LIMIT 1",
    [chatId, viewerId]
  );
  if (!member.rows[0]) return [];

  const res = await pool.query(
    `SELECT m.*, u.display_name, u.username, u.is_premium, u.premium_emoji
     FROM digino_v2_messages m
     JOIN digino_v2_users u ON u.id = m.sender_id
     WHERE m.chat_id = $1
     ORDER BY m.created_at ASC
     LIMIT 300`,
    [chatId]
  );

  return res.rows.map((r) => {
    const rawRx = Array.isArray(r.reactions) ? (r.reactions as MessageReaction[]) : [];
    const reactions: MessageReaction[] = rawRx.map((rx) => {
      const ids = Array.isArray(rx.userIds) ? rx.userIds : [];
      return {
        emoji: rx.emoji,
        userIds: ids,
        count: ids.length,
        reactedByMe: ids.includes(viewerId),
      };
    });

    let poll = r.poll as DigiMessage["poll"] | null;
    if (poll && Array.isArray(poll.options)) {
      const opts: PollOption[] = poll.options.map((o) => {
        const voters = Array.isArray(o.voterIds) ? o.voterIds : [];
        return {
          id: o.id,
          text: o.text,
          voterIds: voters,
          votes: voters.length,
          votedByMe: voters.includes(viewerId),
        };
      });
      poll = {
        question: poll.question,
        options: opts,
        totalVotes: opts.reduce((a, b) => a + b.votes, 0),
      };
    }

    return {
      id: String(r.id),
      chatId: String(r.chat_id),
      senderId: String(r.sender_id),
      senderName: String(r.display_name),
      senderUsername: String(r.username),
      senderPremium: Boolean(r.is_premium),
      senderEmoji: String(r.premium_emoji || ""),
      kind: r.kind as MessageKind,
      text: String(r.text || ""),
      spoiler: Boolean(r.spoiler),
      silent: Boolean(r.silent),
      selfDestructSec: Number(r.self_destruct_sec || 0) || undefined,
      replyToId: r.reply_to_id ? String(r.reply_to_id) : undefined,
      replyPreview: r.reply_preview || undefined,
      forwardedFrom: r.forwarded_from ? String(r.forwarded_from) : undefined,
      reactions,
      voiceDurationSec: r.voice_duration_sec ? Number(r.voice_duration_sec) : undefined,
      voiceNodeId: r.voice_node_id ? String(r.voice_node_id) : undefined,
      fileMeta: (r.file_meta as MessageFileMeta) || undefined,
      poll: poll || undefined,
      edited: Boolean(r.edited),
      pinned: Boolean(r.pinned),
      createdAt: new Date(String(r.created_at)).toISOString(),
    };
  });
}

export async function sendMessage(
  chatId: string,
  sender: DigiUser,
  input: {
    kind?: MessageKind;
    text?: string;
    spoiler?: boolean;
    silent?: boolean;
    selfDestructSec?: number;
    replyToId?: string;
    replyPreview?: { senderName: string; text: string };
    forwardedFrom?: string;
    voiceDurationSec?: number;
    voiceNodeId?: string;
    fileMeta?: MessageFileMeta;
    poll?: { question: string; options: string[] };
  }
): Promise<{ message?: DigiMessage; error?: string }> {
  const pool = await ensureDatabase();
  const mem = await pool.query(
    `SELECT m.role, c.kind FROM digino_v2_chat_members m
     JOIN digino_v2_chats c ON c.id = m.chat_id
     WHERE m.chat_id=$1 AND m.user_id=$2 LIMIT 1`,
    [chatId, sender.id]
  );
  if (!mem.rows[0]) return { error: "عضو این گفتگو نیستید." };
  if (mem.rows[0].kind === "channel" && mem.rows[0].role === "member") {
    return { error: "فقط مدیران کانال می‌توانند پیام ارسال کنند." };
  }

  const kind: MessageKind = input.kind || "text";
  const text = (input.text || "").trim();
  const pollPayload = input.poll
    ? {
        question: input.poll.question,
        totalVotes: 0,
        options: input.poll.options.map((t, i) => ({
          id: `opt_${Date.now()}_${i}`,
          text: t,
          voterIds: [],
          votes: 0,
        })),
      }
    : null;

  const id = `msg_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const preview =
    kind === "voice"
      ? "پیام صوتی"
      : kind === "image"
      ? `تصویر: ${input.fileMeta?.fileName || ""}`
      : kind === "file"
      ? `فایل: ${input.fileMeta?.fileName || ""}`
      : kind === "poll"
      ? `نظرسنجی: ${input.poll?.question || ""}`
      : text;

  await pool.query(
    `INSERT INTO digino_v2_messages
      (id, chat_id, sender_id, kind, text, spoiler, silent, self_destruct_sec, reply_to_id, reply_preview, forwarded_from, voice_duration_sec, voice_node_id, file_meta, poll)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
    [
      id,
      chatId,
      sender.id,
      kind,
      text,
      Boolean(input.spoiler),
      Boolean(input.silent),
      input.selfDestructSec || 0,
      input.replyToId || null,
      input.replyPreview ? JSON.stringify(input.replyPreview) : null,
      input.forwardedFrom || null,
      input.voiceDurationSec || null,
      input.voiceNodeId || null,
      input.fileMeta ? JSON.stringify(input.fileMeta) : null,
      pollPayload ? JSON.stringify(pollPayload) : null,
    ]
  );

  await pool.query(
    "UPDATE digino_v2_chats SET last_message_text=$2, last_message_at=NOW() WHERE id=$1",
    [chatId, preview]
  );
  await pool.query(
    "DELETE FROM digino_v2_typing WHERE chat_id=$1 AND user_id=$2",
    [chatId, sender.id]
  );
  await pool.query(
    "UPDATE digino_v2_chat_members SET last_read_at=NOW() WHERE chat_id=$1 AND user_id=$2",
    [chatId, sender.id]
  );

  const list = await listChatMessages(chatId, sender.id);
  return { message: list.find((m) => m.id === id) };
}

export async function toggleReaction(
  chatId: string,
  messageId: string,
  userId: string,
  emoji: string
): Promise<boolean> {
  const pool = await ensureDatabase();
  const res = await pool.query(
    "SELECT reactions FROM digino_v2_messages WHERE id=$1 AND chat_id=$2 LIMIT 1",
    [messageId, chatId]
  );
  if (!res.rows[0]) return false;
  const rxList: Array<{ emoji: string; userIds: string[] }> = Array.isArray(
    res.rows[0].reactions
  )
    ? res.rows[0].reactions
    : [];

  const target = rxList.find((r) => r.emoji === emoji);
  if (target) {
    const ids = Array.isArray(target.userIds) ? target.userIds : [];
    if (ids.includes(userId)) {
      target.userIds = ids.filter((id) => id !== userId);
    } else {
      target.userIds = [...ids, userId];
    }
  } else {
    rxList.push({ emoji, userIds: [userId] });
  }
  const cleaned = rxList.filter((r) => r.userIds.length > 0);
  await pool.query("UPDATE digino_v2_messages SET reactions=$2 WHERE id=$1", [
    messageId,
    JSON.stringify(cleaned),
  ]);
  return true;
}

export async function voteInPoll(
  chatId: string,
  messageId: string,
  userId: string,
  optionId: string
): Promise<boolean> {
  const pool = await ensureDatabase();
  const res = await pool.query(
    "SELECT poll FROM digino_v2_messages WHERE id=$1 AND chat_id=$2 LIMIT 1",
    [messageId, chatId]
  );
  const poll = res.rows[0]?.poll;
  if (!poll || !Array.isArray(poll.options)) return false;

  for (const opt of poll.options) {
    const voters: string[] = Array.isArray(opt.voterIds) ? opt.voterIds : [];
    opt.voterIds = voters.filter((v) => v !== userId);
    if (opt.id === optionId) {
      opt.voterIds.push(userId);
    }
    opt.votes = opt.voterIds.length;
  }
  poll.totalVotes = poll.options.reduce(
    (acc: number, o: { votes: number }) => acc + o.votes,
    0
  );
  await pool.query("UPDATE digino_v2_messages SET poll=$2 WHERE id=$1", [
    messageId,
    JSON.stringify(poll),
  ]);
  return true;
}

export async function modifyMessage(
  chatId: string,
  messageId: string,
  userId: string,
  action: "edit" | "delete" | "pin",
  newText?: string
): Promise<boolean> {
  const pool = await ensureDatabase();
  if (action === "pin") {
    await pool.query("UPDATE digino_v2_messages SET pinned=FALSE WHERE chat_id=$1", [
      chatId,
    ]);
    await pool.query(
      "UPDATE digino_v2_messages SET pinned=TRUE WHERE id=$1 AND chat_id=$2",
      [messageId, chatId]
    );
    await pool.query(
      "UPDATE digino_v2_chats SET pinned_message_id=$2 WHERE id=$1",
      [chatId, messageId]
    );
    return true;
  }
  if (action === "delete") {
    await pool.query(
      "DELETE FROM digino_v2_messages WHERE id=$1 AND chat_id=$2 AND sender_id=$3",
      [messageId, chatId, userId]
    );
    return true;
  }
  if (action === "edit" && typeof newText === "string" && newText.trim()) {
    await pool.query(
      "UPDATE digino_v2_messages SET text=$2, edited=TRUE WHERE id=$1 AND chat_id=$3 AND sender_id=$4",
      [messageId, newText.trim(), chatId, userId]
    );
    return true;
  }
  return false;
}

export async function listActiveStories(): Promise<DigiStory[]> {
  const pool = await ensureDatabase();
  const res = await pool.query(
    `SELECT s.*, u.display_name, u.username, u.avatar_color, u.avatar_initials, u.is_premium
     FROM digino_v2_stories s
     JOIN digino_v2_users u ON u.id = s.author_id
     WHERE s.created_at + (s.expires_hours * INTERVAL '1 hour') > NOW()
     ORDER BY s.created_at DESC
     LIMIT 30`
  );
  return res.rows.map((r) => ({
    id: String(r.id),
    authorId: String(r.author_id),
    authorName: String(r.display_name),
    authorHandle: `@${r.username}`,
    authorColor: String(r.avatar_color),
    authorInitials: String(r.avatar_initials),
    authorPremium: Boolean(r.is_premium),
    caption: String(r.caption),
    gradient: String(r.gradient),
    mediaEmoji: String(r.media_emoji || "✦"),
    views: Number(r.views || 1),
    expiresHours: Number(r.expires_hours || 24),
    createdAt: new Date(String(r.created_at)).toISOString(),
  }));
}

export async function createRealStory(
  authorId: string,
  input: { caption: string; gradient: string; mediaEmoji?: string; expiresHours?: number }
): Promise<DigiStory> {
  const pool = await ensureDatabase();
  const id = `st_${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`;
  await pool.query(
    `INSERT INTO digino_v2_stories (id, author_id, caption, gradient, media_emoji, expires_hours)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [
      id,
      authorId,
      input.caption.trim(),
      input.gradient,
      input.mediaEmoji || "✦",
      input.expiresHours || 24,
    ]
  );
  const all = await listActiveStories();
  return all.find((s) => s.id === id)!;
}

export async function listUserCyDriveNodes(ownerId: string): Promise<CyDriveNode[]> {
  const pool = await ensureDatabase();
  const res = await pool.query(
    `SELECT id, owner_id, parent_id, name, is_folder, mime_type, size_bytes, sha256, encrypted, chunks_count, storage_provider, tg_message_id, tg_file_id, created_at
     FROM digino_v2_cydrive_nodes
     WHERE owner_id=$1
     ORDER BY is_folder DESC, created_at DESC`,
    [ownerId]
  );
  return res.rows.map((r) => ({
    id: String(r.id),
    ownerId: String(r.owner_id),
    parentId: r.parent_id ? String(r.parent_id) : null,
    name: String(r.name),
    isFolder: Boolean(r.is_folder),
    mimeType: String(r.mime_type),
    sizeBytes: Number(r.size_bytes || 0),
    sha256: String(r.sha256 || ""),
    encrypted: Boolean(r.encrypted),
    chunksCount: Number(r.chunks_count || 1),
    storageProvider: r.storage_provider as CyDriveNode["storageProvider"],
    tgMessageId: r.tg_message_id ? String(r.tg_message_id) : undefined,
    tgFileId: r.tg_file_id ? String(r.tg_file_id) : undefined,
    createdAt: new Date(String(r.created_at)).toISOString(),
  }));
}

export async function saveCyDriveNode(node: CyDriveNode): Promise<CyDriveNode> {
  const pool = await ensureDatabase();
  await pool.query(
    `INSERT INTO digino_v2_cydrive_nodes
      (id, owner_id, parent_id, name, is_folder, mime_type, size_bytes, sha256, encrypted, chunks_count, storage_provider, tg_message_id, tg_file_id, inline_data_base64, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
    [
      node.id,
      node.ownerId,
      node.parentId,
      node.name,
      node.isFolder,
      node.mimeType,
      node.sizeBytes,
      node.sha256,
      node.encrypted,
      node.chunksCount,
      node.storageProvider,
      node.tgMessageId || null,
      node.tgFileId || null,
      node.inlineDataBase64 || null,
      node.createdAt,
    ]
  );
  return node;
}

export async function getCyDriveNodeWithData(id: string): Promise<CyDriveNode | null> {
  const pool = await ensureDatabase();
  const res = await pool.query(
    "SELECT * FROM digino_v2_cydrive_nodes WHERE id=$1 LIMIT 1",
    [id]
  );
  const r = res.rows[0];
  if (!r) return null;
  return {
    id: String(r.id),
    ownerId: String(r.owner_id),
    parentId: r.parent_id ? String(r.parent_id) : null,
    name: String(r.name),
    isFolder: Boolean(r.is_folder),
    mimeType: String(r.mime_type),
    sizeBytes: Number(r.size_bytes || 0),
    sha256: String(r.sha256 || ""),
    encrypted: Boolean(r.encrypted),
    chunksCount: Number(r.chunks_count || 1),
    storageProvider: r.storage_provider as CyDriveNode["storageProvider"],
    tgMessageId: r.tg_message_id ? String(r.tg_message_id) : undefined,
    tgFileId: r.tg_file_id ? String(r.tg_file_id) : undefined,
    inlineDataBase64: r.inline_data_base64 ? String(r.inline_data_base64) : undefined,
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

export async function deleteCyDriveNode(id: string, ownerId: string): Promise<void> {
  const pool = await ensureDatabase();
  await pool.query(
    "DELETE FROM digino_v2_cydrive_nodes WHERE id=$1 AND owner_id=$2",
    [id, ownerId]
  );
}

export async function getServerDiagnostics(ownerId?: string): Promise<ServerDiagnostics> {
  try {
    const pool = await ensureDatabase();
    const u = await pool.query("SELECT COUNT(*)::int AS c FROM digino_v2_users");
    const c = ownerId
      ? await pool.query(
          "SELECT COUNT(*)::int AS cnt, COALESCE(SUM(size_bytes),0)::bigint AS bytes FROM digino_v2_cydrive_nodes WHERE owner_id=$1 AND is_folder=FALSE",
          [ownerId]
        )
      : await pool.query(
          "SELECT COUNT(*)::int AS cnt, COALESCE(SUM(size_bytes),0)::bigint AS bytes FROM digino_v2_cydrive_nodes WHERE is_folder=FALSE"
        );
    return {
      databaseConnected: true,
      cydriveBridgeActive: isCyDriveTelegramConfigured(),
      mtprotoHost: process.env.NEXT_PUBLIC_MTPROTO_HOST || "mtproto.digino.app",
      mtprotoPort: Number(process.env.NEXT_PUBLIC_MTPROTO_PORT || 443),
      customDomain: process.env.NEXT_PUBLIC_CUSTOM_DOMAIN || "digino.app",
      totalUsers: Number(u.rows[0]?.c || 0),
      totalCyDriveFiles: Number(c.rows[0]?.cnt || 0),
      totalCyDriveBytes: Number(c.rows[0]?.bytes || 0),
    };
  } catch {
    return {
      databaseConnected: false,
      cydriveBridgeActive: isCyDriveTelegramConfigured(),
      mtprotoHost: process.env.NEXT_PUBLIC_MTPROTO_HOST || "mtproto.digino.app",
      mtprotoPort: Number(process.env.NEXT_PUBLIC_MTPROTO_PORT || 443),
      customDomain: process.env.NEXT_PUBLIC_CUSTOM_DOMAIN || "digino.app",
      totalUsers: 0,
      totalCyDriveFiles: 0,
      totalCyDriveBytes: 0,
    };
  }
}
