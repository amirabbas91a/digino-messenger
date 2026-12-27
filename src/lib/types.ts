export type Lang = "fa" | "en";

export type ThemeId =
  | "obsidian-violet"
  | "amoled-void"
  | "sapphire-midnight"
  | "amethyst-mist";

export type ChatKind = "saved" | "dm" | "group" | "channel" | "secret";

export type MessageKind =
  | "text"
  | "voice"
  | "file"
  | "image"
  | "poll"
  | "system";

export interface DigiUser {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  avatarColor: string;
  avatarInitials: string;
  isPremium: boolean;
  premiumEmoji: string;
  ghostMode: boolean;
  customAppIcon: "obsidian" | "premium" | "stars" | "cloud";
  online: boolean;
  lastSeenAt: string;
  createdAt: string;
}

export interface MessageReaction {
  emoji: string;
  userIds: string[];
  count: number;
  reactedByMe?: boolean;
}

export interface PollOption {
  id: string;
  text: string;
  voterIds: string[];
  votes: number;
  votedByMe?: boolean;
}

export interface MessageFileMeta {
  nodeId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  encrypted: boolean;
  sha256: string;
  storageProvider: "cydrive-telegram" | "postgres-vault";
}

export interface DigiMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  senderPremium?: boolean;
  senderEmoji?: string;
  kind: MessageKind;
  text: string;
  spoiler?: boolean;
  silent?: boolean;
  selfDestructSec?: number;
  replyToId?: string;
  replyPreview?: {
    senderName: string;
    text: string;
  };
  forwardedFrom?: string;
  reactions: MessageReaction[];
  voiceDurationSec?: number;
  voiceNodeId?: string;
  fileMeta?: MessageFileMeta;
  poll?: {
    question: string;
    options: PollOption[];
    totalVotes: number;
  };
  edited?: boolean;
  pinned?: boolean;
  createdAt: string;
}

export interface DigiChat {
  id: string;
  kind: ChatKind;
  title: string;
  handle: string;
  description: string;
  ownerId: string;
  peerUserId?: string;
  avatarColor: string;
  avatarInitials: string;
  isPublic?: boolean;
  isPremium?: boolean;
  premiumEmoji?: string;
  online?: boolean;
  lastSeenAt?: string;
  membersCount: number;
  role: "owner" | "admin" | "member";
  unreadCount: number;
  pinned: boolean;
  muted: boolean;
  selfDestructSec?: number;
  e2eeFingerprint?: string;
  pinnedMessageId?: string;
  lastMessageText: string;
  lastMessageAt: string;
  typingUsers?: string[];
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
  views: number;
  expiresHours: number;
  createdAt: string;
}

export interface DigiFolder {
  id: string;
  nameFa: string;
  nameEn: string;
  icon: "all" | "dm" | "group" | "channel" | "secret";
}

export interface CyDriveNode {
  id: string;
  ownerId: string;
  parentId: string | null;
  name: string;
  isFolder: boolean;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  encrypted: boolean;
  chunksCount: number;
  storageProvider: "cydrive-telegram" | "postgres-vault";
  tgMessageId?: string;
  tgFileId?: string;
  inlineDataBase64?: string;
  createdAt: string;
}

export interface ServerDiagnostics {
  databaseConnected: boolean;
  cydriveBridgeActive: boolean;
  mtprotoHost: string;
  mtprotoPort: number;
  customDomain: string;
  totalUsers: number;
  totalCyDriveFiles: number;
  totalCyDriveBytes: number;
}
