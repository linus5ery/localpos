// Firebase SDK connection for the localpos-62f57 project.
//
// This web config is not a secret: Firebase sends it to every browser that opens the app.
// Access to data is controlled by Firestore security rules and Firebase Auth, not by this key.

import { initializeApp } from 'firebase/app'
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics'

const firebaseConfig = {
  apiKey: 'AIzaSyCHzZolJ9frhdaZN2GyOPHO3yGo-4ku11I',
  authDomain: 'localpos-62f57.firebaseapp.com',
  projectId: 'localpos-62f57',
  storageBucket: 'localpos-62f57.firebasestorage.app',
  messagingSenderId: '234132831834',
  appId: '1:234132831834:web:604ff3590ee191f0526263',
  measurementId: 'G-BD51T7LWJQ',
}

export const firebaseApp = initializeApp(firebaseConfig)

// Analytics needs browser features that some environments lack (e.g. blocked cookies or
// IndexedDB), so only start it where it is supported. Resolves to null otherwise.
export const analytics: Promise<Analytics | null> = isSupported()
  .then((supported) => (supported ? getAnalytics(firebaseApp) : null))
  .catch(() => null)
