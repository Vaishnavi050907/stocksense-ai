# Optional Google sign-in

Email/password registration, login, sessions, profile management, and password reset use the StockSense backend. Firebase is only used for the optional Google sign-in button; Firebase never stores or verifies StockSense email/password credentials.

1. Create a Firebase project and register a Web App in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Sign-in method → Google**.
3. Add the Web App's `apiKey`, `authDomain`, `projectId`, and `appId` to `frontend/.env.local` using the `NEXT_PUBLIC_FIREBASE_*` names from `frontend/.env.example`.
4. Set `FIREBASE_PROJECT_ID` to that same project ID in `backend/.env`.
5. Add `localhost` under **Authentication → Settings → Authorized domains** for local development.
6. Restart both the Next.js and FastAPI servers.

The backend verifies Firebase ID tokens before creating its own database user and HTTP-only session. Never put a Firebase service-account file, private key, or other server credential in the frontend or source control.

## Password reset email

Password reset links are sent only when SMTP delivery is configured in `backend/.env`. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, and—if required by your provider—`SMTP_USERNAME` and `SMTP_PASSWORD`. Keep those values server-side. The API returns the same confirmation message whether or not an account exists.

For production, set `APP_ENV=production` (or `COOKIE_SECURE=true`) so the session cookie is Secure, use HTTPS, and set `FRONTEND_URL` to the deployed app origin.
