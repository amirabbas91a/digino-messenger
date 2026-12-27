import crypto from "crypto";
import { Pool } from "pg";
import { hashPassword, verifyPassword } from "./auth";
import { isCyDriveTelegramConfigured } from "./cydrive";
import type {
  CyDriveNode,
  DigiChat,
  DigiMessage,
  DigiStory,
  DigiUser,
  ServerDiagnostics,
  StarTransaction,
} from "./types";

interface StoredUser extends DigiUser {
  passwordHash: string;
}

interface MemoryState {
  users: Map<string, StoredUser>;
  chats: Map<string, DigiChat>;
  messages: Map<string, DigiMessage[]>;
  stories: DigiStory[];
  cydrive: Map<string, CyDriveNode>;
  transactions: StarTransaction[];
  initialized: boolean;
}

declare global {
  // eslint-disable-next-line no-var
  var __diginoPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __diginoPgReady: boolean | undefined;
  // eslint-disable-next-line no-var
  var __diginoMemory: MemoryState | undefined;
}

function getDatabaseUrl(): string | undefined {
  return (
    process.env.DIGINO_DATABASE_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    undefined
  );
}

function getPool(): Pool | null {
  const url = getDatabaseUrl();
  if (!url) return null;
  if (!globalThis.__diginoPool) {
    globalThis.__diginoPool = new Pool({
      connectionString: url,
      ssl: url.includes("localhost") ? undefined : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return globalThis.__diginoPool;
}

function createSeedData(): MemoryState {
  const now = Date.now();
  const min = 60_000;
  const iso = (deltaMs: number) => new Date(now + deltaMs).toISOString();

  const demoUser: StoredUser = {
    id: "user_founder",
    username: "digino_founder",
    displayName: "امیرعباس",
    passwordHash: hashPassword("digino2026"),
    bio: "بنیان‌گذار دیجی‌نو ✦ Digi Premium Member",
    phone: "+98 912 000 2026",
    avatarColor: "linear-gradient(135deg, #4B6BFF 0%, #7C3AED 100%)",
    avatarInitials: "ام",
    isPremium: true,
    premiumEmoji: "✦",
    profileAccent: "#6C5CE7",
    starsBalance: 4850,
    ghostMode: false,
    customAppIcon: "obsidian",
    online: true,
    lastSeen: iso(0),
    createdAt: iso(-86400_000 * 30),
  };

  const chatsList: DigiChat[] = [
    {
      id: "chat_saved",
      kind: "saved",
      title: "پیام‌های ذخیره‌شده (Digi Cloud)",
      handle: "@saved_cloud",
      description: "فضای ابری اختصاصی و رمزنگاری‌شده با موتور CyDrive",
      avatarColor: "linear-gradient(135deg, #3B82F6 0%, #6D28D9 100%)",
      avatarInitials: "☁",
      verified: true,
      isPremium: true,
      premiumEmoji: "☁",
      unreadCount: 0,
      pinned: true,
      folderIds: ["all", "dm"],
      pinnedMessageId: "msg_saved_1",
      lastMessageText: "فایل Digino-Brand-Kit.zip در موتور CyDrive با AES-256 ذخیره شد",
      lastMessageAt: iso(-4 * min),
    },
    {
      id: "chat_official",
      kind: "channel",
      title: "کانال رسمی Digino",
      handle: "@digino_official",
      description: "اخبار رسمی، آپدیت‌های Digi Premium، نسخه‌های Android، macOS و Windows (Unigram)",
      avatarColor: "linear-gradient(135deg, #4B6BFF 0%, #8B5CF6 100%)",
      avatarInitials: "DN",
      verified: true,
      isPremium: true,
      premiumEmoji: "✦",
      membersCount: 128450,
      boostLevel: 6,
      boostProgress: 84,
      unreadCount: 2,
      pinned: true,
      folderIds: ["all", "channel", "unread"],
      pinnedMessageId: "msg_off_1",
      lastMessageText: "نظرسنجی: کدام قابلیت اختصاصی Digi را بیشتر دوست دارید؟",
      lastMessageAt: iso(-9 * min),
    },
    {
      id: "chat_arash",
      kind: "dm",
      title: "آرش کیانی",
      handle: "@arash_kiani",
      description: "Product Architect • Digi Premium",
      avatarColor: "linear-gradient(135deg, #5B21B6 0%, #2563EB 100%)",
      avatarInitials: "آک",
      isPremium: true,
      premiumEmoji: "⚡",
      online: true,
      unreadCount: 1,
      folderIds: ["all", "dm", "unread"],
      lastMessageText: "تم مشکی و بنفش‌آبی جدید واقعاً حس پریمیوم و خاصی داره! ✦",
      lastMessageAt: iso(-16 * min),
    },
    {
      id: "chat_design_group",
      kind: "group",
      title: "آزمایشگاه طراحی Digino VIP",
      handle: "@digino_design_lab",
      description: "گروه اصلی توسعه کلاینت‌های Android، macOS، Unigram و سرور اختصاصی MTProto",
      avatarColor: "linear-gradient(135deg, #1D4ED8 0%, #7C3AED 100%)",
      avatarInitials: "DL",
      verified: true,
      membersCount: 4820,
      boostLevel: 4,
      boostProgress: 65,
      unreadCount: 5,
      folderIds: ["all", "group", "unread"],
      pinnedMessageId: "msg_grp_1",
      lastMessageText: "سارا: لوگوی کریستالی Nano Banana روی مک و ویندوز بی‌نظیر شده!",
      lastMessageAt: iso(-28 * min),
    },
    {
      id: "chat_secret_sara",
      kind: "secret",
      title: "سارا رضایی",
      handle: "@sara_ux",
      description: "گفتگوی محرمانه سرتاسر رمزنگاری‌شده (Digi Secret E2EE)",
      avatarColor: "linear-gradient(135deg, #312E81 0%, #6D28D9 100%)",
      avatarInitials: "سر",
      isPremium: true,
      premiumEmoji: "🛡",
      online: true,
      unreadCount: 0,
      folderIds: ["all", "dm", "secret"],
      selfDestructSec: 30,
      e2eeFingerprint: "9F4A 7C12 E8B0 44D1 6A9E 2B77 C503 F819",
      lastMessageText: "🔒 پیام محرمانه با تایمر حذف خودکار ۳۰ ثانیه",
      lastMessageAt: iso(-42 * min),
    },
    {
      id: "chat_cydrive_bot",
      kind: "bot",
      title: "CyDrive Cloud Bot",
      handle: "@CyDriveBot",
      description: "ربات کنترل از راه دور موتور CyDrive — دستورات: /stats /search /encrypt /help",
      avatarColor: "linear-gradient(135deg, #0F172A 0%, #4F46E5 100%)",
      avatarInitials: "CY",
      verified: true,
      unreadCount: 0,
      folderIds: ["all", "bot"],
      lastMessageText: "✅ موتور CyDrive آماده است. دستور /stats یا /help را بفرستید.",
      lastMessageAt: iso(-65 * min),
    },
    {
      id: "chat_wallet_bot",
      kind: "bot",
      title: "Digi Stars & Gifts",
      handle: "@DigiWalletBot",
      description: "مدیریت موجودی Digi Stars، ارسال Digi Gifts و ارتقا به Digi Premium",
      avatarColor: "linear-gradient(135deg, #4338CA 0%, #9333EA 100%)",
      avatarInitials: "★",
      verified: true,
      unreadCount: 0,
      folderIds: ["all", "bot"],
      lastMessageText: "موجودی فعلی شما: ۴٬۸۵۰ Digi Stars ✦",
      lastMessageAt: iso(-120 * min),
    },
  ];

  const messagesMap = new Map<string, DigiMessage[]>([
    [
      "chat_saved",
      [
        {
          id: "msg_saved_1",
          chatId: "chat_saved",
          senderId: "user_founder",
          senderName: "امیرعباس",
          senderPremium: true,
          senderEmoji: "✦",
          kind: "text",
          text: "به فضای ابری اختصاصی Digino خوش آمدید! هر فایلی که اینجا یا در تب Digi Cloud آپلود کنید با رمزنگاری AES-256-GCM و ساختار CyDrive ذخیره و دسته‌بندی می‌شود.",
          pinned: true,
          reactions: [{ emoji: "⚡", count: 1, reactedByMe: true }],
          status: "read",
          createdAt: iso(-90 * min),
        },
        {
          id: "msg_saved_2",
          chatId: "chat_saved",
          senderId: "user_founder",
          senderName: "امیرعباس",
          senderPremium: true,
          senderEmoji: "✦",
          kind: "file",
          text: "پکیج کامل لوگوهای Nano Banana و تم‌های اختصاصی دیجی‌نو",
          fileMeta: {
            nodeId: "node_brand_kit",
            fileName: "Digino-Obsidian-Brand-Kit.zip",
            fileSize: 48_240_120,
            mimeType: "application/zip",
            encrypted: true,
            sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
            storageProvider: "cydrive-telegram",
          },
          reactions: [{ emoji: "✦", count: 1, reactedByMe: true }],
          status: "read",
          createdAt: iso(-4 * min),
        },
      ],
    ],
    [
      "chat_official",
      [
        {
          id: "msg_off_1",
          chatId: "chat_official",
          senderId: "channel_official",
          senderName: "کانال رسمی Digino",
          senderPremium: true,
          senderEmoji: "✦",
          kind: "text",
          text: "✨ رونمایی از نسل جدید پیام‌رسان Digino!\n\n• رابط کاربری لوکس در تم Obsidian Black و Electric Violet-Blue\n• قابلیت‌های انحصاری Digi Premium، Digi Stars، Digi Stories، Digi Boost و Digi Gifts\n• موتور ذخیره‌سازی نامحدود و رمزنگاری‌شده Digi Cloud با الهام از CyDrive\n• کلاینت‌های بومی ریبرندشده برای Android، macOS و Windows (Unigram) متصل به سرور اختصاصی شما",
          translatedText:
            "✨ Unveiling next-gen Digino Messenger! Luxury Obsidian Black + Electric Violet-Blue UI, exclusive Digi Premium, Digi Stars, Digi Stories, Digi Boost, Digi Gifts, CyDrive encrypted unlimited cloud, and self-hosted native Android, macOS, and Windows (Unigram) clients.",
          pinned: true,
          views: 42890,
          reactions: [
            { emoji: "🔥", count: 1842, reactedByMe: true },
            { emoji: "✦", count: 964, isStarReaction: true },
            { emoji: "💜", count: 619 },
          ],
          status: "read",
          createdAt: iso(-55 * min),
        },
        {
          id: "msg_off_2",
          chatId: "chat_official",
          senderId: "channel_official",
          senderName: "کانال رسمی Digino",
          senderPremium: true,
          senderEmoji: "✦",
          kind: "poll",
          text: "نظرسنجی رسمی دیجی‌نو",
          poll: {
            question: "کدام قابلیت اختصاصی Digino را بیشتر دوست دارید؟",
            totalVotes: 3412,
            options: [
              { id: "opt_1", text: "Digi Cloud نامحدود و رمزنگاری‌شده (CyDrive)", votes: 1490, votedByMe: true },
              { id: "opt_2", text: "تم Obsidian مشکی-بنفش‌آبی و Digi Premium", votes: 1120 },
              { id: "opt_3", text: "سرور اختصاصی MTProto روی Android / macOS / Unigram", votes: 542 },
              { id: "opt_4", text: "Digi Stars، Digi Gifts و Digi Stories", votes: 260 },
            ],
          },
          views: 28410,
          reactions: [{ emoji: "⚡", count: 412 }],
          status: "read",
          createdAt: iso(-9 * min),
        },
      ],
    ],
    [
      "chat_arash",
      [
        {
          id: "msg_ar_1",
          chatId: "chat_arash",
          senderId: "user_arash",
          senderName: "آرش کیانی",
          senderPremium: true,
          senderEmoji: "⚡",
          kind: "text",
          text: "سلام! نسخه جدید Digino رو تست کردم، سرعت باز شدن چت‌ها و انیمیشن حباب‌ها فوق‌العاده نرم شده.",
          translatedText:
            "Hey! Tested the new Digino build — chat opening speed and bubble animations feel super smooth.",
          reactions: [{ emoji: "💜", count: 1, reactedByMe: true }],
          status: "read",
          createdAt: iso(-35 * min),
        },
        {
          id: "msg_ar_2",
          chatId: "chat_arash",
          senderId: "user_arash",
          senderName: "آرش کیانی",
          senderPremium: true,
          senderEmoji: "⚡",
          kind: "voice",
          text: "پیام صوتی",
          voiceDurationSec: 19,
          voiceWaveform: [18, 42, 65, 84, 52, 91, 74, 38, 66, 95, 80, 48, 72, 60, 88, 54, 41, 77, 63, 35, 58, 82, 44, 29],
          voiceTranscript:
            "رونویسی هوشمند Digi Premium: «فایل‌های سنگین ۴ گیگابایتی رو هم با CyDrive بدون اشغال فضای سرور آپلود کردم، عالی کار کرد!»",
          reactions: [{ emoji: "🔥", count: 1 }],
          status: "read",
          createdAt: iso(-24 * min),
        },
        {
          id: "msg_ar_3",
          chatId: "chat_arash",
          senderId: "user_founder",
          senderName: "امیرعباس",
          senderPremium: true,
          senderEmoji: "✦",
          kind: "gift",
          text: "یک هدیه کلکسیونی Digi Gift ارسال شد",
          gift: {
            giftId: "gift_obsidian_crown",
            title: "کریستال ابسیدین دیجی",
            starsCost: 250,
            icon: "/brand/gifts.webp",
            note: "بابت طراحی بی‌نظیر معماری دیجی‌نو! ✦",
            rarity: "Obsidian",
            senderName: "امیرعباس",
          },
          reactions: [{ emoji: "🤩", count: 2, reactedByMe: true }],
          status: "read",
          createdAt: iso(-19 * min),
        },
        {
          id: "msg_ar_4",
          chatId: "chat_arash",
          senderId: "user_arash",
          senderName: "آرش کیانی",
          senderPremium: true,
          senderEmoji: "⚡",
          kind: "text",
          text: "تم مشکی و بنفش‌آبی جدید واقعاً حس پریمیوم و خاصی داره! راستی کد دعوت VIP رو با اسپویلر برات فرستادم: ||DIGINO-VIP-OBSIDIAN-2026||",
          spoiler: true,
          reactions: [],
          status: "read",
          createdAt: iso(-16 * min),
        },
      ],
    ],
    [
      "chat_design_group",
      [
        {
          id: "msg_grp_1",
          chatId: "chat_design_group",
          senderId: "user_founder",
          senderName: "امیرعباس",
          senderPremium: true,
          senderEmoji: "✦",
          kind: "text",
          text: "📌 پلتفرم کامل Digino شامل Web/PWA (Vercel)، سورس ریبرندشده Android، macOS و Windows (Unigram) به‌همراه کیت Docker سرور اختصاصی آماده است.",
          pinned: true,
          reactions: [
            { emoji: "🚀", count: 38, reactedByMe: true },
            { emoji: "✦", count: 19, isStarReaction: true },
          ],
          status: "read",
          createdAt: iso(-70 * min),
        },
        {
          id: "msg_grp_2",
          chatId: "chat_design_group",
          senderId: "user_sara",
          senderName: "سارا رضایی",
          senderPremium: true,
          senderEmoji: "🎨",
          kind: "text",
          text: "لوگوهای کریستالی ساخته‌شده با Nano Banana برای بخش‌های Digi Premium، Digi Stars، Digi Cloud و Digi Secret روی پس‌زمینه #07070D فوق‌العاده یکدست شده‌اند!",
          replyToId: "msg_grp_1",
          replyPreview: {
            senderName: "امیرعباس",
            text: "پلتفرم کامل Digino شامل Web/PWA و کلاینت‌های بومی...",
          },
          reactions: [{ emoji: "💜", count: 24 }],
          status: "read",
          createdAt: iso(-28 * min),
        },
      ],
    ],
    [
      "chat_secret_sara",
      [
        {
          id: "msg_sec_1",
          chatId: "chat_secret_sara",
          senderId: "system",
          senderName: "Digi Secret",
          kind: "system",
          text: "گفتگوی محرمانه سرتاسر رمزنگاری‌شده (AES-256 + Diffie-Hellman) فعال شد. فوروارد و اسکرین‌شات محدود است.",
          reactions: [],
          status: "read",
          createdAt: iso(-50 * min),
        },
        {
          id: "msg_sec_2",
          chatId: "chat_secret_sara",
          senderId: "user_sara",
          senderName: "سارا رضایی",
          senderPremium: true,
          senderEmoji: "🛡",
          kind: "text",
          text: "کلیدهای RSA سرور اختصاصی MTProto دیجی‌نو رو آماده کردم. این پیام ۳۰ ثانیه بعد از خواندن به صورت خودکار پاک می‌شود.",
          selfDestructSec: 30,
          reactions: [{ emoji: "🔐", count: 1, reactedByMe: true }],
          status: "read",
          createdAt: iso(-42 * min),
        },
      ],
    ],
    [
      "chat_cydrive_bot",
      [
        {
          id: "msg_bot_1",
          chatId: "chat_cydrive_bot",
          senderId: "bot_cydrive",
          senderName: "CyDrive Cloud Bot",
          kind: "text",
          text: "🛰 به CyDrive Cloud Bot (نسخه اختصاصی Digino) خوش آمدید!\n\nدستورات فعال:\n• /stats — نمایش آمار فضای ابری و فایل‌های رمزنگاری‌شده\n• /search <نام> — جستجوی سریع در دیتابیس VFS\n• /encrypt — وضعیت رمزنگاری AES-256-GCM\n• /help — راهنمای اتصال به کانال ذخیره‌سازی تلگرام",
          reactions: [],
          status: "read",
          createdAt: iso(-65 * min),
        },
      ],
    ],
    [
      "chat_wallet_bot",
      [
        {
          id: "msg_wal_1",
          chatId: "chat_wallet_bot",
          senderId: "bot_wallet",
          senderName: "Digi Stars & Gifts",
          kind: "text",
          text: "✦ کیف‌پول Digi Stars شما فعال است.\nموجودی فعلی: ۴٬۸۵۰ Digi Stars\nاشتراک فعلی: Digi Premium (فعال)\n\nبرای ارسال هدیه کلکسیونی Digi Gift یا بوست کانال، از دکمه 🎁 در هر چت یا منوی Digi Stars استفاده کنید.",
          reactions: [],
          status: "read",
          createdAt: iso(-120 * min),
        },
      ],
    ],
  ]);

  const stories: DigiStory[] = [
    {
      id: "story_1",
      authorId: "channel_official",
      authorName: "Digino",
      authorHandle: "@digino_official",
      authorColor: "linear-gradient(135deg, #4B6BFF 0%, #8B5CF6 100%)",
      authorInitials: "DN",
      authorPremium: true,
      caption: "نسل جدید پیام‌رسان با تم ابسیدین و بنفش‌آبی، موتور ابری CyDrive و سرور اختصاصی ✦",
      gradient: "linear-gradient(150deg, #090A16 0%, #1E1B4B 45%, #4C1D95 100%)",
      mediaEmoji: "✦",
      imageUrl: "/brand/logo.webp",
      views: 18420,
      expiresHours: 48,
      createdAt: iso(-30 * min),
    },
    {
      id: "story_2",
      authorId: "user_arash",
      authorName: "آرش کیانی",
      authorHandle: "@arash_kiani",
      authorColor: "linear-gradient(135deg, #5B21B6 0%, #2563EB 100%)",
      authorInitials: "آک",
      authorPremium: true,
      caption: "تست سرعت آپلود روی Digi Cloud — رمزنگاری AES-256-GCM در کمتر از یک ثانیه ⚡",
      gradient: "linear-gradient(145deg, #060918 0%, #1E3A8A 50%, #5B21B6 100%)",
      mediaEmoji: "☁",
      imageUrl: "/brand/cloud.webp",
      views: 412,
      expiresHours: 24,
      createdAt: iso(-80 * min),
    },
    {
      id: "story_3",
      authorId: "user_sara",
      authorName: "سارا رضایی",
      authorHandle: "@sara_ux",
      authorColor: "linear-gradient(135deg, #4338CA 0%, #7C3AED 100%)",
      authorInitials: "سر",
      authorPremium: true,
      caption: "پک آیکون‌های اختصاصی Nano Banana برای اندروید، مک و ویندوز آماده شد!",
      gradient: "linear-gradient(155deg, #0D0B1E 0%, #312E81 55%, #6D28D9 100%)",
      mediaEmoji: "💎",
      imageUrl: "/brand/premium.webp",
      views: 893,
      expiresHours: 24,
      createdAt: iso(-140 * min),
    },
    {
      id: "story_4",
      authorId: "bot_wallet",
      authorName: "Digi Stars",
      authorHandle: "@DigiWalletBot",
      authorColor: "linear-gradient(135deg, #3730A3 0%, #9333EA 100%)",
      authorInitials: "★",
      authorPremium: true,
      caption: "کلکسیون هدایای کریستالی Digi Gifts با پس‌زمینه ابسیدین منتشر شد 🎁",
      gradient: "linear-gradient(150deg, #0A0816 0%, #4C1D95 50%, #2563EB 100%)",
      mediaEmoji: "🎁",
      imageUrl: "/brand/gifts.webp",
      views: 5610,
      expiresHours: 48,
      createdAt: iso(-210 * min),
    },
  ];

  const cydriveNodes: CyDriveNode[] = [
    {
      id: "folder_docs",
      parentId: null,
      name: "اسناد و پروژه‌ها",
      isFolder: true,
      mimeType: "inode/directory",
      sizeBytes: 0,
      sha256: "",
      encrypted: true,
      chunksCount: 0,
      storageProvider: "cydrive-telegram",
      createdAt: iso(-86400_000 * 5),
    },
    {
      id: "folder_media",
      parentId: null,
      name: "مدیا و استریم 4K",
      isFolder: true,
      mimeType: "inode/directory",
      sizeBytes: 0,
      sha256: "",
      encrypted: false,
      chunksCount: 0,
      storageProvider: "cydrive-telegram",
      createdAt: iso(-86400_000 * 4),
    },
    {
      id: "folder_vault",
      parentId: null,
      name: "گاوصندوق AES-256",
      isFolder: true,
      mimeType: "inode/directory",
      sizeBytes: 0,
      sha256: "",
      encrypted: true,
      chunksCount: 0,
      storageProvider: "cydrive-telegram",
      createdAt: iso(-86400_000 * 3),
    },
    {
      id: "node_brand_kit",
      parentId: "folder_docs",
      name: "Digino-Obsidian-Brand-Kit.zip",
      isFolder: false,
      mimeType: "application/zip",
      sizeBytes: 48_240_120,
      sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      encrypted: true,
      chunksCount: 3,
      storageProvider: "cydrive-telegram",
      createdAt: iso(-3600_000 * 2),
    },
    {
      id: "node_mtproto_spec",
      parentId: "folder_vault",
      name: "digino-mtproto-keys.pub",
      isFolder: false,
      mimeType: "text/plain",
      sizeBytes: 2048,
      sha256: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92",
      encrypted: true,
      chunksCount: 1,
      storageProvider: "postgres-vault",
      inlineDataBase64: Buffer.from(
        "# Digino Custom MTProto Public Key Configuration\nHOST=mtproto.digino.app\nPORT=443\nDC_ID=2\nCIPHER=AES-256-IGE\n"
      ).toString("base64"),
      createdAt: iso(-3600_000 * 6),
    },
    {
      id: "node_logo_master",
      parentId: "folder_media",
      name: "Digino-Logo-Master-NanoBanana.webp",
      isFolder: false,
      mimeType: "image/webp",
      sizeBytes: 20_480,
      sha256: "a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3",
      encrypted: false,
      chunksCount: 1,
      storageProvider: "edge-cache",
      createdAt: iso(-3600_000 * 1),
    },
  ];

  const transactions: StarTransaction[] = [
    {
      id: "tx_1",
      title: "شارژ خوش‌آمدگویی بنیان‌گذار Digino",
      amount: 5000,
      kind: "credit",
      createdAt: iso(-86400_000 * 2),
    },
    {
      id: "tx_2",
      title: "ارسال هدیه کریستال ابسیدین به آرش کیانی",
      amount: -250,
      kind: "gift",
      createdAt: iso(-19 * min),
    },
    {
      id: "tx_3",
      title: "پاداش بوست کانال رسمی Digino",
      amount: 100,
      kind: "boost",
      createdAt: iso(-10 * min),
    },
  ];

  return {
    users: new Map([[demoUser.id, demoUser]]),
    chats: new Map(chatsList.map((c) => [c.id, c])),
    messages: messagesMap,
    stories,
    cydrive: new Map(cydriveNodes.map((n) => [n.id, n])),
    transactions,
    initialized: true,
  };
}

function getMemory(): MemoryState {
  if (!globalThis.__diginoMemory) {
    globalThis.__diginoMemory = createSeedData();
  }
  return globalThis.__diginoMemory;
}

async function ensurePgTables(pool: Pool): Promise<boolean> {
  if (globalThis.__diginoPgReady) return true;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS digino_users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        display_name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        bio TEXT DEFAULT '',
        phone TEXT DEFAULT '',
        avatar_color TEXT NOT NULL DEFAULT 'linear-gradient(135deg, #4B6BFF 0%, #7C3AED 100%)',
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
        avatar_color TEXT NOT NULL,
        avatar_initials TEXT NOT NULL,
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
        image_url TEXT,
        views INTEGER NOT NULL DEFAULT 1,
        expires_hours INTEGER NOT NULL DEFAULT 24,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS digino_cydrive_nodes (
        id TEXT PRIMARY KEY,
        parent_id TEXT,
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
      CREATE TABLE IF NOT EXISTS digino_star_transactions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        amount INTEGER NOT NULL,
        kind TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Seed initial chats if empty
    const countRes = await pool.query("SELECT COUNT(*)::int AS cnt FROM digino_chats");
    if ((countRes.rows[0]?.cnt ?? 0) === 0) {
      const seed = createSeedData();
      for (const u of seed.users.values()) {
        await pool.query(
          `INSERT INTO digino_users (id, username, display_name, password_hash, bio, phone, avatar_color, avatar_initials, is_premium, premium_emoji, profile_accent, stars_balance, ghost_mode, custom_app_icon, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) ON CONFLICT DO NOTHING`,
          [
            u.id, u.username, u.displayName, u.passwordHash, u.bio, u.phone || "",
            u.avatarColor, u.avatarInitials, u.isPremium, u.premiumEmoji, u.profileAccent,
            u.starsBalance, u.ghostMode, u.customAppIcon, u.createdAt,
          ]
        );
      }
      for (const c of seed.chats.values()) {
        await pool.query(
          `INSERT INTO digino_chats (id, kind, title, handle, description, avatar_color, avatar_initials, verified, is_premium, premium_emoji, members_count, boost_level, boost_progress, pinned, muted, folder_ids, self_destruct_sec, e2ee_fingerprint, pinned_message_id, last_message_text, last_message_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21) ON CONFLICT DO NOTHING`,
          [
            c.id, c.kind, c.title, c.handle, c.description, c.avatarColor, c.avatarInitials,
            Boolean(c.verified), Boolean(c.isPremium), c.premiumEmoji || "", c.membersCount || 2,
            c.boostLevel || 0, c.boostProgress || 0, Boolean(c.pinned), Boolean(c.muted),
            JSON.stringify(c.folderIds), c.selfDestructSec || 0, c.e2eeFingerprint || "",
            c.pinnedMessageId || "", c.lastMessageText, c.lastMessageAt,
          ]
        );
      }
      for (const msgs of seed.messages.values()) {
        for (const m of msgs) {
          await pool.query(
            `INSERT INTO digino_messages (id, chat_id, sender_id, sender_name, sender_premium, sender_emoji, kind, text, translated_text, spoiler, silent, self_destruct_sec, reply_to_id, reply_preview, forwarded_from, reactions, voice_duration_sec, voice_waveform, voice_transcript, file_meta, poll, gift, views, edited, pinned, status, created_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27) ON CONFLICT DO NOTHING`,
            [
              m.id, m.chatId, m.senderId, m.senderName, Boolean(m.senderPremium), m.senderEmoji || "",
              m.kind, m.text, m.translatedText || null, Boolean(m.spoiler), Boolean(m.silent),
              m.selfDestructSec || 0, m.replyToId || null, m.replyPreview ? JSON.stringify(m.replyPreview) : null,
              m.forwardedFrom || null, JSON.stringify(m.reactions), m.voiceDurationSec || null,
              m.voiceWaveform ? JSON.stringify(m.voiceWaveform) : null, m.voiceTranscript || null,
              m.fileMeta ? JSON.stringify(m.fileMeta) : null, m.poll ? JSON.stringify(m.poll) : null,
              m.gift ? JSON.stringify(m.gift) : null, m.views || 1, Boolean(m.edited), Boolean(m.pinned),
              m.status, m.createdAt,
            ]
          );
        }
      }
      for (const s of seed.stories) {
        await pool.query(
          `INSERT INTO digino_stories (id, author_id, author_name, author_handle, author_color, author_initials, author_premium, caption, gradient, media_emoji, image_url, views, expires_hours, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT DO NOTHING`,
          [
            s.id, s.authorId, s.authorName, s.authorHandle, s.authorColor, s.authorInitials,
            s.authorPremium, s.caption, s.gradient, s.mediaEmoji || "✦", s.imageUrl || null,
            s.views, s.expiresHours, s.createdAt,
          ]
        );
      }
      for (const n of seed.cydrive.values()) {
        await pool.query(
          `INSERT INTO digino_cydrive_nodes (id, parent_id, name, is_folder, mime_type, size_bytes, sha256, encrypted, chunks_count, storage_provider, tg_message_id, tg_file_id, inline_data_base64, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT DO NOTHING`,
          [
            n.id, n.parentId, n.name, n.isFolder, n.mimeType, n.sizeBytes, n.sha256,
            n.encrypted, n.chunksCount, n.storageProvider, n.tgMessageId || null,
            n.tgFileId || null, n.inlineDataBase64 || null, n.createdAt,
          ]
        );
      }
    }
    globalThis.__diginoPgReady = true;
    return true;
  } catch (err) {
    console.error("Digino PostgreSQL init fallback:", err);
    return false;
  }
}

function sanitizeUser(u: StoredUser): DigiUser {
  const { passwordHash: _ignored, ...clean } = u;
  void _ignored;
  return clean;
}

export async function getActiveUser(userId?: string | null): Promise<DigiUser> {
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    const res = userId
      ? await pool.query("SELECT * FROM digino_users WHERE id = $1 LIMIT 1", [userId])
      : await pool.query("SELECT * FROM digino_users ORDER BY created_at ASC LIMIT 1");
    if (res.rows[0]) {
      const r = res.rows[0];
      return {
        id: r.id,
        username: r.username,
        displayName: r.display_name,
        bio: r.bio || "",
        phone: r.phone || "",
        avatarColor: r.avatar_color,
        avatarInitials: r.avatar_initials,
        isPremium: r.is_premium,
        premiumEmoji: r.premium_emoji,
        profileAccent: r.profile_accent,
        starsBalance: r.stars_balance,
        ghostMode: r.ghost_mode,
        customAppIcon: r.custom_app_icon,
        online: true,
        lastSeen: new Date().toISOString(),
        createdAt: new Date(r.created_at).toISOString(),
      };
    }
  }
  const mem = getMemory();
  if (userId && mem.users.has(userId)) {
    return sanitizeUser(mem.users.get(userId)!);
  }
  return sanitizeUser(Array.from(mem.users.values())[0]);
}

export async function registerUser(
  username: string,
  displayName: string,
  password: string
): Promise<{ user?: DigiUser; error?: string }> {
  const normalized = username.trim().toLowerCase().replace(/^@/, "");
  if (!/^[a-z0-9_]{3,24}$/.test(normalized)) {
    return { error: "نام کاربری باید بین ۳ تا ۲۴ کاراکتر انگلیسی/عدد باشد." };
  }
  if (password.length < 4) {
    return { error: "رمز عبور باید حداقل ۴ کاراکتر باشد." };
  }

  const initials = displayName.trim().slice(0, 2).toUpperCase() || "DG";
  const newUser: StoredUser = {
    id: `user_${crypto.randomUUID().slice(0, 8)}`,
    username: normalized,
    displayName: displayName.trim() || normalized,
    passwordHash: hashPassword(password),
    bio: "عضو جدید پیام‌رسان Digino ✦",
    avatarColor: "linear-gradient(135deg, #4B6BFF 0%, #8B5CF6 100%)",
    avatarInitials: initials,
    isPremium: true,
    premiumEmoji: "✦",
    profileAccent: "#6C5CE7",
    starsBalance: 2500,
    ghostMode: false,
    customAppIcon: "obsidian",
    online: true,
    lastSeen: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };

  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    const exists = await pool.query("SELECT id FROM digino_users WHERE username = $1", [normalized]);
    if (exists.rows.length > 0) {
      return { error: "این نام کاربری قبلاً ثبت شده است." };
    }
    await pool.query(
      `INSERT INTO digino_users (id, username, display_name, password_hash, bio, avatar_color, avatar_initials, is_premium, premium_emoji, profile_accent, stars_balance, ghost_mode, custom_app_icon, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        newUser.id, newUser.username, newUser.displayName, newUser.passwordHash,
        newUser.bio, newUser.avatarColor, newUser.avatarInitials, newUser.isPremium,
        newUser.premiumEmoji, newUser.profileAccent, newUser.starsBalance,
        newUser.ghostMode, newUser.customAppIcon, newUser.createdAt,
      ]
    );
    return { user: sanitizeUser(newUser) };
  }

  const mem = getMemory();
  for (const existing of mem.users.values()) {
    if (existing.username === normalized) {
      return { error: "این نام کاربری قبلاً ثبت شده است." };
    }
  }
  mem.users.set(newUser.id, newUser);
  return { user: sanitizeUser(newUser) };
}

export async function loginUser(
  username: string,
  password: string
): Promise<{ user?: DigiUser; error?: string }> {
  const normalized = username.trim().toLowerCase().replace(/^@/, "");
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    const res = await pool.query("SELECT * FROM digino_users WHERE username = $1 LIMIT 1", [normalized]);
    const r = res.rows[0];
    if (!r || !verifyPassword(password, r.password_hash)) {
      return { error: "نام کاربری یا رمز عبور اشتباه است." };
    }
    return { user: await getActiveUser(r.id) };
  }

  const mem = getMemory();
  for (const u of mem.users.values()) {
    if (u.username === normalized && verifyPassword(password, u.passwordHash)) {
      return { user: sanitizeUser(u) };
    }
  }
  return { error: "نام کاربری یا رمز عبور اشتباه است." };
}

export async function updateUserProfile(
  userId: string,
  patch: Partial<
    Pick<
      DigiUser,
      | "displayName"
      | "bio"
      | "isPremium"
      | "premiumEmoji"
      | "profileAccent"
      | "ghostMode"
      | "customAppIcon"
      | "starsBalance"
    >
  >
): Promise<DigiUser> {
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    const current = await getActiveUser(userId);
    const merged = { ...current, ...patch };
    await pool.query(
      `UPDATE digino_users
       SET display_name=$2, bio=$3, is_premium=$4, premium_emoji=$5, profile_accent=$6, ghost_mode=$7, custom_app_icon=$8, stars_balance=$9
       WHERE id=$1`,
      [
        merged.id, merged.displayName, merged.bio, merged.isPremium,
        merged.premiumEmoji, merged.profileAccent, merged.ghostMode,
        merged.customAppIcon, merged.starsBalance,
      ]
    );
    return merged;
  }

  const mem = getMemory();
  const u = mem.users.get(userId) || Array.from(mem.users.values())[0];
  Object.assign(u, patch);
  return sanitizeUser(u);
}

export async function listChats(): Promise<DigiChat[]> {
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    const res = await pool.query(
      "SELECT * FROM digino_chats ORDER BY pinned DESC, last_message_at DESC"
    );
    return res.rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      title: r.title,
      handle: r.handle,
      description: r.description || "",
      avatarColor: r.avatar_color,
      avatarInitials: r.avatar_initials,
      verified: r.verified,
      isPremium: r.is_premium,
      premiumEmoji: r.premium_emoji || undefined,
      online: r.kind === "dm" || r.kind === "secret",
      membersCount: r.members_count,
      boostLevel: r.boost_level,
      boostProgress: r.boost_progress,
      unreadCount: 0,
      pinned: r.pinned,
      muted: r.muted,
      folderIds: Array.isArray(r.folder_ids) ? r.folder_ids : ["all"],
      selfDestructSec: r.self_destruct_sec || undefined,
      e2eeFingerprint: r.e2ee_fingerprint || undefined,
      pinnedMessageId: r.pinned_message_id || undefined,
      lastMessageText: r.last_message_text || "",
      lastMessageAt: new Date(r.last_message_at).toISOString(),
    }));
  }

  const mem = getMemory();
  return Array.from(mem.chats.values()).sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
  });
}

export async function createChat(input: {
  title: string;
  kind: DigiChat["kind"];
  description?: string;
}): Promise<DigiChat> {
  const id = `chat_${crypto.randomUUID().slice(0, 8)}`;
  const slug = input.title
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "_")
    .slice(0, 18);
  const chat: DigiChat = {
    id,
    kind: input.kind,
    title: input.title.trim(),
    handle: `@${slug || id}`,
    description: input.description || `ساخته‌شده در Digino (${input.kind})`,
    avatarColor:
      input.kind === "secret"
        ? "linear-gradient(135deg, #312E81 0%, #6D28D9 100%)"
        : "linear-gradient(135deg, #4B6BFF 0%, #7C3AED 100%)",
    avatarInitials: input.title.trim().slice(0, 2).toUpperCase() || "DG",
    verified: input.kind === "channel",
    isPremium: true,
    premiumEmoji: input.kind === "secret" ? "🛡" : "✦",
    membersCount: input.kind === "group" || input.kind === "channel" ? 1 : 2,
    boostLevel: input.kind === "channel" ? 1 : 0,
    boostProgress: input.kind === "channel" ? 20 : 0,
    unreadCount: 0,
    folderIds: ["all", input.kind === "secret" ? "secret" : input.kind],
    selfDestructSec: input.kind === "secret" ? 30 : undefined,
    e2eeFingerprint:
      input.kind === "secret"
        ? crypto
            .randomBytes(16)
            .toString("hex")
            .toUpperCase()
            .match(/.{1,4}/g)
            ?.join(" ")
        : undefined,
    lastMessageText:
      input.kind === "secret"
        ? "🔒 گفتگوی محرمانه با رمزنگاری سرتاسری ساخته شد"
        : "گفتگوی جدید در Digino آغاز شد",
    lastMessageAt: new Date().toISOString(),
  };

  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    await pool.query(
      `INSERT INTO digino_chats (id, kind, title, handle, description, avatar_color, avatar_initials, verified, is_premium, premium_emoji, members_count, boost_level, boost_progress, pinned, muted, folder_ids, self_destruct_sec, e2ee_fingerprint, last_message_text, last_message_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
      [
        chat.id, chat.kind, chat.title, chat.handle, chat.description, chat.avatarColor,
        chat.avatarInitials, Boolean(chat.verified), Boolean(chat.isPremium), chat.premiumEmoji || "",
        chat.membersCount || 1, chat.boostLevel || 0, chat.boostProgress || 0, false, false,
        JSON.stringify(chat.folderIds), chat.selfDestructSec || 0, chat.e2eeFingerprint || "",
        chat.lastMessageText, chat.lastMessageAt,
      ]
    );
    return chat;
  }

  const mem = getMemory();
  mem.chats.set(chat.id, chat);
  mem.messages.set(chat.id, [
    {
      id: `msg_sys_${crypto.randomUUID().slice(0, 6)}`,
      chatId: chat.id,
      senderId: "system",
      senderName: "Digino",
      kind: "system",
      text: chat.lastMessageText,
      reactions: [],
      status: "read",
      createdAt: chat.lastMessageAt,
    },
  ]);
  return chat;
}

export async function listMessages(chatId: string): Promise<DigiMessage[]> {
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    const res = await pool.query(
      "SELECT * FROM digino_messages WHERE chat_id = $1 ORDER BY created_at ASC",
      [chatId]
    );
    return res.rows.map((r) => ({
      id: r.id,
      chatId: r.chat_id,
      senderId: r.sender_id,
      senderName: r.sender_name,
      senderPremium: r.sender_premium,
      senderEmoji: r.sender_emoji || undefined,
      kind: r.kind,
      text: r.text,
      translatedText: r.translated_text || undefined,
      spoiler: r.spoiler,
      silent: r.silent,
      selfDestructSec: r.self_destruct_sec || undefined,
      replyToId: r.reply_to_id || undefined,
      replyPreview: r.reply_preview || undefined,
      forwardedFrom: r.forwarded_from || undefined,
      reactions: Array.isArray(r.reactions) ? r.reactions : [],
      voiceDurationSec: r.voice_duration_sec || undefined,
      voiceWaveform: r.voice_waveform || undefined,
      voiceTranscript: r.voice_transcript || undefined,
      fileMeta: r.file_meta || undefined,
      poll: r.poll || undefined,
      gift: r.gift || undefined,
      views: r.views || 1,
      edited: r.edited,
      pinned: r.pinned,
      status: r.status,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }

  const mem = getMemory();
  return mem.messages.get(chatId) || [];
}

export async function addMessage(
  msg: Omit<DigiMessage, "id" | "createdAt" | "status" | "reactions"> & {
    reactions?: DigiMessage["reactions"];
  }
): Promise<{ message: DigiMessage; botReply?: DigiMessage }> {
  const full: DigiMessage = {
    ...msg,
    id: `msg_${crypto.randomUUID().slice(0, 10)}`,
    reactions: msg.reactions || [],
    status: "read",
    createdAt: new Date().toISOString(),
  };

  const previewText =
    full.kind === "voice"
      ? "🎤 پیام صوتی"
      : full.kind === "file"
      ? `📎 ${full.fileMeta?.fileName || "فایل"}`
      : full.kind === "gift"
      ? `🎁 هدیه ${full.gift?.title || "Digi Gift"}`
      : full.kind === "poll"
      ? `📊 نظرسنجی: ${full.poll?.question || ""}`
      : full.text;

  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    await pool.query(
      `INSERT INTO digino_messages (id, chat_id, sender_id, sender_name, sender_premium, sender_emoji, kind, text, translated_text, spoiler, silent, self_destruct_sec, reply_to_id, reply_preview, forwarded_from, reactions, voice_duration_sec, voice_waveform, voice_transcript, file_meta, poll, gift, views, edited, pinned, status, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27)`,
      [
        full.id, full.chatId, full.senderId, full.senderName, Boolean(full.senderPremium),
        full.senderEmoji || "", full.kind, full.text, full.translatedText || null,
        Boolean(full.spoiler), Boolean(full.silent), full.selfDestructSec || 0,
        full.replyToId || null, full.replyPreview ? JSON.stringify(full.replyPreview) : null,
        full.forwardedFrom || null, JSON.stringify(full.reactions), full.voiceDurationSec || null,
        full.voiceWaveform ? JSON.stringify(full.voiceWaveform) : null, full.voiceTranscript || null,
        full.fileMeta ? JSON.stringify(full.fileMeta) : null, full.poll ? JSON.stringify(full.poll) : null,
        full.gift ? JSON.stringify(full.gift) : null, full.views || 1, Boolean(full.edited),
        Boolean(full.pinned), full.status, full.createdAt,
      ]
    );
    await pool.query(
      "UPDATE digino_chats SET last_message_text=$2, last_message_at=$3 WHERE id=$1",
      [full.chatId, previewText, full.createdAt]
    );
  } else {
    const mem = getMemory();
    const list = mem.messages.get(full.chatId) || [];
    list.push(full);
    mem.messages.set(full.chatId, list);
    const chat = mem.chats.get(full.chatId);
    if (chat) {
      chat.lastMessageText = previewText;
      chat.lastMessageAt = full.createdAt;
    }
  }

  // Interactive Bot Replies for @CyDriveBot and @DigiWalletBot
  let botReply: DigiMessage | undefined;
  if (full.chatId === "chat_cydrive_bot" && full.senderId !== "bot_cydrive") {
    const cmd = full.text.trim();
    const nodes = await listCyDriveNodes();
    const files = nodes.filter((n) => !n.isFolder);
    const totalBytes = files.reduce((acc, f) => acc + f.sizeBytes, 0);
    let replyText = "دستور نامعتبر است. از /stats، /search <نام>، /encrypt یا /help استفاده کنید.";

    if (cmd.startsWith("/stats")) {
      replyText = `📊 گزارش زنده موتور CyDrive:\n• تعداد کل فایل‌ها: ${files.length}\n• حجم کل فضای ابری: ${(
        totalBytes /
        (1024 * 1024)
      ).toFixed(2)} MB (نامحدود)\n• پل تلگرام: ${
        isCyDriveTelegramConfigured() ? "متصل (Telegram MTProto/Bot Bridge)" : "حالت Hybrid Vault"
      }\n• رمزنگاری پیش‌فرض: AES-256-GCM Zero-Knowledge`;
    } else if (cmd.startsWith("/search")) {
      const q = cmd.replace("/search", "").trim().toLowerCase();
      const found = files.filter((f) => f.name.toLowerCase().includes(q));
      replyText =
        found.length > 0
          ? `🔍 نتایج جستجو برای «${q}»:\n` +
            found
              .map(
                (f) =>
                  `• ${f.name} (${(f.sizeBytes / 1024).toFixed(1)} KB) ${
                    f.encrypted ? "🔐 AES-256" : ""
                  }`
              )
              .join("\n")
          : `فایلی با عبارت «${q}» در CyDrive پیدا نشد.`;
    } else if (cmd.startsWith("/encrypt")) {
      replyText =
        "🔐 موتور رمزنگاری Zero-Knowledge فعال است:\nالگوریتم: AES-256-GCM\nتولید کلید: PBKDF2-HMAC-SHA256 (100,000 تکرار)\nهش یکپارچگی: SHA-256";
    } else if (cmd.startsWith("/help")) {
      replyText =
        "🛰 راهنمای اتصال نامحدود CyDrive:\n۱. در Vercel متغیرهای CYDRIVE_BOT_TOKEN و CYDRIVE_STORAGE_CHAT_ID را ست کنید.\n۲. هر فایلی که در تب Digi Cloud آپلود کنید، پس از رمزنگاری AES-256 مستقیماً به کانال خصوصی تلگرام ارسال شده و بدون اشغال فضای هاست ذخیره می‌شود.";
    }

    const res = await addMessage({
      chatId: "chat_cydrive_bot",
      senderId: "bot_cydrive",
      senderName: "CyDrive Cloud Bot",
      kind: "text",
      text: replyText,
    });
    botReply = res.message;
  }

  return { message: full, botReply };
}

export async function reactToMessage(
  chatId: string,
  messageId: string,
  emoji: string,
  isStarReaction = false
): Promise<DigiMessage | null> {
  const messages = await listMessages(chatId);
  const target = messages.find((m) => m.id === messageId);
  if (!target) return null;

  const existing = target.reactions.find((r) => r.emoji === emoji);
  if (existing) {
    if (existing.reactedByMe) {
      existing.count = Math.max(0, existing.count - 1);
      existing.reactedByMe = false;
      if (existing.count === 0) {
        target.reactions = target.reactions.filter((r) => r.emoji !== emoji);
      }
    } else {
      existing.count += 1;
      existing.reactedByMe = true;
    }
  } else {
    target.reactions.push({ emoji, count: 1, reactedByMe: true, isStarReaction });
  }

  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    await pool.query("UPDATE digino_messages SET reactions=$2 WHERE id=$1", [
      messageId,
      JSON.stringify(target.reactions),
    ]);
  }
  return target;
}

export async function votePoll(
  chatId: string,
  messageId: string,
  optionId: string
): Promise<DigiMessage | null> {
  const messages = await listMessages(chatId);
  const target = messages.find((m) => m.id === messageId);
  if (!target || !target.poll) return null;

  for (const opt of target.poll.options) {
    if (opt.votedByMe) {
      opt.votes = Math.max(0, opt.votes - 1);
      opt.votedByMe = false;
    }
  }
  const chosen = target.poll.options.find((o) => o.id === optionId);
  if (chosen) {
    chosen.votes += 1;
    chosen.votedByMe = true;
  }
  target.poll.totalVotes = target.poll.options.reduce((a, b) => a + b.votes, 0);

  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    await pool.query("UPDATE digino_messages SET poll=$2 WHERE id=$1", [
      messageId,
      JSON.stringify(target.poll),
    ]);
  }
  return target;
}

export async function editOrDeleteMessage(
  chatId: string,
  messageId: string,
  action: "edit" | "delete" | "pin",
  newText?: string
): Promise<boolean> {
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    if (action === "delete") {
      await pool.query("DELETE FROM digino_messages WHERE id=$1 AND chat_id=$2", [
        messageId,
        chatId,
      ]);
      return true;
    }
    if (action === "edit" && typeof newText === "string") {
      await pool.query(
        "UPDATE digino_messages SET text=$2, edited=TRUE WHERE id=$1 AND chat_id=$3",
        [messageId, newText, chatId]
      );
      return true;
    }
    if (action === "pin") {
      await pool.query("UPDATE digino_messages SET pinned=FALSE WHERE chat_id=$1", [chatId]);
      await pool.query("UPDATE digino_messages SET pinned=TRUE WHERE id=$1", [messageId]);
      await pool.query("UPDATE digino_chats SET pinned_message_id=$2 WHERE id=$1", [
        chatId,
        messageId,
      ]);
      return true;
    }
  }

  const mem = getMemory();
  const list = mem.messages.get(chatId) || [];
  if (action === "delete") {
    mem.messages.set(
      chatId,
      list.filter((m) => m.id !== messageId)
    );
    return true;
  }
  const msg = list.find((m) => m.id === messageId);
  if (!msg) return false;
  if (action === "edit" && typeof newText === "string") {
    msg.text = newText;
    msg.edited = true;
  } else if (action === "pin") {
    list.forEach((m) => (m.pinned = false));
    msg.pinned = true;
    const chat = mem.chats.get(chatId);
    if (chat) chat.pinnedMessageId = messageId;
  }
  return true;
}

export async function listStories(): Promise<DigiStory[]> {
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    const res = await pool.query("SELECT * FROM digino_stories ORDER BY created_at DESC");
    return res.rows.map((r) => ({
      id: r.id,
      authorId: r.author_id,
      authorName: r.author_name,
      authorHandle: r.author_handle,
      authorColor: r.author_color,
      authorInitials: r.author_initials,
      authorPremium: r.author_premium,
      caption: r.caption,
      gradient: r.gradient,
      mediaEmoji: r.media_emoji || "✦",
      imageUrl: r.image_url || undefined,
      views: r.views,
      expiresHours: r.expires_hours,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }
  return getMemory().stories;
}

export async function createStory(
  story: Omit<DigiStory, "id" | "views" | "createdAt">
): Promise<DigiStory> {
  const full: DigiStory = {
    ...story,
    id: `story_${crypto.randomUUID().slice(0, 8)}`,
    views: 1,
    createdAt: new Date().toISOString(),
  };
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    await pool.query(
      `INSERT INTO digino_stories (id, author_id, author_name, author_handle, author_color, author_initials, author_premium, caption, gradient, media_emoji, image_url, views, expires_hours, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        full.id, full.authorId, full.authorName, full.authorHandle, full.authorColor,
        full.authorInitials, full.authorPremium, full.caption, full.gradient,
        full.mediaEmoji || "✦", full.imageUrl || null, full.views, full.expiresHours,
        full.createdAt,
      ]
    );
    return full;
  }
  getMemory().stories.unshift(full);
  return full;
}

export async function listCyDriveNodes(): Promise<CyDriveNode[]> {
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    const res = await pool.query(
      "SELECT id, parent_id, name, is_folder, mime_type, size_bytes, sha256, encrypted, chunks_count, storage_provider, tg_message_id, tg_file_id, created_at FROM digino_cydrive_nodes ORDER BY is_folder DESC, created_at DESC"
    );
    return res.rows.map((r) => ({
      id: r.id,
      parentId: r.parent_id,
      name: r.name,
      isFolder: r.is_folder,
      mimeType: r.mime_type,
      sizeBytes: Number(r.size_bytes),
      sha256: r.sha256,
      encrypted: r.encrypted,
      chunksCount: r.chunks_count,
      storageProvider: r.storage_provider,
      tgMessageId: r.tg_message_id || undefined,
      tgFileId: r.tg_file_id || undefined,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }
  return Array.from(getMemory().cydrive.values())
    .map(({ inlineDataBase64: _strip, ...rest }) => {
      void _strip;
      return rest;
    })
    .sort((a, b) => {
      if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
}

export async function getCyDriveNodeWithData(id: string): Promise<CyDriveNode | null> {
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    const res = await pool.query("SELECT * FROM digino_cydrive_nodes WHERE id=$1 LIMIT 1", [id]);
    const r = res.rows[0];
    if (!r) return null;
    return {
      id: r.id,
      parentId: r.parent_id,
      name: r.name,
      isFolder: r.is_folder,
      mimeType: r.mime_type,
      sizeBytes: Number(r.size_bytes),
      sha256: r.sha256,
      encrypted: r.encrypted,
      chunksCount: r.chunks_count,
      storageProvider: r.storage_provider,
      tgMessageId: r.tg_message_id || undefined,
      tgFileId: r.tg_file_id || undefined,
      inlineDataBase64: r.inline_data_base64 || undefined,
      createdAt: new Date(r.created_at).toISOString(),
    };
  }
  return getMemory().cydrive.get(id) || null;
}

export async function saveCyDriveNode(node: CyDriveNode): Promise<CyDriveNode> {
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    await pool.query(
      `INSERT INTO digino_cydrive_nodes (id, parent_id, name, is_folder, mime_type, size_bytes, sha256, encrypted, chunks_count, storage_provider, tg_message_id, tg_file_id, inline_data_base64, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        node.id, node.parentId, node.name, node.isFolder, node.mimeType,
        node.sizeBytes, node.sha256, node.encrypted, node.chunksCount,
        node.storageProvider, node.tgMessageId || null, node.tgFileId || null,
        node.inlineDataBase64 || null, node.createdAt,
      ]
    );
    return node;
  }
  getMemory().cydrive.set(node.id, node);
  return node;
}

export async function deleteCyDriveNode(id: string): Promise<boolean> {
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    await pool.query("DELETE FROM digino_cydrive_nodes WHERE id=$1 OR parent_id=$1", [id]);
    return true;
  }
  const mem = getMemory();
  mem.cydrive.delete(id);
  for (const [key, val] of mem.cydrive.entries()) {
    if (val.parentId === id) mem.cydrive.delete(key);
  }
  return true;
}

export async function listStarTransactions(userId: string): Promise<StarTransaction[]> {
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    const res = await pool.query(
      "SELECT * FROM digino_star_transactions WHERE user_id=$1 ORDER BY created_at DESC LIMIT 30",
      [userId]
    );
    if (res.rows.length > 0) {
      return res.rows.map((r) => ({
        id: r.id,
        title: r.title,
        amount: r.amount,
        kind: r.kind,
        createdAt: new Date(r.created_at).toISOString(),
      }));
    }
  }
  return getMemory().transactions;
}

export async function recordStarTransaction(
  userId: string,
  tx: Omit<StarTransaction, "id" | "createdAt">
): Promise<{ user: DigiUser; transaction: StarTransaction }> {
  const user = await getActiveUser(userId);
  const newBalance = Math.max(0, user.starsBalance + tx.amount);
  const updated = await updateUserProfile(user.id, { starsBalance: newBalance });
  const fullTx: StarTransaction = {
    ...tx,
    id: `tx_${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  };

  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    await pool.query(
      "INSERT INTO digino_star_transactions (id, user_id, title, amount, kind, created_at) VALUES ($1,$2,$3,$4,$5,$6)",
      [fullTx.id, user.id, fullTx.title, fullTx.amount, fullTx.kind, fullTx.createdAt]
    );
  } else {
    getMemory().transactions.unshift(fullTx);
  }
  return { user: updated, transaction: fullTx };
}

export async function boostChat(chatId: string): Promise<DigiChat | null> {
  const pool = getPool();
  if (pool && (await ensurePgTables(pool))) {
    const res = await pool.query(
      `UPDATE digino_chats
       SET boost_progress = CASE WHEN boost_progress + 20 >= 100 THEN (boost_progress + 20) - 100 ELSE boost_progress + 20 END,
           boost_level = CASE WHEN boost_progress + 20 >= 100 THEN boost_level + 1 ELSE boost_level END
       WHERE id=$1 RETURNING *`,
      [chatId]
    );
    if (!res.rows[0]) return null;
    const chats = await listChats();
    return chats.find((c) => c.id === chatId) || null;
  }

  const chat = getMemory().chats.get(chatId);
  if (!chat) return null;
  const next = (chat.boostProgress || 0) + 20;
  if (next >= 100) {
    chat.boostLevel = (chat.boostLevel || 0) + 1;
    chat.boostProgress = next - 100;
  } else {
    chat.boostProgress = next;
  }
  return chat;
}

export async function getServerDiagnostics(): Promise<ServerDiagnostics> {
  const pool = getPool();
  const dbReady = pool ? await ensurePgTables(pool) : false;
  const nodes = await listCyDriveNodes();
  const files = nodes.filter((n) => !n.isFolder);
  const totalBytes = files.reduce((a, b) => a + b.sizeBytes, 0);

  let totalUsers = getMemory().users.size;
  let totalMessages = 0;
  for (const arr of getMemory().messages.values()) totalMessages += arr.length;

  if (pool && dbReady) {
    const u = await pool.query("SELECT COUNT(*)::int AS c FROM digino_users");
    const m = await pool.query("SELECT COUNT(*)::int AS c FROM digino_messages");
    totalUsers = u.rows[0]?.c || 1;
    totalMessages = m.rows[0]?.c || 0;
  }

  return {
    databaseMode: dbReady ? "postgresql" : "instant-demo",
    databaseConnected: dbReady,
    cydriveMode: isCyDriveTelegramConfigured() ? "telegram-mtproto-bridge" : "hybrid-vault",
    cydriveConfigured: isCyDriveTelegramConfigured(),
    mtprotoHost: process.env.NEXT_PUBLIC_MTPROTO_HOST || "mtproto.digino.app",
    mtprotoPort: Number(process.env.NEXT_PUBLIC_MTPROTO_PORT || 443),
    customDomain: process.env.NEXT_PUBLIC_CUSTOM_DOMAIN || "digino.app",
    totalUsers,
    totalMessages,
    totalCyDriveFiles: files.length,
    totalCyDriveBytes: totalBytes,
    appVersion: "Digino 1.0 Obsidian",
  };
}
