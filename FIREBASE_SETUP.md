# Firebase Authentication Setup Guide

## 🔥 Complete Firebase Setup Instructions

Follow these steps to set up Firebase Authentication with Google Sign-In for your NeuroVoice AI app.

---

## Step 1: Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Add project"** or **"Create a project"**
3. Enter your project name (e.g., "NeuroVoice AI")
4. (Optional) Enable Google Analytics
5. Click **"Create project"**

---

## Step 2: Register Your Web App

1. In your Firebase project dashboard, click the **Web icon** (`</>`) to add a web app
2. Enter an app nickname (e.g., "NeuroVoice Web App")
3. **Check** the box for "Also set up Firebase Hosting" (optional)
4. Click **"Register app"**
5. You'll see your Firebase configuration object - **SAVE THIS!**

---

## Step 3: Enable Google Authentication

1. In the Firebase Console, go to **"Build" > "Authentication"**
2. Click **"Get started"** (if first time)
3. Go to the **"Sign-in method"** tab
4. Click on **"Google"** in the providers list
5. Toggle the **"Enable"** switch to ON
6. Enter a **Project support email** (your email)
7. Click **"Save"**

---

## Step 4: Configure Your Firebase Config File

1. Open the file: `src/firebase.js`
2. Replace the placeholder values with your actual Firebase configuration:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_ACTUAL_API_KEY",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### Where to find these values:
- Go to Firebase Console > Project Settings (gear icon) > General
- Scroll down to "Your apps" section
- Copy the configuration object

---

## Step 5: Add Authorized Domains (Important!)

1. In Firebase Console, go to **"Authentication" > "Settings"** tab
2. Scroll to **"Authorized domains"**
3. Add your domains:
   - `localhost` (already added by default)
   - Your production domain (e.g., `yourapp.com`)
   - Any other domains where your app will be hosted

---

## Step 6: Test Your Setup

1. Start your development server:
   ```bash
   npm run dev
   ```

2. Open your browser and navigate to `http://localhost:5173` (or your Vite port)

3. Click the **"Sign in with Google"** button

4. You should see a Google Sign-In popup

5. Select your Google account and authorize

6. You should be logged in! ✅

---

## 🎯 What Was Added to Your App

### New Files:
- **`src/firebase.js`** - Firebase configuration and initialization

### Modified Files:
- **`src/App.jsx`** - Added Google Sign-In functionality

### New Features:
1. ✅ **Google Sign-In button** on the login page
2. ✅ **Firebase Authentication** integration
3. ✅ **Persistent login** - users stay logged in after refresh
4. ✅ **Automatic logout** - works with Firebase auth
5. ✅ **Backward compatible** - demo credentials still work!

---

## 🔐 Security Best Practices

### 1. Environment Variables (Recommended for Production)

Create a `.env` file in your project root:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

Then update `src/firebase.js`:

```javascript
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};
```

### 2. Add `.env` to `.gitignore`

```
# .gitignore
.env
.env.local
```

---

## 🚀 Deployment Considerations

### For Production:
1. Add your production domain to Firebase Authorized Domains
2. Use environment variables for Firebase config
3. Enable Firebase Security Rules if using Firestore/Storage
4. Consider enabling App Check for additional security

---

## 🐛 Troubleshooting

### Issue: "auth/unauthorized-domain"
**Solution:** Add your domain to Authorized Domains in Firebase Console

### Issue: "Firebase not initialized"
**Solution:** Make sure you've replaced the placeholder values in `src/firebase.js`

### Issue: Google Sign-In popup blocked
**Solution:** Allow popups in your browser for localhost

### Issue: "auth/popup-closed-by-user"
**Solution:** This is normal - user closed the popup. No action needed.

---

## 📚 Additional Resources

- [Firebase Authentication Docs](https://firebase.google.com/docs/auth)
- [Google Sign-In Guide](https://firebase.google.com/docs/auth/web/google-signin)
- [Firebase Security Rules](https://firebase.google.com/docs/rules)

---

## ✨ Features Still Working

- ✅ Demo credentials (`demo@neurovoice.ai` / `demo123`)
- ✅ Email/password login form
- ✅ Remember me functionality
- ✅ All existing voice analysis features
- ✅ Logout functionality

---

## 🎉 You're All Set!

Your app now supports both:
1. **Traditional email/password login** (demo mode)
2. **Google Sign-In** (Firebase Authentication)

Users can choose their preferred method, and both work seamlessly together!
