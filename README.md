# TicketApp – Helpdesk System (Android)

React Native Android app for helpdesk ticket management. Users log in, create and view support tickets, add comments, and receive in-app notifications. Built with TypeScript and a REST API backend.

---

## Features

- **Authentication** – Email/password login with JWT stored via AsyncStorage (persistent session).
- **Dashboard** – Greeting, image carousel, recent tickets, comment counts per ticket, and a notifications panel with unread badge.
- **Create Ticket** – Submit tickets with title, description, **priority** (Low / Medium / High / Critical), and **category** (Hardware / Software / Network). Success confirmation with confetti animation.
- **View Tickets** – List of all tickets grouped by status (Open / Closed, etc.) with pull-to-refresh. Tap a ticket to open its comments.
- **Comments** – View ticket details and comment thread; add new comments. Threaded discussion per ticket.
- **Notifications** – In-app notifications list; app icon badge for unread count (with Firebase Messaging setup).

---

## Tech Stack

- **React Native** 0.84, **React** 19, **TypeScript**
- **AsyncStorage** – auth token persistence
- **Firebase** – App + Messaging (push notifications)
- **React Native Reanimated**, **Gesture Handler** – animations and gestures
- **FlashList** (@shopify/flash-list) – performant lists
- **Lucide React Native** + **react-native-vector-icons** – icons
- **REST API** – backend at `/api/v1` (login, tickets, comments, notifications)

---

## Prerequisites

- **Node.js** >= 22.11.0 (see `engines` in `package.json`)
- **npm** or **yarn**
- **Android Studio** with Android SDK and emulator (or a physical device with USB debugging)
- **Backend API** running (e.g. at `http://10.0.2.2:3000` for Android emulator)

---

## Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd TicketApp
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure the backend URL**  
   The app uses `http://10.0.2.2:3000` for the API (Android emulator localhost). To use a different server, update the `API_URL` / `NOTIFICATIONS_API_URL` / `COMMENTS_URL` / `TICKETS_URL` constants in:
   - `src/screens/Dashboard.tsx`
   - `src/screens/Login.tsx`
   - `src/screens/CreateTicket.tsx`
   - `src/screens/ViewTickets.tsx`
   - `src/screens/Comments.tsx`

4. **Firebase (optional)**  
   If you use push notifications, ensure `android/app/google-services.json` is in place and Firebase is configured in the Android project.

---

## Running the App

- **Start Metro bundler**
  ```bash
  npm start
  ```

- **Run on Android** (in another terminal)
  ```bash
  npm run android
  ```
  Or: `npx react-native run-android`

Make sure an Android emulator is running or a device is connected via USB with debugging enabled.

---

## Project Structure

```
TicketApp/
├── App.tsx                 # Root: auth check, routing (Dashboard / Create / View / Comments)
├── src/
│   └── screens/
│       ├── Login.tsx       # Email/password login
│       ├── Dashboard.tsx   # Home: tickets summary, notifications, quick actions
│       ├── CreateTicket.tsx # New ticket form (priority, category)
│       ├── ViewTickets.tsx # Ticket list by status, tap → Comments
│       └── Comments.tsx    # Ticket detail + comment thread, add comment
├── android/                # Android native project
└── package.json
```

---

## API Endpoints Used

The app expects a backend that provides at least:

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST   | `/api/v1/login` | Login (returns JWT) |
| GET    | `/api/v1/tickets` | List tickets |
| POST   | `/api/v1/tickets` | Create ticket |
| GET    | `/api/v1/tickets/:id` | Ticket detail |
| GET    | `/api/v1/comments?ticket_id=:id` | Comments for a ticket |
| POST   | `/api/v1/comments` | Add comment |
| GET    | `/api/v1/notifications` | Notifications list |

All authenticated requests use header: `Authorization: Bearer <token>`.

---

## License

Private / per your project terms.
