# Digino Messenger — پیام‌رسان اختصاصی دیجی‌نو

پیام‌رسان چندکاربره واقعی و اختصاصی **Digino** در تم **Obsidian Black + Electric Violet-Blue** با دیتابیس **PostgreSQL**، ثبت‌نام فوری **بدون کد تایید**، موتور ذخیره‌سازی رمزنگاری‌شده **CyDrive (`AES-256-GCM`)** و کلاینت‌های بومی ریبرندشده‌ی **Android**، **macOS** و **Windows (Unigram)**.

## امکانات واقعی نسخه تولید
- **ثبت‌نام و ورود فوری بدون کد تایید پیامکی یا ایمیل** (نام نمایشی + `@username` + رمز عبور با هش `scrypt` و سشن امن `HMAC-SHA256`).
- **گفتگوی زنده چندکاربره**: جستجوی واقعی کاربران با `@username`، چت خصوصی، گفتگوی محرمانه E2EE، ساخت گروه و کانال عمومی/خصوصی، افزودن عضو، نمایش وضعیت آنلاین و «در حال نوشتن...»، پاسخ، ویرایش، حذف، سنجاق، واکنش و نظرسنجی.
- **ضبط صوت واقعی با میکروفن (`MediaRecorder`)** و ارسال تصویر/فایل با رمزنگاری **AES-256-GCM** از طریق موتور **CyDrive**.
- **Digi Premium**: حالت روح واقعی (`Ghost Mode` — بدون ارسال تیک خوانده‌شدن و وضعیت تایپ)، نشان پروفایل، آیکون‌های اختصاصی ساخته‌شده با Nano Banana و ۴ تم رنگی.

## راه‌اندازی یک‌خطی روی سرور شخصی (VPS)
```bash
git clone https://github.com/amirabbas91a/digino-messenger && cd digino-messenger/digino-server && ./scripts/generate-keys.sh && docker compose up -d
```
پس از اتمام بیلد، پیام‌رسان به‌همراه PostgreSQL 16 و Redis 7 روی پورت `3000` آماده است.

برای راه‌اندازی اختیاری سرور بومی MTProto (Teamgram) مخصوص کلاینت‌های Android / macOS / Windows روی VPS با رم ۴ گیگابایت به بالا:
```bash
./scripts/setup-teamgram.sh
```

## ریپازیتوری‌های کلاینت بومی
- Android: https://github.com/amirabbas91a/digino-android
- macOS: https://github.com/amirabbas91a/digino-macos
- Windows (Unigram): https://github.com/amirabbas91a/digino-windows
