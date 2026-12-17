// Turns Firebase and other technical errors into short, readable messages.

const KNOWN_MESSAGES: Record<string, string> = {
  // Firebase Auth
  "auth/invalid-credential": "The email or password is incorrect.",
  "auth/wrong-password": "The email or password is incorrect.",
  "auth/user-not-found": "No account was found with that email.",
  "auth/invalid-email": "That email address doesn't look right.",
  "auth/email-already-in-use": "An account with that email already exists.",
  "auth/weak-password": "Please use a password with at least 6 characters.",
  "auth/too-many-requests":
    "Too many attempts. Please wait a moment and try again.",
  "auth/network-request-failed":
    "You seem to be offline. Check your internet connection.",
  "auth/requires-recent-login":
    "Please log out and log in again, then try once more.",
  "auth/user-disabled": "This account has been disabled.",

  // Cloud Firestore
  "permission-denied": "You don't have permission to do that.",
  unavailable:
    "You seem to be offline. Your changes will sync when you reconnect.",
  "failed-precondition": "That action can't be completed right now.",
  "not-found": "That item no longer exists.",
};

export function getFriendlyErrorMessage(
  error: any,
  fallback = "Something went wrong. Please try again."
): string {
  const code = String(error?.code || "");

  if (KNOWN_MESSAGES[code]) {
    return KNOWN_MESSAGES[code];
  }

  if (code.startsWith("auth/")) {
    return "We couldn't sign you in. Please check your details and try again.";
  }

  return fallback;
}
