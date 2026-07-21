# راهنمای اتصال Asterisk به PhoneBook

این سند برای راه‌اندازی Production روی سرور اپلیکیشن `192.168.140.11` و سرور VoIP نوشته شده است.

## معماری

- Frontend و Backend روی `http://192.168.140.11`
- API از مسیر `/api`
- تماس ورودی و خروجی از طریق **AMI** (پورت `5038`)
- حالت پیش‌فرض خروجی: `ASTERISK_OUTBOUND_MODE=ami`
- در صورت نیاز به اسکریپت قدیمی، می‌توانید `ASTERISK_OUTBOUND_MODE=http` و `ASTERISK_CALL_URL` را تنظیم کنید

## متغیرهای `.env` بک‌اند

```env
ASTERISK_HOST=IP_سرور_VoIP
ASTERISK_AMI_PORT=5038
ASTERISK_AMI_USERNAME=mb
ASTERISK_AMI_SECRET=SECRET
ASTERISK_INCOMING_EXTENSION=300
ASTERISK_INCOMING_CHANNEL_PREFIX=SIP/gs2
ASTERISK_OUTBOUND_MODE=ami
ASTERISK_CONTEXT=from-internal
ASTERISK_CHANNEL_TEMPLATE=Local/{ext}@from-internal
ASTERISK_ORIGINATE_TIMEOUT=30
ASTERISK_CALL_URL=
ASTERISK_VERIFY_TLS=false
ASTERISK_TIMEOUT=4
```

پس از تغییر:

```bash
cd /var/www/phone-book/backend
php artisan config:clear
php artisan config:cache
```

## تنظیم `manager.conf` روی Asterisk

نمونه کاربر AMI:

```ini
[general]
enabled = yes
port = 5038
bindaddr = 0.0.0.0

[mb]
secret = SECRET
deny = 0.0.0.0/0.0.0.0
permit = 192.168.140.11/255.255.255.255
read = system,call,log,verbose,command,agent,user,config,dtmf,reporting,cdr,dialplan
write = system,call,agent,user,config,command,reporting,originate
```

سپس:

```bash
asterisk -rx "manager reload"
asterisk -rx "manager show users"
```

## فایروال

از سرور PhoneBook:

```bash
nc -vz ASTERISK_HOST 5038
```

اگر اتصال برقرار نشد، روی VoIP پورت `5038/tcp` را فقط برای `192.168.140.11` باز کنید.

## APIهای VoIP (نیاز به توکن Sanctum)

| Method | Path | توضیح |
|--------|------|--------|
| GET | `/api/voip/incoming` | polling تماس ورودی + lookup مشتری |
| GET | `/api/voip/lookup?number=` | جستجوی مشتری با شماره |
| POST | `/api/voip/call` | Originate خروجی `{ "to": "...", "from": "300" }` |

## رفتار فرانت

- `CallProvider` در لایه‌ی داشبورد، هر ۲.۵ ثانیه تماس ورودی را بررسی می‌کند
- اگر مشتری پیدا نشود، Popup امکان ثبت نام و نام خانوادگی دارد
- keypad داشبورد و دکمه تماس لیست مشتریان، Popup تماس خروجی با ورود داخلی را باز می‌کنند

## تست سریع

```bash
# سلامت اپ
curl -s http://192.168.140.11/up

# AMI
nc -vz ASTERISK_HOST 5038

# تست‌های بک‌اند
cd /var/www/phone-book/backend
php artisan test --filter=Voip
php artisan test --filter=AsteriskService
```

## نکات

- `APP_URL` باید `http://192.168.140.11` باشد؛ این آدرس سایت است نه لزوماً AMI
- `ASTERISK_HOST` باید IP واقعی سرور Asterisk باشد (ممکن است جدا از سرور وب باشد)
- اگر کانال‌ها `PJSIP` هستند، `ASTERISK_CHANNEL_TEMPLATE` را به `PJSIP/{ext}` تغییر دهید
