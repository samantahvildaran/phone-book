# PhoneBook

PhoneBook is a customer, case, service, call, and SMS management system. The frontend is built with React and TypeScript, and the backend is a Laravel API.

This repository contains the current `phone-book` project: the operator panel, API, Asterisk integration, and SMS delivery through the 1b1 service.

## Features

- Sign in, sign out, profile, and password change with Laravel Sanctum
- Dashboard statistics and call reports for today, yesterday, and this week
- Create, search, edit, and delete customers
- Customer cases with a finalization step
- Service catalog and service requests
- Personnel management
- Service-request reports for today, this week, and this month
- Incoming and outgoing calls through Asterisk AMI
- Caller-name lookup by phone number
- Single and bulk SMS, SMS settings, and delivery logs
- User and menu-permission management
- Persian, right-to-left interface with Jalali dates

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router |
| Backend | PHP 8.3+, Laravel 13, Sanctum |
| Database | MySQL |
| Telephony | Asterisk AMI on port 5038 |
| SMS | 1b1 API |

## Repository layout

```text
phone-book/
  src/                  React frontend
  public/               Public frontend assets
  backend/              Laravel API
    app/                Controllers, models, services, and commands
    database/           Migrations and seeders
    routes/api.php      API routes
    tests/              Backend tests
  docs/ASTERISK.md      VoIP setup notes
  .env.example          Frontend environment sample
  backend/.env.example  Backend environment sample
```

## Requirements

- Node.js 20 or newer
- PHP 8.3 or newer
- Composer
- MySQL
- An Asterisk server with AMI enabled, if telephony is required
- A 1b1 account and API credentials, if SMS is required

## Local setup

### 1. Backend

```bash
cd backend
cp .env.example .env
composer install
php artisan key:generate
```

On Windows, use `copy` instead of `cp`.

Set these values in `backend/.env`:

- Database connection (`DB_*`)
- Frontend URL and Sanctum domain
- Asterisk and SMS settings, if needed

Then create the database:

```bash
php artisan migrate --seed
php artisan serve
```

The API starts at `http://127.0.0.1:8000` by default.

The seeded administrator account is:

- Username: `admin`
- Password: `admin`

Change this password after the first sign-in.

### 2. Frontend

From the repository root:

```bash
cp .env.example .env
npm install
npm run dev
```

`VITE_API_BASE_URL` must point to the API, for example:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

The frontend usually runs at `http://localhost:5173`.

## Production build

Frontend:

```bash
npm run build
```

The build output is written to `dist/`.

Backend:

```bash
cd backend
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan config:cache
php artisan route:cache
```

The built frontend can be served next to the API. In that case, set `VITE_API_BASE_URL` to `/api` on the same domain.

## Environment variables

### Frontend

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | API base URL, including `/api` |

### Backend

| Variable | Purpose |
| --- | --- |
| `APP_URL` | Public backend URL |
| `FRONTEND_URL` | Frontend URL |
| `SANCTUM_STATEFUL_DOMAINS` | Allowed session domains |
| `DB_*` | MySQL connection |
| `ASTERISK_HOST` | Asterisk server IP |
| `ASTERISK_AMI_PORT` | AMI port, usually 5038 |
| `ASTERISK_AMI_USERNAME` | AMI username |
| `ASTERISK_AMI_SECRET` | AMI secret |
| `ASTERISK_OUTBOUND_MODE` | `ami` or `http` |
| `SMS_API_BASE_URL` | SMS API URL |
| `SMS_API_TOKEN` | SMS token, if used |
| `SMS_SOURCE_ADDRESS` | Sender number |

Keep real values only in `.env`. Do not commit `.env` files.

## Useful backend commands

```bash
php artisan voip:listen
php artisan voip:caller-name 09120000000
php artisan sms:repair-errors
php artisan test
```

- `voip:listen` keeps reading incoming Asterisk call events.
- `voip:caller-name` returns the stored caller name for a local PBX integration.
- `sms:repair-errors` finds old 1b1 error codes that were stored as successful IDs. Use `--apply` to persist the correction.

AMI details are in `docs/ASTERISK.md`.

## Main panel routes

| Route | Page |
| --- | --- |
| `/auth/login` | Sign in |
| `/` | Dashboard |
| `/calls/today` | Today's calls |
| `/contacts` | Customers |
| `/cases` | Cases |
| `/services` | Services |
| `/personnel` | Personnel |
| `/service-requests/today` | Today's service requests |
| `/settings` | SMS settings |
| `/sms/logs` | SMS logs |
| `/settings/users` | Users and permissions |
| `/profile` | Profile |

Menu access is controlled by the user's permissions. A `Super Admin` can access every section.

## API

Protected routes require:

```http
Authorization: Bearer <token>
Accept: application/json
```

Examples:

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/auth/login` | Sign in and receive a token |
| GET | `/api/auth/profile` | Current user profile |
| GET | `/api/dashboard/stats` | Dashboard statistics |
| GET | `/api/customers` | Customer list |
| GET | `/api/cases` | Case list |
| GET | `/api/services` | Service list |
| GET | `/api/personnel` | Personnel list |
| GET | `/api/voip/incoming` | Current incoming call |
| POST | `/api/voip/call` | Place an outgoing call |
| POST | `/api/sms/send` | Send an SMS |

The full route list is in `backend/routes/api.php`.

## Tests

```bash
cd backend
php artisan test
```

Frontend:

```bash
npm run lint
npm run build
```

## Security

- Do not commit `.env`, `api.key`, or local output files.
- Keep the AMI secret, SMS token, and database password on the server only.
- Open the AMI port only to the application server IP.
- Change the `admin` account after installation.
- Set `APP_DEBUG=false` in production.
