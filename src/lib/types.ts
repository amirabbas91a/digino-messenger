export type Lang = "fa" | "en";

export type ThemeId = "obsidian-violet" | "amoled-void" | "sapphire-midnight" | "amethyst-mist";

export type ChatKind = "saved" | "dm" | "group" | "channel" | "secret" | "bot";

export type MessageKind =
  | "text"
  | "voice"
  | "file"
  | "image"
  | "poll"
  | "gift"
  | "sticker"
  | "system";

export interface DigiUser {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  phone?: string;
  avatarColor: string;
  avatarInitials: string;
  avatarUrl?: string;
  isPremium: boolean;
  premiumEmoji: string;
  profileAccent: string;
  starsBalance: number;
  ghostMode: boolean;
  customAppIcon: "obsidian" | "premium" | "stars" | "cloud";
  online: boolean;
  lastSeen: string;
  createdAt: string;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  reactedByMe?: boolean;
  isStarReaction?: boolean;
}

export interface PollOption {
  id: string;
  text: string;
  votes: number;
  votedByMe?: boolean;
}

export interface MessageFileMeta {
  nodeId?: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  encrypted: boolean;
  sha256?: string;
  storageProvider: "cydrive-telegram" | "postgres-vault" | "edge-cache";
  previewUrl?: string;
  downloadUrl?: string;
}

export interface MessageGiftMeta {
  giftId: string;
  title: string;
  starsCost: number;
  icon: string;
  note: string;
  rarity: "Legendary" | "Obsidian" | "Mythic" | "Cosmic";
  senderName: string;
}

export interface DigiMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderPremium?: boolean;
  senderEmoji?: string;
  kind: MessageKind;
  text: string;
  translatedText?: string;
  spoiler?: boolean;
  silent?: boolean;
  scheduledFor?: string;
  selfDestructSec?: number;
  replyToId?: string;
  replyPreview?: {
    senderName: string;
    text: string;
  };
  forwardedFrom?: string;
  reactions: MessageReaction[];
  voiceDurationSec?: number;
  voiceWaveform?: number[];
  voiceTranscript?: string;
  fileMeta?: MessageFileMeta;
  poll?: {
    question: string;
    options: PollOption[];
    totalVotes: number;
  };
  gift?: MessageGiftMeta;
  views?: number;
  edited?: boolean;
  pinned?: boolean;
  status: "sent" | "delivered" | "read";
  createdAt: string;
}

export interface DigiChat {
  id: string;
  kind: ChatKind;
  title: string;
  handle: string;
  description: string;
  avatarColor: string;
  avatarInitials: string;
  avatarBadge?: string;
  verified?: boolean;
  isPremium?: boolean;
  premiumEmoji?: string;
  online?: boolean;
  membersCount?: number;
  boostLevel?: number;
  boostProgress?: number;
  unreadCount: number;
  pinned?: boolean;
  muted?: boolean;
  folderIds: string[];
  selfDestructSec?: number;
  e2eeFingerprint?: string;
  pinnedMessageId?: string;
  lastMessageText: string;
  lastMessageAt: string;
  typingUser?: string;
}

export interface DigiStory {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorColor: string;
  authorInitials: string;
  authorPremium: boolean;
  caption: string;
  gradient: string;
  mediaEmoji?: string;
  imageUrl?: string;
  views: number;
  liked?: boolean;
  viewed?: boolean;
  expiresHours: number;
  createdAt: string;
}

export interface DigiFolder {
  id: string;
  nameFa: string;
  nameEn: string;
  icon: "all" | "dm" | "group" | "channel" | "secret" | "bot" | "unread" | "custom";
  unreadCount?: number;
}

export interface CyDriveNode {
  id: string;
  parentId: string | null;
  name: string;
  isFolder: boolean;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  encrypted: boolean;
  chunksCount: number;
  storageProvider: "cydrive-telegram" | "postgres-vault" | "edge-cache";
  tgMessageId?: string;
  tgFileId?: string;
  inlineDataBase64?: string;
  createdAt: string;
}

export interface StarTransaction {
  id: string;
  title: string;
  amount: number;
  kind: "credit" | "gift" | "boost" | "premium" | "reaction";
  createdAt: string;
}

export interface ServerDiagnostics {
  databaseMode: "postgresql" | "instant-demo";
  databaseConnected: boolean;
  cydriveMode: "telegram-mtproto-bridge" | "hybrid-vault";
  cydriveConfigured: boolean;
  mtprotoHost: string;
  mtprotoPort: number;
  customDomain: string;
  totalUsers: number;
  totalMessages: number;
  totalCyDriveFiles: number;
  totalCyDriveBytes: number;
  appVersion: string;
}
