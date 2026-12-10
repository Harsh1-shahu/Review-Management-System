# Review & QR – React frontend

Mobile-app-style React frontend for the existing Review Management & QR backend.
Phone-first (360–430px), centred phone-width frame on desktop, bottom tab bars, viewport-fit
screens with internal scrolling only.

## Run

```bash
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm run dev               # http://localhost:5173
```

Backend (unchanged): `npm run seed:admin` then `npm run dev`. Default admin: `admin@reviewsystem.com` / `Admin@123` (from backend `.env`).

**Important – backend `.env`:** `CLIENT_URL` is used for CORS *and* to build every QR link
(`CLIENT_URL/review/:token`). To test from a phone or print real QR codes, set it to the address the
phone can reach (e.g. `http://192.168.1.20:5173` or your production domain) and restart the backend.
Clipboard auto-copy works best on HTTPS (a fallback exists for plain HTTP).

## Routes

| Area | Routes |
|---|---|
| Public | `/` · `/review/:qrToken` (customer flow) |
| Admin | `/admin/login` · `/admin` · `/admin/companies` · `/admin/companies/new` · `/admin/companies/:id` · `/admin/companies/:id/edit` · `/admin/profile` |
| Company | `/company/login` · `/company/change-password` · `/company` · `/company/employees` (+ `new`, `:id`, `:id/edit`, `:id/qr`) · `/company/suggestions` · `/company/reviews` · `/company/analytics` · `/company/profile` |
| Employee | `/employee/login` · `/employee/change-password` · `/employee` · `/employee/qr` · `/employee/activity` · `/employee/profile` |

## Structure

```
src/
  api/          axios.js (instance + interceptors) · authApi · adminApi · companyApi · employeeApi
                reviewApi · suggestionApi · publicApi
  context/      AuthContext (3 separate sessions) · ToastContext
  hooks/        useFetch · usePaged
  components/   UI kit (ui.jsx), AppShell, BottomNav, BottomSheet, ConfirmSheet, CredentialsSheet,
                QrPanel, PasswordForm, LoginPage, ProtectedRoute …
  pages/        admin/ company/ employee/ customer/ shared/
  styles/       index.css (design tokens + all styles)
```

## Auth

* Admin, company and employee sessions are stored under separate keys (`rm.session.<role>`), so they never mix.
* The Axios request interceptor picks the token by URL prefix (`/admin`, `/company`, `/employee`); `/public/*` never gets a token.
* A `401` with a "not authorized / invalid / expired token" message clears only that role's session and sends the user to that role's login.
  (A wrong *current password* also returns 401 from the backend; it is correctly treated as a form error.)
* `mustChangePassword` (company and employee) forces `/…/change-password` before anything else.

## Notes on the existing backend (not modified)

1. **`GET /company/dashboard` returns hard-coded zeros** for `stats`. The dashboard therefore
   assembles real numbers from `/company/employees` (counts, scans) and `/company/reviews/stats`
   (reviews, average, distribution). If you later implement the stats server-side, only
   `getDashboardData()` in `src/api/companyApi.js` needs to change.
2. The README's single `POST /public/review/:qrCode` no longer exists. The code implements a session flow, which the
   customer page follows: scan → session → rating → suggestion → copied → google-redirect → complete.
3. Reviews store the chosen suggestion text, not customer-edited text, so the customer page does not offer editing.
4. Company `PUT /company/profile` accepts only name, phone, address, Google URL and logo URL; owner
   details are admin-editable only. Logos are URLs (there is no upload endpoint).
5. Loading the review page counts a scan on the backend, and the session is only created on the first star tap.

## Top bar, notifications, AI reviews (frontend additions)

* **Top bar** (`components/TopBar.jsx`) appears on every tab screen for admin / company / employee.
  Company + employee show the company logo and name; master admin shows the platform. The profile
  sheet shows role and QR engine version (`v1.0.0`, constant in `TopBar.jsx`).
* **Bell** (`hooks/useNotifications.js`) has no dedicated backend endpoint, so it is built from existing
  ones: company → `GET /company/reviews`, employee → `GET /employee/activity`. Admin shows an empty state.
  "Unread" is tracked per role in localStorage.
* **Review page**: the textarea is the single source of truth. Suggestions (manual or AI) only write into it.
  Only manual suggestions are reported to `POST …/suggestion`; the backend still stores the *original*
  suggestion text, not the customer's edited text.
* **AI reviews** need `POST /public/review/session/:sessionToken/ai-suggestions` with body `{ "rating": 1-5 }`,
  returning `{ success, data: { suggestions: [{ text }] } }` (3–5 items). Call Groq from the server only.
* **Logo upload** needs `POST /admin/companies/logo-upload` (multipart field `logo`, returns `{ data: { url } }`).
  Set `VITE_LOGO_UPLOAD=true` once it exists; until then the upload button is disabled and Logo URL still works.
