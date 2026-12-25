# PhoneBook

سامانه داخلی مدیریت مشتریان، پرونده‌ها، خدمات، تماس تلفنی و پیامک. فرانت‌اند با React و TypeScript ساخته شده و بک‌اند Laravel API را روی همان دامنه یا سرور جدا ارائه می‌دهد.

این مخزن نسخه فعلی پروژه `phone-book` است و شامل پنل کاربری، API، اتصال Asterisk و ارسال پیامک از طریق سامانه 1b1 می‌شود.

## امکانات

- ورود، خروج، پروفایل و تغییر رمز عبور با Laravel Sanctum
- داشبورد آماری و گزارش تماس‌های امروز، دیروز و هفته
- ثبت، جستجو، ویرایش و حذف مشتری
- پرونده مشتری با امکان ثبت نهایی
- فهرست خدمات و ثبت درخواست خدمت
- مدیریت پرسنل
- گزارش درخواست خدمات امروز، هفته و ماه
- تماس ورودی و خروجی از طریق Asterisk AMI
- نمایش نام تماس‌گیرنده و جستجوی مشتری با شماره
- ارسال پیامک تکی و گروهی، تنظیمات پیامک و گزارش ارسال
- تعریف کاربران و سطح دسترسی منوها
- رابط فارسی و راست‌به‌چپ با تاریخ جلالی

## پشته فناوری

| بخش | فناوری |
| --- | --- |
| فرانت‌اند | React 19، TypeScript، Vite، Tailwind CSS 4، React Router |
| بک‌اند | PHP 8.3+، Laravel 13، Sanctum |
| پایگاه داده | MySQL |
| تلفن | Asterisk AMI روی پورت 5038 |
| پیامک | API سامانه 1b1 |

## ساختار مخزن

```text
phone-book/
  src/                  فرانت‌اند React
  public/               فایل‌های عمومی فرانت
  backend/              API لاراول
    app/                کنترلرها، مدل‌ها، سرویس‌ها و فرمان‌ها
    database/           migration و seeder
    routes/api.php      مسیرهای API
    tests/              تست‌های بک‌اند
  docs/ASTERISK.md      راهنمای اتصال VoIP
  .env.example          نمونه تنظیمات فرانت
  backend/.env.example  نمونه تنظیمات بک‌اند
```

## پیش‌نیازها

- Node.js 20 یا جدیدتر
- PHP 8.3 یا جدیدتر
- Composer
- MySQL
- برای تماس تلفنی: سرور Asterisk با AMI فعال
- برای پیامک: حساب و کلید API سامانه 1b1

## راه‌اندازی محلی

### 1. بک‌اند

```bash
cd backend
copy .env.example .env
composer install
php artisan key:generate
```

در فایل `backend/.env` این موارد را تنظیم کنید:

- اتصال دیتابیس (`DB_*`)
- آدرس فرانت و دامنه Sanctum
- در صورت نیاز، مشخصات Asterisk و پیامک

سپس دیتابیس را بسازید:

```bash
php artisan migrate --seed
php artisan serve
```

API به‌صورت پیش‌فرض روی `http://127.0.0.1:8000` بالا می‌آید.

کاربر اولیه بعد از seed:

- نام کاربری: `admin`
- رمز عبور: `admin`

بعد از اولین ورود، رمز را عوض کنید.

### 2. فرانت‌اند

در ریشه پروژه:

```bash
copy .env.example .env
npm install
npm run dev
```

مقدار `VITE_API_BASE_URL` باید به API اشاره کند، مثلاً:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

فرانت معمولاً روی `http://localhost:5173` اجرا می‌شود.

## ساخت نسخه Production

فرانت:

```bash
npm run build
```

خروجی در پوشه `dist/` ساخته می‌شود.

بک‌اند:

```bash
cd backend
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan config:cache
php artisan route:cache
```

فرانت ساخته‌شده را می‌توان با وب‌سرور کنار API سرو کرد. در این حالت `VITE_API_BASE_URL` باید روی مسیر `/api` همان دامنه تنظیم شود.

## متغیرهای مهم محیطی

### فرانت

| متغیر | کاربرد |
| --- | --- |
| `VITE_API_BASE_URL` | آدرس پایه API، شامل `/api` |

### بک‌اند

| متغیر | کاربرد |
| --- | --- |
| `APP_URL` | آدرس عمومی بک‌اند |
| `FRONTEND_URL` | آدرس فرانت |
| `SANCTUM_STATEFUL_DOMAINS` | دامنه‌های مجاز نشست |
| `DB_*` | اتصال MySQL |
| `ASTERISK_HOST` | IP سرور Asterisk |
| `ASTERISK_AMI_PORT` | پورت AMI، معمولاً 5038 |
| `ASTERISK_AMI_USERNAME` | کاربر AMI |
| `ASTERISK_AMI_SECRET` | رمز AMI |
| `ASTERISK_OUTBOUND_MODE` | `ami` یا `http` |
| `SMS_API_BASE_URL` | آدرس API پیامک |
| `SMS_API_TOKEN` | توکن پیامک در صورت استفاده |
| `SMS_SOURCE_ADDRESS` | شماره فرستنده |

مقادیر واقعی را فقط در فایل `.env` بگذارید. فایل‌های `.env` نباید وارد مخزن شوند.

## فرمان‌های مفید بک‌اند

```bash
php artisan voip:listen
php artisan voip:caller-name 09120000000
php artisan sms:repair-errors
php artisan test
```

- `voip:listen` رویدادهای تماس ورودی Asterisk را به‌صورت دائم می‌خواند.
- `voip:caller-name` نام ذخیره‌شده تماس‌گیرنده را برای یکپارچه‌سازی داخلی برمی‌گرداند.
- `sms:repair-errors` کدهای خطای قدیمی 1b1 را که به‌اشتباه موفق ثبت شده‌اند پیدا می‌کند. برای اعمال تغییر از `--apply` استفاده کنید.

جزئیات AMI در `docs/ASTERISK.md` آمده است.

## مسیرهای اصلی پنل

| مسیر | صفحه |
| --- | --- |
| `/auth/login` | ورود |
| `/` | داشبورد |
| `/calls/today` | تماس‌های امروز |
| `/contacts` | مشتریان |
| `/cases` | پرونده‌ها |
| `/services` | خدمات |
| `/personnel` | پرسنل |
| `/service-requests/today` | درخواست خدمات امروز |
| `/settings` | تنظیمات پیامک |
| `/sms/logs` | گزارش پیامک |
| `/settings/users` | کاربران و دسترسی‌ها |
| `/profile` | پروفایل |

دسترسی منوها از روی permission کاربر کنترل می‌شود. کاربر `Super Admin` به همه بخش‌ها دسترسی دارد.

## API

همه مسیرهای محافظت‌شده به هدر زیر نیاز دارند:

```http
Authorization: Bearer <token>
Accept: application/json
```

نمونه‌ها:

| Method | Path | توضیح |
| --- | --- | --- |
| POST | `/api/auth/login` | ورود و دریافت توکن |
| GET | `/api/auth/profile` | پروفایل کاربر جاری |
| GET | `/api/dashboard/stats` | آمار داشبورد |
| GET | `/api/customers` | فهرست مشتریان |
| GET | `/api/cases` | فهرست پرونده‌ها |
| GET | `/api/services` | فهرست خدمات |
| GET | `/api/personnel` | فهرست پرسنل |
| GET | `/api/voip/incoming` | تماس ورودی جاری |
| POST | `/api/voip/call` | برقراری تماس خروجی |
| POST | `/api/sms/send` | ارسال پیامک |

مسیرهای کامل در `backend/routes/api.php` تعریف شده‌اند.

## تست

```bash
cd backend
php artisan test
```

برای فرانت:

```bash
npm run lint
npm run build
```

## امنیت

- فایل‌های `.env`، `api.key` و خروجی‌های محلی را commit نکنید.
- رمز AMI، توکن پیامک و رمز دیتابیس را فقط روی سرور نگه دارید.
- پورت AMI را فقط برای IP سرور اپلیکیشن باز کنید.
- حساب `admin` را بعد از نصب تغییر دهید.
- در محیط واقعی `APP_DEBUG=false` باشد.
