import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { initializeFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import appletConfig from "../../firebase-applet-config.json";

export { appletConfig };

const firebaseConfig = {
  apiKey: appletConfig.apiKey,
  authDomain: appletConfig.authDomain,
  databaseURL: (appletConfig as any).databaseURL || `https://${appletConfig.projectId}-default-rtdb.firebaseio.com`,
  projectId: appletConfig.projectId,
  storageBucket: appletConfig.storageBucket,
  messagingSenderId: appletConfig.messagingSenderId,
  appId: appletConfig.appId
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);

// Use initializeFirestore with experimentalForceLongPolling to prevent Firestore backend disconnects in sandboxed test environments,
// and pass dynamic firestoreDatabaseId if provided in config.
export const firestore = initializeFirestore(app, {
  experimentalForceLongPolling: true,
}, appletConfig.firestoreDatabaseId || "(default)");

export const storage = getStorage(app);
