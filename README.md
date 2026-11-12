# PathCBT

PathCBT is a pathology exam-practice portal with two courses: Cellular and General Pathology and Systemic Pathology. It supports MCQ, Essay and Practicals across three difficulty levels.

## Run locally

Requirements: Node.js 22 or later, npm, and a MongoDB database.

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env`. Set:
   - `MONGODB_URI` to your MongoDB connection string.
   - `MONGODB_DB` to the database name (for example, `pathcbt`).
   - `SESSION_SECRET` to a fresh random value of at least 32 characters. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
   - `ADMIN_EMAIL` is prefilled with `pathwaycbt@me.com`; change it if needed.
   - `ADMIN_PASSWORD` for the first admin account. Use a private, unique password with at least 12 characters; do not use the email address as the password.

   Keep `.env` private. Never commit it, paste database credentials into chat, or use a MongoDB user with broader privileges than the app needs.

3. Create the initial admin account, then start the app:

   ```sh
   npm run admin:create
   npm run dev
   ```

4. Open `http://localhost:3000`. Students create accounts at `/account`; administrators use `/admin`.

The app seeds the current illustrative MCQs on the first database connection. Level 1 MCQ is free by default; other course/format/level combinations are paid at an illustrative NGN 2,000 until an administrator changes their prices or free-access settings.

## Admin workflow

- **Questions:** create questions individually or import `.json`/`.csv` files (up to 500 records and 2 MB per file). MCQs need options and a correct answer; Essay and Practicals need a model answer or marking guide.
- **Pricing & access:** mark each course, format and difficulty free or paid and set its price.
- **Payments:** students create a request, transfer to the bank details shown in their dashboard, then send the receipt to the configured WhatsApp number. Confirm the transfer before approving the request.
- **Students:** grant or revoke an individual course/format/level entitlement by the student's registered email.
- **Written review:** review submitted essay/practical answers, provide a score from 0 to 100 and feedback.

Bank transfers and receipts are verified manually; the app does not connect to a payment processor. Set final prices and verify the displayed bank details before sharing the portal with students.

## Deployment

Deploy to a Node.js host such as Vercel (Node.js 22). Set `MONGODB_URI`, `MONGODB_DB`, and a strong `SESSION_SECRET` as server-side environment variables. Do not prefix secrets with `VITE_`. Create the admin account against the production database from a trusted local environment using the production `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `MONGODB_URI`, and `MONGODB_DB`; do not set or expose the admin password in browser code.

Vercel sets `VERCEL=1`, which selects the Vercel Nitro preset. The existing managed-hosting default is unchanged. After deployment, test `/`, `/account`, `/admin`, student access, and an exam URL directly.

## Before public use

- Replace all illustrative questions, confirm answers and marking guides with approved course material.
- Review the initial access policy and replace example prices.
- Email verification and password reset are not configured.
- The displayed account and WhatsApp details must be confirmed by the account owner.
- Exam sessions are associated with student accounts, but this implementation does not enforce a one-attempt rule.
