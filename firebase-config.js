// Teryaq (منصة ترياق) — Firebase web config for project ph-academy-kareem
// (owner: kareememad12007925@gmail.com). Public identifier, not a secret.
export const firebaseConfig = {
  apiKey: "AIzaSyCdxLuOTNDVADOcGud_OoUYvboWourTRZA",
  authDomain: "ph-academy-kareem.firebaseapp.com",
  projectId: "ph-academy-kareem",
  storageBucket: "ph-academy-kareem.firebasestorage.app",
  messagingSenderId: "813836729000",
  appId: "1:813836729000:web:42b1f2f021b8e5a7a7609d",
  appCheckSiteKey: "",
  blazeEnabled: false,
  mediaWorkerUrl: ""
};

// Google Drive direct upload / Picker (admin uploads lectures & files
// straight to Drive from inside the platform, link auto-filled).
// One-time setup: GOOGLE-DRIVE-SETUP-AR.md in the repo root.
// clientId + apiKey are public identifiers (restrict the API key by
// HTTP referrer in Google Cloud) — NEVER put a client secret here.
export const googleDriveConfig = {
  clientId: "813836729000-tftpeamhr6jl4s2ug9ju3chb2knh4o79.apps.googleusercontent.com", // OAuth 2.0 Web client ID (…apps.googleusercontent.com)
  apiKey: "AIzaSyDJekZt2KOYxtHGgQWNJOx-7O3fiz46bAc", // Browser API key restricted to this site + Drive/Picker APIs
  appId: "813836729000", // Google Cloud project number (for Picker)
  folderId: "" // optional: Drive folder ID to upload into ("" = My Drive root)
};

export const isFirebaseConfigured = true;
