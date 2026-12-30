// Google sign-in for admins (same Firebase project as the fan app). Loaded on demand.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
};

/** Opens the Google popup and returns the Google ID token the API verifies. */
export async function signInWithGoogle(): Promise<string> {
  if (!firebaseConfig.projectId) throw new Error('Firebase is not configured (NEXT_PUBLIC_FIREBASE_* env vars).');
  const { initializeApp, getApps, getApp } = await import('firebase/app');
  const { getAuth, GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(getAuth(app), provider);
  const idToken = GoogleAuthProvider.credentialFromResult(result)?.idToken;
  if (!idToken) throw new Error('Google sign-in did not return a token.');
  return idToken;
}

/** Fetch the SDK while the login page is open so the popup opens right on click (browsers block late popups). */
export function preloadGoogleSignIn(): void {
  void import('firebase/app');
  void import('firebase/auth');
}
