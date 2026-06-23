import { initializeApp } from "firebase/app";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBlk4Ybc7BU3uUGUdVcgOd-4EXqKanf9lg",
  authDomain: "gen-lang-client-0819622478.firebaseapp.com",
  projectId: "gen-lang-client-0819622478",
  storageBucket: "gen-lang-client-0819622478.firebasestorage.app",
  messagingSenderId: "283196161901",
  appId: "1:283196161901:web:282bcd2ca00e03cf36e464"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Enable offline persistence
if (typeof window !== "undefined") {
    enableIndexedDbPersistence(db).catch((err) => {
        if (err.code === 'failed-precondition') {
            // Multiple tabs open, persistence can only be enabled in one tab at a a time.
            console.warn('Persistence failed: Multiple tabs open');
        } else if (err.code === 'unimplemented') {
            // The current browser does not support all of the features required to enable persistence
            console.warn('Persistence failed: Browser not supported');
        }
    });
}

export { db, auth };
