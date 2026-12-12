# IdeaSpark — Community Ideas Platform

A full-stack gamified MERN platform where students share innovative project ideas, receive real-time feedback, and earn XP, levels, and badges.

## Key Features
- **Authentication & Streaks:** JWT auth (`bcryptjs`), welcome bonus XP, and daily login streak tracking.
- **Ideas Discovery Feed:** Markdown posts, image/document uploads, category & tag filters, partial search, pagination, and a time-decay trending score algorithm.
- **Real-Time Collaboration:** Live comments, nested replies, `@mentions`, instant like counts, and real-time notification bell via Socket.io rooms.
- **Gamification & Leaderboards:** Automated XP/Level engine, achievement badges, and All-Time, Weekly, and Monthly leaderboards.
- **AI Writing Assistant:** AI-powered idea title suggestions and grammar polish (Google Gemini API).
- **Admin Dashboard:** Platform analytics, reported content moderation, and featured post management.
- **UI & PWA:** Light/Dark mode with CSS Modules, mobile-responsive layout, and installable PWA manifest.

## Tech Stack
- **Frontend:** React (Vite), React Router, CSS Modules, Axios, Socket.io Client, Lucide Icons, React Markdown
- **Backend:** Node.js, Express, MongoDB Atlas (Mongoose), Socket.io, JWT, Multer