# 📚 Shelfora — Your Personal Bookshelf

*Every shelf has a story.*

**Shelfora** is a personal book collection and reading-tracking mobile application built with **React Native**, **Expo**, **TypeScript**, and **Firebase**. It gives readers a digital space to organize their library, track reading progress, place books across calendar dates, customize their virtual bookshelf, and review reading statistics.

---

## ✨ Features

### 🔐 Authentication & User Management
- User registration, sign-in, and sign-out via **Firebase Authentication** (Email/Password).
- Password reset support and persistent user profile data in **Cloud Firestore**.

### 📖 Personal Book Library
- Search and discover books through an external book API and add books to your personal collection.
- Organize books across reading statuses (*Want to Read*, *Currently Reading*, *Finished*, *On Hold*, *Abandoned*).
- Search, filter, sort, toggle favourites, and delete books with live Firestore updates.

### 📋 Book Details (Read-Only Default + Edit Mode)
- Opens in a clean **read-only** view displaying **Reading Status**, **Progress**, **My Rating** (1–5 stars), and **My Note**.
- Tap the **edit (pencil) icon** in the header to unlock editing for status, page progress, star rating, notes, and shelf visibility.

### 🪴 Personal Virtual Bookshelf
- Displays books assigned to your shelf in **Cover** or **Spine** view.
- **Spine View** rotates book titles vertically (wrapping up to 2 lines for longer titles) and pulls spine colors dynamically from the active theme.
- Switch themes (**Minimalist**, **Soft Pastel**, **Dark Academia**, **Cottagecore**) and arrange book order (`shelfOrder`) with changes saved to Firestore.

### 🗓️ Reading Calendar & Multi-Day Placement
- Monthly calendar grid displaying book cover thumbnails and star ratings on assigned dates, including **overlapping cover/star stacks** when multiple books share the same day.
- Select a book from a dropdown showing its **cover image and title** (prioritizing *Currently Reading* books).
- Assign a book to a single selected day or use the **From – To day picker bar** below the calendar to place a book across multiple days at once.

### 📈 Reading Insights
- Track total books, finished books, pages read, and logged reading minutes.
- View breakdowns by reading status and top genres, and set/update a **yearly reading goal**.

---

## 🛠️ Tech Stack

| Category | Technology |
| :--- | :--- |
| Framework & Language | React Native, Expo (Expo Router), TypeScript |
| Backend & Persistence | Firebase Authentication, Cloud Firestore |
| Book Discovery | Public Book Search API |
| State Management | React Context (`AppContext`, `AuthContext`, `BooksContext`, `ShelfContext`, `ReadingContext`) |

---

## 🗂️ Project Structure

```text
Shelfora/
├── .github/
│   └── workflows/
│       └── ci.yml
├── assets/
│   ├── decorations/
│   ├── fonts/
│   ├── icons/
│   └── images/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── _layout.tsx
│   │   │   ├── login.tsx
│   │   │   └── register.tsx
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx
│   │   │   ├── index.tsx          # Dashboard / bookshelf view
│   │   │   ├── library.tsx        # Full library list, search, status filter
│   │   │   ├── calendar.tsx       # Reading activity / calendar
│   │   │   └── insights.tsx       # Stats / reading insights
│   │   ├── book/
│   │   │   └── [id].tsx           # Book details & reading progress update
│   │   ├── addBook.tsx           # Add book (manual + cover pick + API search)
│   │   └── _layout.tsx           # Root Stack + Auth/App providers
│   ├── components/
│   │   ├── books/                # BookCard
│   │   ├── bookshelf/            # PottedPlant
│   │   ├── calendar/             # MiniStarRow
│   │   ├── common/               # ProgressBar
│   │   ├── dashboard/            # GoalBanner
│   │   └── insights/             # StatTile, BreakdownRow
│   ├── config/
│   │   └── firebase.ts           # Firebase app, Auth (AsyncStorage), Firestore
│   ├── constants/
│   │   ├── bookStatuses.ts
│   │   └── bookshelfOptions.ts
│   ├── context/
│   │   ├── AppContext.tsx        # Combines the four contexts + useApp()
│   │   ├── AuthContext.tsx
│   │   ├── BooksContext.tsx
│   │   ├── ShelfContext.tsx
│   │   └── ReadingContext.tsx
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── useBooks.ts
│   ├── services/
│   │   ├── api/
│   │   │   ├── cloudinaryService.ts
│   │   │   └── googleBooksService.ts
│   │   └── firebase/
│   │       ├── authService.ts
│   │       ├── bookService.ts
│   │       ├── readingService.ts
│   │       └── shelfService.ts
│   ├── theme/
│   │   ├── colors.ts
│   │   ├── spacing.ts
│   │   ├── themes.ts
│   │   └── typography.ts
│   └── utils/
│       ├── dateHelpers.ts
│       ├── progressCalculator.ts
│       └── validation.ts
├── .env.example
├── app.json
├── eas.json
├── package.json
└── README.md
```


⚙️ Getting Started
Prerequisites
Node.js and npm

Git

Expo Go on a physical device or an Android/iOS emulator

A Firebase project with Authentication (Email/Password) and Cloud Firestore enabled

1. Clone & Install
Bash
git clone [https://github.com/YOUR_USERNAME/shelfora.git](https://github.com/YOUR_USERNAME/shelfora.git)
cd shelfora
npm install
2. Configure Environment Variables
Create a .env file in the project root (do not commit .env to Git) with your Firebase credentials:

Code snippet
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
3. Run the App
Bash
npx expo start --clear
Scan the QR code in Expo Go or open it on your emulator.

🔒 Security & Privacy
User accounts are authenticated via Firebase Authentication, and user collections (users/{uid}/books, readingSessions, and profile/shelf settings) are scoped per user UID.

Keep .env out of version control and apply appropriate Firestore security rules before production use.

🚧 Project Scope
Shelfora focuses on personal book organization, reading progress/calendar tracking, and virtual bookshelf customization. It does not include ebook reading/downloads, book purchasing/lending, or social/public review feeds.

👩‍💻 Developer
Developer: Asini Karunanayaka

Project: Shelfora — Personal Book Collection & Reading Tracker

Shelfora — Every shelf has a story. 📚


---

### Quick Check Before You Commit `README.md`
* Double-check your exact folder names (`src/` vs top-level folders, or any extra files under `app/`) so the **Project Structure** tree matches your repo 1:1.
* If your assignment/course requires a specific course title or Google Books API key variable name, swap those lines in before running `git add README.md && git commit -m "Update README for Shelfora MVP"`.