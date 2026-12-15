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
  mediaWorkerUrl: "https://teryaq-media.kareememad12007925.workers.dev"
};

// Google Drive direct upload / Picker (admin uploads lectures & files
// straight to Drive from inside the platform, link auto-filled).
// clientId + apiKey are public identifiers — NEVER put a client secret here.
// API key HTTP referrers in Google Cloud: kareememad01.github.io/*,
// kareememad01.github.io/teryaq/*, docs.google.com/* and drive.google.com/*
// (Picker runs in a Google iframe; without the Google referrers Picker
// reports "The API developer key is invalid").
// API restrictions: Google Drive API + Google Picker API only.
export const googleDriveConfig = {
  clientId: "813836729000-tftpeamhr6jl4s2ug9ju3chb2knh4o79.apps.googleusercontent.com",
  apiKey: "AIzaSyDJekZt2KOYxtHGgQWNJOx-7O3fiz46bAc",
  appId: "813836729000", // Google Cloud project number (for Picker)
  folderId: "" // optional: Drive folder ID to upload into ("" = My Drive root)
};

export const isFirebaseConfigured = true;
