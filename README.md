# Digino Messenger — پیام‌رسان اختصاصی دیجی‌نو

اکوسیستم کامل پیام‌رسان لوکس **Digino** در پالت **Obsidian Black + Electric Violet-Blue** با پک ۱۰ لوگوی اختصاصی ساخته‌شده با **Nano Banana**:

## اجزای اکوسیستم Digino
1. **Digino Web / PWA (`digino-messenger`)** — اپلیکیشن فول‌استک Next.js 15 قابل دیپلوی مستقیم روی **Vercel** با دامنه اختصاصی، دیتابیس **PostgreSQL** و موتور ذخیره‌سازی نامحدود رمزنگاری‌شده **CyDrive (`AES-256-GCM`)**.
2. **Digino Self-Hosted Server Kit (`digino-server/`)** — پکیج آماده Docker Compose شامل سرور MTProto متن‌باز **Teamgram**، دیتابیس PostgreSQL، Redis و هسته پایتون **CyDrive** برای راه‌اندازی سرور اختصاصی شما.
3. **Digino Android (`digino-android`)** — کلون و ریبرند سورس رسمی `Telegram-Android` با پچ سرور اختصاصی در `ConnectionsManager.cpp`، تم `digino_obsidian.attheme`، آیکون‌های Nano Banana و بیلد GitHub Actions.
4. **Digino macOS (`digino-macos`)** — کلون و ریبرند سورس رسمی `telegram-macos` (Swift) با تم `nightAccentPalette` ابسیدین بنفش‌آبی، رشته‌های UTF-16 ریبرندشده، آیکون‌های Nano Banana و تنظیم سرور اختصاصی.
5. **Digino Windows (`digino-windows`)** — کلون و ریبرند سورس رسمی `Unigram` با مانیفست و ۲۸ زبان ریبرندشده (از جمله فارسی)، ۷۰ لوگوی جایگزین‌شده، تم `DiginoObsidian.unigram-theme` و تنظیم سرور اختصاصی.

## امکانات اختصاصی با برند Digi
- **Digi Premium**: حالت روح (Ghost Mode)، تبدیل صوت به متن، ترجمه هوشمند، آیکون‌های اختصاصی Nano Banana، استوری ۴۸ ساعته، آپلود ۴GB+ با CyDrive.
- **Digi Stars & Digi Gifts**: کیف‌پول ستاره، هدایای کلکسیونی کریستالی، واکنش‌های ستاره‌ای.
- **Digi Cloud (CyDrive)**: فایل‌سیستم درختی، هش SHA-256، رمزنگاری Zero-Knowledge AES-256-GCM و پل ذخیره‌سازی نامحدود روی کانال خصوصی تلگرام.
- **Digi Stories، Digi Secret (E2EE)، Digi Channels & Digi Boost، Digi Calls، Digi Bots**.

## متغیرهای محیطی در Vercel
```env
DATABASE_URL=postgres://...
DIGINO_SESSION_SECRET=random-secret-key
CYDRIVE_BOT_TOKEN=123456:ABC...
CYDRIVE_STORAGE_CHAT_ID=-100...
NEXT_PUBLIC_MTPROTO_HOST=mtproto.digino.app
NEXT_PUBLIC_MTPROTO_PORT=443
```
