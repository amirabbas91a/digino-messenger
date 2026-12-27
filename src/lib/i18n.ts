import type { DigiFolder, Lang } from "./types";

export const DIGI_FOLDERS: DigiFolder[] = [
  { id: "all", nameFa: "همه", nameEn: "All", icon: "all" },
  { id: "dm", nameFa: "شخصی", nameEn: "Direct", icon: "dm" },
  { id: "group", nameFa: "گروه‌ها", nameEn: "Groups", icon: "group" },
  { id: "channel", nameFa: "کانال‌ها", nameEn: "Channels", icon: "channel" },
  { id: "secret", nameFa: "محرمانه", nameEn: "Secret", icon: "secret" },
];

export const DIGI_PREMIUM_EMOJIS = ["✦", "⚡", "💎", "🛡", "👑", "🌌"];

export const STRINGS: Record<Lang, Record<string, string>> = {
  fa: {
    searchPlaceholder: "جستجو یا یافتن @کاربر...",
    myStory: "استوری من",
    composerPlaceholder: "پیام بنویسید...",
    send: "ارسال",
    pinnedMessage: "پیام سنجاق‌شده",
    online: "آنلاین",
    offline: "آخرین بازدید اخیراً",
    typing: "در حال نوشتن...",
    members: "عضو",
    channel: "کانال",
    secretChat: "گفتگوی محرمانه E2EE",
    savedCloud: "فضای شخصی پیام‌ها و فایل‌های ابری",
    digiCloud: "CyDrive",
    digiPremium: "پریمیوم",
    digiApps: "اپ و سرور",
    settings: "تنظیمات",
    newChat: "گفتگو / عضو جدید",
    spoiler: "اسپویلر",
    silent: "ارسال بی‌صدا",
    edited: "ویرایش‌شده",
  },
  en: {
    searchPlaceholder: "Search or find @user...",
    myStory: "My Story",
    composerPlaceholder: "Write a message...",
    send: "Send",
    pinnedMessage: "Pinned Message",
    online: "online",
    offline: "last seen recently",
    typing: "typing...",
    members: "members",
    channel: "Channel",
    secretChat: "Secret Chat E2EE",
    savedCloud: "Your personal cloud messages & files",
    digiCloud: "CyDrive",
    digiPremium: "Premium",
    digiApps: "Apps & Server",
    settings: "Settings",
    newChat: "New Chat",
    spoiler: "Spoiler",
    silent: "Silent",
    edited: "edited",
  },
};
