-- Digino Production Multi-User PostgreSQL Schema (v2)
-- Compatible with Neon, Supabase, Vercel Postgres, and self-hosted PostgreSQL 16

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
