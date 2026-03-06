# FitGoals Manga (Expo Router + Firebase)

React Native app for workouts and daily goals with Google auth, email verification, reminders, cloud sync, profile avatars, and weekly analytics.

## Highlights
- Google and email/password auth with Firebase Auth
- Email verification gate before app access
- Daily local reminder notifications (8:00 PM)
- Cloud sync per user with Firestore
- Profile avatar upload to Firebase Storage
- Weekly analytics chart for completion trends
- Manga-inspired paper texture UI

## Tech
- Expo SDK 54
- Expo Router
- React Native
- Firebase (Auth + Firestore + Storage)
- Expo Notifications
- Expo Auth Session + Image Picker

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Add env vars:
   - Copy `.env.example` to `.env`
   - Fill Firebase values
   - Fill Google OAuth client IDs
3. Start app:
   ```bash
   npx expo start -c
   ```

## Firebase rules (starter)
Firestore:
```txt
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/private/{docId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

Storage:
```txt
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /avatars/{userId}.jpg {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```
# FitG
