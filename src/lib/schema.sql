-- Digino Messenger & CyDrive VFS PostgreSQL Schema
-- Compatible with Neon, Supabase, Vercel Postgres, and self-hosted PostgreSQL 15+

CREATE TABLE IF NOT EXISTS digino_users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  bio TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  avatar_color TEXT NOT NULL DEFAULT '#6C5CE7',
  avatar_initials TEXT NOT NULL DEFAULT 'DG',
  is_premium BOOLEAN NOT NULL DEFAULT TRUE,
  premium_emoji TEXT NOT NULL DEFAULT '✦',
  profile_accent TEXT NOT NULL DEFAULT '#6C5CE7',
  stars_balance INTEGER NOT NULL DEFAULT 2500,
  ghost_mode BOOLEAN NOT NULL DEFAULT FALSE,
  custom_app_icon TEXT NOT NULL DEFAULT 'obsidian',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS digino_chats (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  handle TEXT NOT NULL,
  description TEXT DEFAULT '',
  avatar_color TEXT NOT NULL DEFAULT '#6C5CE7',
  avatar_initials TEXT NOT NULL DEFAULT 'DG',
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  premium_emoji TEXT DEFAULT '',
  members_count INTEGER DEFAULT 2,
  boost_level INTEGER DEFAULT 0,
  boost_progress INTEGER DEFAULT 0,
  pinned BOOLEAN NOT NULL DEFAULT FALSE,
  muted BOOLEAN NOT NULL DEFAULT FALSE,
  folder_ids JSONB NOT NULL DEFAULT '["all"]'::jsonb,
  self_destruct_sec INTEGER DEFAULT 0,
  e2ee_fingerprint TEXT DEFAULT '',
  pinned_message_id TEXT DEFAULT '',
  last_message_text TEXT DEFAULT '',
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS digino_messages (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL REFERENCES digino_chats(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  sender_premium BOOLEAN DEFAULT FALSE,
  sender_emoji TEXT DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'text',
  text TEXT NOT NULL DEFAULT '',
  translated_text TEXT,
  spoiler BOOLEAN DEFAULT FALSE,
  silent BOOLEAN DEFAULT FALSE,
  self_destruct_sec INTEGER DEFAULT 0,
  reply_to_id TEXT,
  reply_preview JSONB,
  forwarded_from TEXT,
  reactions JSONB NOT NULL DEFAULT '[]'::jsonb,
  voice_duration_sec INTEGER,
  voice_waveform JSONB,
  voice_transcript TEXT,
  file_meta JSONB,
  poll JSONB,
  gift JSONB,
  views INTEGER DEFAULT 1,
  edited BOOLEAN DEFAULT FALSE,
  pinned BOOLEAN DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'read',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_digino_messages_chat_created
  ON digino_messages(chat_id, created_at ASC);

CREATE TABLE IF NOT EXISTS digino_stories (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_handle TEXT NOT NULL,
  author_color TEXT NOT NULL,
  author_initials TEXT NOT NULL,
  author_premium BOOLEAN DEFAULT TRUE,
  caption TEXT NOT NULL,
  gradient TEXT NOT NULL,
  media_emoji TEXT DEFAULT '✦',
  views INTEGER NOT NULL DEFAULT 1,
  expires_hours INTEGER NOT NULL DEFAULT 24,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS digino_cydrive_nodes (
  id TEXT PRIMARY KEY,
  parent_id TEXT REFERENCES digino_cydrive_nodes(id) ON DELETE CASCADE,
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

CREATE INDEX IF NOT EXISTS idx_cydrive_parent ON digino_cydrive_nodes(parent_id);
CREATE INDEX IF NOT EXISTS idx_cydrive_sha256 ON digino_cydrive_nodes(sha256);

CREATE TABLE IF NOT EXISTS digino_star_transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  amount INTEGER NOT NULL,
  kind TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
