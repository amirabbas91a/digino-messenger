# Digino Self-Hosted Server Kit (MTProto + PostgreSQL + CyDrive)

این پکیج به شما اجازه می‌دهد **سرور اختصاصی پیام‌رسان Digino** را روی سرور شخصی (VPS) خودتان اجرا کنید تا کلاینت‌های بومی ریبرندشده‌ی **Digino Android**، **Digino macOS** و **Digino Windows (Unigram)** و همچنین نسخه وب روی **Vercel** همگی به سرور خودتان متصل شوند.

## ۱. ساخت کلید اختصاصی RSA سرور
```bash
chmod +x scripts/generate-keys.sh
./scripts/generate-keys.sh
```

## ۲. اجرای سرور با یک دستور
```bash
export DIGINO_MTPROTO_HOST="YOUR_SERVER_IP_OR_DOMAIN"
export DIGINO_DB_PASSWORD="STRONG_PASSWORD"
export CYDRIVE_BOT_TOKEN="YOUR_BOT_TOKEN"
export CYDRIVE_STORAGE_CHAT_ID="-100xxxxxxxxxx"
docker compose up -d
```

## ۳. اتصال کلاینت‌های بومی به سرور شما
در هر سه ریپازیتوری (`digino-android`، `digino-macos`، `digino-windows`) فایل `digino-server.config.json` و اسکریپت `scripts/apply-digino-server.py` قرار دارد. کافیست IP/دامنه سرور و کلید عمومی ساخته‌شده در مرحله ۱ را داخل `digino-server.config.json` قرار دهید تا بیلد GitHub Actions مستقیماً به سرور خودتان وصل شود.

## ۴. اتصال Vercel به دیتابیس PostgreSQL و CyDrive
در تنظیمات Environment Variables پروژه Vercel متغیرهای زیر را ست کنید:
- `DATABASE_URL`: آدرس PostgreSQL (نئون، سوپابیس یا همین سرور VPS)
- `CYDRIVE_BOT_TOKEN`: توکن ربات تلگرام برای فضای ابری نامحدود
- `CYDRIVE_STORAGE_CHAT_ID`: آیدی عددی کانال خصوصی ذخیره‌سازی
- `NEXT_PUBLIC_MTPROTO_HOST`: دامنه یا IP سرور MTProto خودتان
