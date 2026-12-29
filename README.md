# 🏆 RKM Legacy League – Tournament Manager

A full-stack web application for managing the **RKM Legacy League** — a private student-reunion football tournament. It handles player registration, team drafting via a live lottery system, slot management, match scoring, leaderboards, and season archiving.

---

## ✨ Design & Frontend Architecture

- **3D WebGL Football Hero** — Interactive Three.js 32-panel truncated-icosahedron football with crown-to-chin cyan burn-off, cursor liquid-trail reveal, scanning wireframe wave, and animated 4-sine contour backdrop.
- **Sticky Stack & Tactical Pitch Stage** — Smooth **Lenis** scrolling, hand-written damped spring motion engine, chequered dissolve transitions, and a 1440×800 football pitch tactical map with a cursor-reactive halftone dot reticle and 6-second clockwise passing trace.
- **Unified Visual System** — `#f7fafb` ice-white ground, `#090a0b` / `#0e0f14` dark contrast panels, `#02d2e3` cyan accent, **Oswald** display headings, **Space Grotesk** UI typography, and a 1.68 modular type scale.
- **Full-Page Animated Contours** — Continuous `ContourBackdrop` across all light sections and pages.

---

## ✨ Features

- 🔐 **Authentication** — Sign up / Sign in with JWT-based auth (HTTP-only cookies), Google OAuth Sign-In, and Forgot/Reset Password recovery. Role-based access (`user` / `admin`).
- 👤 **User Profiles** — Linked player card, account editing, and Season 1 & Season 2 team roster assignments.
- 🎲 **Live Lottery Draft** — Randomized player-to-team lottery system with real-time slot-machine roll animation and persistent state.
- 🗓️ **Slot Manager** — Group players into draft slots for structured lottery rounds.
- 🏅 **Tournament Center** — Dedicated pages for Season 1 (archived) and Season 2 (live) with dynamic group standings, fixtures, knockout bracket, and penalty/coin-toss tie-breakers.
- ⚽ **Match Stats & Leaderboard** — Detailed logging of Goalscorers, Assists, and Man of the Match (MOTM), plus live Top Scorers and Top Assists leaderboards.
- 🏆 **Season Awards** — Tracking for Golden Ball, Golden Boot, and Golden Gloves.
- 🛠️ **Admin Console** — Unified dark-surface workspace for managing Players, Teams, Live Lottery, Slots, and Match Records.
- 📱 **Fully Responsive** — Optimised for mobile, tablet, and desktop screens with a sticky navigation bar and full-screen mobile drawer.

---

## 🛠️ Tech Stack

### Frontend
| Tech | Purpose |
|---|---|
| React 19 (Vite) | UI framework |
| React Router DOM | Client-side routing |
| Three.js | 3D Football Hero & GLSL shaders |
| Lenis | Smooth wheel scrolling |
| Tailwind CSS v4 | Styling & responsive layout |

### Backend
| Tech | Purpose |
|---|---|
| Node.js + Express | REST API server |
| MongoDB + Mongoose | Database |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT authentication |
| cookie-parser | HTTP-only cookie management |
| dotenv | Environment variable management |
| cors | Cross-origin request handling |

---

## 📁 Project Structure

```
Tournament_Manager_Site/
├── backend/
│   ├── scripts/
│   │   └── migrate_players.js
│   └── src/
│       ├── app.js
│       ├── db/db.js
│       ├── controllers/
│       ├── models/
│       ├── routes/
│       └── middleware/
│
└── frontend/
    └── src/
        ├── App.jsx              # Sticky stack Home + routes + global contour layer
        ├── index.css            # Design tokens, 1.68 type scale, root font bands
        ├── api.js               # API base URL configuration
        ├── lib/
        │   ├── motion.js        # Shared rAF ticker, Lenis, spring solver
        │   └── useMotion.jsx    # useInView, useScrollTrigger, TextReveal
        ├── components/
        │   ├── Hero.jsx         # 3D Football Hero + LoadingVeil handover
        │   ├── HeroScene.js     # Three.js 32-panel football & contour shaders
        │   ├── LoadingVeil.jsx  # Crest-fill loading veil
        │   ├── Navbar.jsx       # Sticky masthead & full-screen mobile sheet
        │   ├── BracketPanel.jsx # 4-corner bracketed container
        │   ├── ChamferButton.jsx# Chamfered SVG CTA with cyan flood
        │   ├── ChequeredDissolve.jsx
        │   ├── ContourBackdrop.jsx
        │   ├── PageHeader.jsx
        │   ├── TournamentShort.jsx
        │   ├── PlayerPreview.jsx
        │   ├── RulesPreview.jsx
        │   ├── MatchManager.jsx
        │   ├── TeamCard.jsx
        │   ├── PlayerCard.jsx
        │   └── SeasonButton.jsx
        └── pages/
            ├── Tournament.jsx
            ├── TournamentS1.jsx
            ├── Leaderboard.jsx
            ├── Lottery.jsx
            ├── Admin.jsx
            ├── AdminLottery.jsx
            ├── SlotManager.jsx
            ├── Players.jsx
            ├── Profile.jsx
            ├── SignIn.jsx
            ├── CreateAccount.jsx
            ├── ForgotPassword.jsx
            ├── ResetPassword.jsx
            ├── Rules.jsx
            ├── About.jsx
            ├── Error.jsx
            └── Footer.jsx
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)

### 1. Clone the repository
```bash
git clone https://github.com/AKr3106/Tournament_Manager_Site.git
cd Tournament_Manager_Site
```

### 2. Configure environment variables

Create a `.env` file in `backend/`:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/rkm-legacy-league
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d
```

### 3. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 4. Run the development servers

```bash
# Terminal 1 – backend (port 3000)
cd backend
npm run dev

# Terminal 2 – frontend (port 5173)
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 📜 License

This project is private and intended for internal use by the RKM Legacy League community.
