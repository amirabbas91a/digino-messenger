# Digino Self-Hosted Server

## ۱. اجرای کامل سرور روی VPS (وب/PWA + PostgreSQL + Redis + CyDrive)
کافی است دقیقاً همین یک دستور را روی سرور لینوکسی که Docker دارد اجرا کنید:

```bash
git clone https://github.com/amirabbas91a/digino-messenger && cd digino-messenger/digino-server && ./scripts/generate-keys.sh && docker compose up -d
```

پس از اتمام بیلد (حدود ۱ تا ۲ دقیقه):
- پیام‌رسان واقعی **Digino** روی پورت `3000` (`http://YOUR_SERVER_IP:3000`) بالا می‌آید.
- دیتابیس **PostgreSQL 16** به‌صورت خودکار با جداول کامل ساخته و متصل می‌شود.
- ثبت‌نام کاربران **بدون نیاز به کد تایید پیامکی یا ایمیل** بلافاصله کار می‌کند.

### اختیاری: اتصال فضای ابری نامحدود CyDrive (تلگرام)
فایل `.env` داخل `digino-server/` را باز کنید و `CYDRIVE_BOT_TOKEN` و `CYDRIVE_STORAGE_CHAT_ID` را پر کنید، سپس اجرا کنید:
```bash
docker compose up -d
```

### اختیاری: اجرای سرور MTProto بومی برای Android / macOS / Windows (Unigram)
برای اتصال سورس‌های ریبرندشده‌ی بومی به سرور شخصی خودتان (نیازمند سرور با حداقل ۴ گیگابایت رم):
```bash
chmod +x scripts/setup-teamgram.sh
./scripts/setup-teamgram.sh
```
*(در Teamgram نیازی به پنل پیامک نیست و کد ورود پیش‌فرض بدون SMS برابر `12345` است.)*
