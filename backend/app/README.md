# Review Management & QR System — Backend

A complete, functional Node.js/Express/MongoDB backend for a QR-code-based
review collection system.

## Business Flow

```
Master Admin -> creates Company (login credentials issued)
Company logs in -> creates Employees (each gets a unique QR code)
Customer scans Employee QR -> Review Page
Customer selects 1-5 stars -> sees ONLY suggestions matching that rating
Customer selects/edits a suggestion -> copies it
Customer is redirected to the Company's Google Review URL
Every step is logged as a Review document against the Employee
```

## Tech Stack

Node.js, Express.js, MongoDB (local) via Mongoose, JWT auth, bcryptjs.

## Installation

```bash
cd backend
npm install
```

## Environment Variables (`.env`)

| Variable        | Description                                                         |
|-----------------|-----------------------------------------------------------------------|
| PORT            | Port the API server listens on                                        |
| NODE_ENV        | `development` or `production`                                         |
| MONGO_URI       | `mongodb://127.0.0.1:27017/review_management`                         |
| JWT_SECRET      | Secret used to sign JWTs — **change this**                            |
| JWT_EXPIRE      | Token lifetime, e.g. `7d`                                             |
| CLIENT_URL      | Frontend origin; also used to build each QR's `/review/:qrCode` link  |
| ADMIN_NAME      | Used only by the admin seed script                                    |
| ADMIN_EMAIL     | Used only by the admin seed script                                    |
| ADMIN_PASSWORD  | Used only by the admin seed script                                    |

`.env` is already filled with working local defaults. Change `JWT_SECRET`
and `ADMIN_PASSWORD` before any real deployment.

## Starting MongoDB Locally

```bash
mongod --dbpath /path/to/your/data/db
```

## Seed the Master Admin

There is **no public admin-registration API** by design — the only way to
create a Master Admin is this script:

```bash
npm run seed:admin
```

It reads `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`
(defaults: `admin@reviewsystem.com` / `Admin@123`) and creates the admin if
one with that email doesn't already exist.

## Run the Backend

```bash
npm run dev     # development, with nodemon
npm start       # production
```

Health check: `GET http://localhost:5000/api/health`

## Complete API Reference

All responses use the envelope `{ success, message, data }` (or
`{ success: false, message }` on error).

### Health
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/health` | Public |

### Master Admin Auth
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/admin/auth/login` | Public |
| GET | `/api/admin/auth/me` | Admin |
| PUT | `/api/admin/auth/change-password` | Admin |

### Master Admin — Company Management
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/admin/dashboard/stats` | Admin |
| POST | `/api/admin/companies` | Admin — creates company + credentials, auto-seeds 15 default suggestions |
| GET | `/api/admin/companies?search=&isActive=&page=&limit=` | Admin |
| GET | `/api/admin/companies/:id` | Admin |
| PUT | `/api/admin/companies/:id` | Admin |
| PATCH | `/api/admin/companies/:id/status` | Admin — activate/deactivate |
| PUT | `/api/admin/companies/:id/reset-password` | Admin — returns new generated password once |
| DELETE | `/api/admin/companies/:id` | Admin — cascades to employees/suggestions/reviews |
| GET | `/api/admin/companies/:id/employees` | Admin |

### Company Auth
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/company/auth/login` | Public |
| GET | `/api/company/auth/me` | Company |
| PUT | `/api/company/auth/change-password` | Company |

### Company Profile
| Method | Endpoint | Access |
|---|---|---|
| PUT | `/api/company/profile` | Company — name, phone, address, googleReviewUrl, logoUrl |

### Employees (company-scoped)
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/company/employees` | Company — generates unique QR + PNG image automatically |
| GET | `/api/company/employees?search=&isActive=&page=&limit=` | Company |
| GET | `/api/company/employees/:id` | Company |
| PUT | `/api/company/employees/:id` | Company |
| PATCH | `/api/company/employees/:id/status` | Company |
| DELETE | `/api/company/employees/:id` | Company — blocked if reviews exist |
| GET | `/api/company/employees/:id/qrcode` | Company — returns stored QR image + review URL |
| POST | `/api/company/employees/:id/qrcode/regenerate` | Company — issues a new QR, invalidates the old one |

### Suggestions (company-scoped, per rating)
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/company/suggestions` | Company — `{ rating: 1-5, text }` |
| GET | `/api/company/suggestions?rating=&isActive=` | Company |
| PUT | `/api/company/suggestions/:id` | Company |
| DELETE | `/api/company/suggestions/:id` | Company |
| POST | `/api/company/suggestions/seed-defaults?force=true` | Company — (re)populate default templates |

### Reviews (company-scoped, read-only history/analytics)
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/company/reviews?employeeId=&rating=&from=&to=&page=&limit=` | Company |
| GET | `/api/company/reviews/stats` | Company — totals, rating breakdown, top 5 employees |
| GET | `/api/company/reviews/employee/:id` | Company |

### Public — Customer QR/Review Flow (no auth)
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/public/review/:qrCode` | Load review page; logs the scan |
| GET | `/api/public/review/:qrCode/suggestions/:rating` | Suggestions matching only that star rating, `{{employeeName}}` filled in |
| POST | `/api/public/review/:qrCode` | `{ rating, suggestionId?, reviewText, customerName?, customerContact? }` — stores the review, returns `redirectUrl` (company's Google Review link) |
| GET | `/api/public/qrcode/:qrCode` | Streams the QR as a real PNG image |

## MongoDB Collections / Models

- **admins** — Master Admin accounts (bcrypt-hashed password, no public registration endpoint)
- **companies** — company accounts created by the admin (email/password login, `googleReviewUrl`, `isActive`, `mustChangePassword`)
- **employees** — belong to a company; unique `qrCode` + cached base64 `qrCodeImage`; `scanCount`/`lastScannedAt`
- **suggestions** — belong to a company; `rating` (1-5) + `text` (supports `{{employeeName}}` token)
- **reviews** — the review flow/history; references `employee` + `company`, stores `rating`, final `reviewText`, optional `suggestion` used, customer info, IP/user-agent, timestamps

## Quick End-to-End Test Path

1. `npm run seed:admin`
2. `POST /api/admin/auth/login` → get admin token
3. `POST /api/admin/companies` (Bearer admin token) → get company credentials (+ `generatedPassword` if you didn't supply one)
4. `POST /api/company/auth/login` → get company token
5. `PUT /api/company/profile` (Bearer company token) → set `googleReviewUrl`
6. `POST /api/company/employees` (Bearer company token) → get `employee.qrCode` + `qrCodeImage`
7. `GET /api/public/review/:qrCode` → simulates the QR scan
8. `GET /api/public/review/:qrCode/suggestions/4` → suggestions for a 4-star rating
9. `POST /api/public/review/:qrCode` with `{ rating, suggestionId, reviewText }` → get `redirectUrl`
10. `GET /api/company/reviews` and `/api/company/reviews/stats` (Bearer company token) → see it logged

## Known Limitations / Possible Next Steps

- `DELETE /api/admin/companies/:id` cascades with sequential deletes, not a Mongo transaction — standalone (non-replica-set) local MongoDB doesn't support multi-document transactions. Fine for this scale; note it if you later move to a replica set / Atlas and want atomicity.
- The redirect-to-Google-review step happens for every rating (1-5), exactly as specified. Many review-funnel products instead gate low ratings (e.g. 1-3 stars) to an internal feedback form instead of a public Google review — easy to add later as an `if (rating < threshold)` branch in `submitReview` if wanted.
- No rate limiting / CAPTCHA on the public endpoints yet — worth adding before production to prevent QR endpoint abuse/spam reviews.
- No refresh tokens — JWT simply expires after `JWT_EXPIRE` and the user logs in again.
- React frontend was intentionally not built (out of scope for this task).
