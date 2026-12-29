(() => {
  const config = window.ARTHA_FIREBASE_CONFIG;
  const requiredConfig = ["apiKey", "authDomain", "projectId", "appId"];
  const signOutButton = document.getElementById("sign-out");
  const authScreen = document.getElementById("auth-screen");
  const appShell = document.getElementById("app-shell");
  const authForm = document.getElementById("auth-form");
  const feedback = document.getElementById("auth-feedback");
  const googleButton = document.getElementById("google-auth");
  const forgotButton = document.getElementById("forgot-password");
  let auth = null;
  let authMode = "login";
  let isConfigured = false;
  let authIsReady = false;
  let hadUserSession = false;
  let setupMessage = "Authentication is not configured yet. Follow the Firebase setup guide below to connect your project.";

  function showMessage(message, isSuccess) {
    feedback.textContent = message;
    feedback.classList.toggle("success", Boolean(isSuccess));
  }

  function authErrorMessage(error) {
    const messages = {
      "auth/account-exists-with-different-credential": "This email already uses another sign-in method. Log in with that method first.",
      "auth/email-already-in-use": "An account already uses this email. Try logging in instead.",
      "auth/invalid-email": "Enter a valid email address.",
      "auth/invalid-credential": "The email or password is incorrect.",
      "auth/weak-password": "Choose a stronger password with at least 8 characters.",
      "auth/popup-blocked": "Your browser blocked the Google sign-in window. Allow pop-ups and try again.",
      "auth/popup-closed-by-user": "Google sign-in was cancelled before it finished.",
      "auth/unauthorized-domain": "This site domain is not authorized. Add it under Firebase Authentication settings.",
      "auth/operation-not-allowed": "Enable Google and Email/Password sign-in in Firebase Authentication.",
      "auth/network-request-failed": "Could not reach Firebase. Check your internet connection and try again.",
      "auth/too-many-requests": "Too many attempts. Wait a little while, then try again.",
      "auth/user-disabled": "This account has been disabled. Contact the site administrator."
    };
    const message = messages[error.code] || `Authentication failed (${error.code || "unknown error"}). Check Firebase setup and try again.`;
    console.error("Firebase Authentication error:", error.code || "unknown error");
    showMessage(message, false);
  }

  function requireFirebase() {
    if (isConfigured && authIsReady && window.firebase) return true;
    if (isConfigured && !authIsReady) {
      showMessage("Authentication is still connecting. Try again in a moment.", false);
      return false;
    }
    showMessage(setupMessage, false);
    return false;
  }

  function openDashboard(user) {
    document.getElementById("auth-password").value = "";
    document.getElementById("auth-confirm").value = "";
    authScreen.hidden = true;
    appShell.hidden = false;
    signOutButton.hidden = false;
    document.getElementById("profile-name").textContent = user.displayName || user.email || "Artha investor";
    const provider = user.providerData.some((item) => item.providerId === "google.com")
      ? "Google account"
      : "Email account";
    document.getElementById("profile-provider").textContent = provider;
    window.scrollTo(0, 0);
  }

  function returnToLogin() {
    signOutButton.hidden = true;
    appShell.hidden = true;
    authScreen.hidden = false;
    document.getElementById("profile-name").textContent = "Artha learner";
    document.getElementById("profile-provider").textContent = "Beginner mode";
    setAuthMode("login");
    window.scrollTo(0, 0);
  }

  function setLoading(isLoading) {
    authForm.querySelector("#auth-submit").disabled = isLoading;
    googleButton.disabled = isLoading;
    forgotButton.disabled = isLoading;
    authForm.querySelector("#auth-submit").classList.toggle("loading", isLoading);
    if (isLoading) showMessage("Connecting securely…", false);
  }

  function validatePasswordConfirmation() {
    const password = document.getElementById("auth-password");
    const confirm = document.getElementById("auth-confirm");
    const mismatch = authMode === "signup" && confirm.value && confirm.value !== password.value;
    confirm.setCustomValidity(mismatch ? "Passwords do not match." : "");
  }

  function setAuthMode(mode) {
    authMode = mode;
    document.getElementById("login-tab").classList.toggle("active", mode === "login");
    document.getElementById("signup-tab").classList.toggle("active", mode === "signup");
    document.getElementById("login-tab").setAttribute("aria-selected", String(mode === "login"));
    document.getElementById("signup-tab").setAttribute("aria-selected", String(mode === "signup"));
    document.getElementById("auth-title").textContent = mode === "signup" ? "Create your account" : "Welcome back";
    document.getElementById("auth-subtitle").textContent = mode === "signup"
      ? "Sign up with Google or your email address."
      : "Log in to continue your research.";
    document.getElementById("auth-submit").innerHTML = mode === "signup"
      ? 'Create account <span aria-hidden="true">→</span>'
      : 'Log in <span aria-hidden="true">→</span>';
    document.getElementById("google-label").textContent = mode === "signup"
      ? "Sign up with Google"
      : "Continue with Google";
    document.getElementById("username-field").hidden = mode !== "signup";
    document.getElementById("confirm-field").hidden = mode !== "signup";
    document.getElementById("login-options").hidden = mode === "signup";
    document.getElementById("auth-username").required = mode === "signup";
    document.getElementById("auth-confirm").required = mode === "signup";
    document.getElementById("auth-password").autocomplete = mode === "signup" ? "new-password" : "current-password";
    document.getElementById("auth-password").placeholder = mode === "signup"
      ? "Create a password (8+ characters)"
      : "At least 8 characters";
    showMessage("", false);
    document.getElementById("auth-confirm").setCustomValidity("");
  }

  document.getElementById("login-tab").addEventListener("click", () => setAuthMode("login"));
  document.getElementById("signup-tab").addEventListener("click", () => setAuthMode("signup"));
  document.getElementById("auth-password").addEventListener("input", validatePasswordConfirmation);
  document.getElementById("auth-confirm").addEventListener("input", validatePasswordConfirmation);

  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    validatePasswordConfirmation();
    if (!authForm.reportValidity() || !requireFirebase()) return;

    setLoading(true);
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    try {
      if (authMode === "signup") {
        const credential = await auth.createUserWithEmailAndPassword(email, password);
        const username = document.getElementById("auth-username").value.trim();
        try {
          await credential.user.updateProfile({ displayName: username });
        } catch (error) {
          console.error("Firebase profile update error:", error.code || "unknown error");
          openDashboard(credential.user);
          document.getElementById("profile-provider").textContent = "Profile name could not be saved";
          return;
        }
        openDashboard(credential.user);
      } else {
        const credential = await auth.signInWithEmailAndPassword(email, password);
        openDashboard(credential.user);
      }
    } catch (error) {
      setLoading(false);
      authErrorMessage(error);
    }
  });

  googleButton.addEventListener("click", async () => {
    if (!requireFirebase()) return;

    setLoading(true);
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.addScope("email");
    provider.addScope("profile");
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const credential = await auth.signInWithPopup(provider);
      openDashboard(credential.user);
    } catch (error) {
      setLoading(false);
      authErrorMessage(error);
    }
  });

  forgotButton.addEventListener("click", async () => {
    if (!requireFirebase()) return;
    const emailInput = document.getElementById("auth-email");
    emailInput.value = emailInput.value.trim();
    if (!emailInput.reportValidity()) return;

    setLoading(true);
    try {
      await auth.sendPasswordResetEmail(emailInput.value);
      setLoading(false);
      showMessage("If an account exists for this email, a password reset link has been sent.", true);
    } catch (error) {
      setLoading(false);
      authErrorMessage(error);
    }
  });

  signOutButton.addEventListener("click", async () => {
    if (!auth) returnToLogin();
    else {
      signOutButton.disabled = true;
      try {
        await auth.signOut();
        returnToLogin();
      } catch (error) {
        console.error("Firebase sign-out error:", error.code || "unknown error");
        signOutButton.disabled = false;
      }
    }
  });

  const configIsComplete = config
    && requiredConfig.every((key) => typeof config[key] === "string" && config[key].trim() !== "");
  if (!configIsComplete) return;

  if (!window.firebase || !window.firebase.auth) {
    setupMessage = "Firebase could not load. Check your internet connection and reload the app.";
    showMessage(setupMessage, false);
    return;
  }

  try {
    const app = window.firebase.apps.length
      ? window.firebase.app()
      : window.firebase.initializeApp(config);
    auth = app.auth();
    isConfigured = true;
    auth.setPersistence(window.firebase.auth.Auth.Persistence.LOCAL).then(() => {
      authIsReady = true;
      auth.onAuthStateChanged((user) => {
        if (user) {
          hadUserSession = true;
          openDashboard(user);
        } else if (hadUserSession) {
          hadUserSession = false;
          returnToLogin();
        }
      }, (error) => {
        console.error("Firebase session check error:", error.code || "unknown error");
        showMessage("Could not check your sign-in session. Reload the page and try again.", false);
      });
    }).catch((error) => {
      console.error("Firebase persistence setup error:", error.code || "unknown error");
      showMessage("Could not enable persistent sign-in. Check browser privacy settings.", false);
    });
  } catch (error) {
    setupMessage = `Firebase could not initialize (${error.code || "unknown error"}). Check FIREBASE_SETUP.md.`;
    authErrorMessage(error);
  }
})();
