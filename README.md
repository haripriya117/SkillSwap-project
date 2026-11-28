# SkillSwap — Full-stack peer learning platform (MongoDB edition)

This is the SkillSwap website migrated from SQLite to MongoDB using Mongoose. The existing frontend layout and features are preserved, with session cancellation and credit refunds added.

## Project structure
```text
skillswap-complete/
├── frontend/
│   ├── index.html
│   ├── css/styles.css
│   └── js/app.js
├── backend/
│   ├── config/db.js
│   ├── data/topics.js
│   ├── middleware/auth.js
│   ├── models/{User,Session,Transaction,Project}.js
│   ├── routes/{auth,users,mentors,sessions,wallet,projects}.js
│   ├── scripts/seed.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── docs/
```

## Requirements
- Node.js 18 or newer
- MongoDB Atlas account and a MongoDB database user
- VS Code (recommended)

## Setup
1. Extract the ZIP and open the `skillswap-complete` folder in VS Code.
2. Open Terminal → New Terminal.
3. Run `cd backend`.
4. Run `npm install`.
5. Copy the example environment file:
   - macOS/Linux: `cp .env.example .env`
   - Windows PowerShell: `Copy-Item .env.example .env`
6. Open `backend/.env` and replace `MONGO_URI` with your MongoDB Atlas connection string. Use the database name `skillswap` in the URI. Also set a long random `JWT_SECRET`.
7. In the backend terminal, run `npm run seed` to add the demo mentors and sample projects.
8. Run `npm run dev`.
9. Open `http://localhost:5000`.

The Express server serves the existing frontend. Do not start Live Server separately. Keep the terminal open while using the website. Press Control+C to stop it.

## Database
MongoDB Atlas is used through Mongoose. No SQLite database or `sql.js` dependency is used. MongoDB collections are created automatically when records are first saved. The app stores users, sessions, wallet transactions, projects and project team memberships.

Example connection string format (use your own actual cluster hostname and credentials):
```env
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@YOUR_CLUSTER_HOST/skillswap?retryWrites=true&w=majority
```
Do not commit or share your `.env` file.

## Demo data
Run `npm run seed` from the `backend` directory to add/update 12 demo mentor profiles and 5 sample project ideas. Demo mentor password: `DemoPass123!`. Demo emails are printed in the terminal. The seed command only updates the reserved `@skillswap.local` demo accounts.

## Main behaviour
- Registration creates an account with 120 credits and a hashed password.
- Students can edit profiles and discover mentors.
- Booking validates mentor, topic, subtopic, date and available credits.
- Credits are deducted from the learner and recorded in the wallet.
- The learner who booked a session can cancel it while it is still booked; the credits are refunded and a refund transaction is recorded.
- Only the assigned mentor can complete a booked session; the mentor receives the session credits.
- Users can view their own sessions and wallet history.
- Students can create project teams and join projects subject to team capacity.

## Notes
- Existing frontend styling and page structure are retained.
- The backend keeps the existing API paths and response shapes used by the frontend, with an additional `PATCH /api/sessions/:id/cancel` endpoint.
- This is an educational project starter. Before public deployment, configure a strong JWT secret, HTTPS, rate limiting, email verification and backups.
