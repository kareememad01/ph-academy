// PH Academy — Firebase web config for project ph-academy-4c1c7.
// This config identifies the project; it is NOT a secret. Security comes
// from Firebase Auth + Firestore Rules (verified admin email on Spark).
// Never put an admin password, service-account key, or API secret here.
export const firebaseConfig = {
  apiKey: "AIzaSyCxuwJ7nDjLayOsWRKUGFR_zR3hgXE-19w",
  authDomain: "ph-academy-4c1c7.firebaseapp.com",
  projectId: "ph-academy-4c1c7",
  storageBucket: "ph-academy-4c1c7.firebasestorage.app",
  messagingSenderId: "584337739684",
  appId: "1:584337739684:web:805e19a954bcf23119bb31",
  appCheckSiteKey: "",
  // FREE Spark mode (Farag declined Blaze/payment): core platform must not
  // use Cloud Storage or Cloud Functions. Leave false. Setting true only
  // re-enables the dormant Storage upload path after a Blaze upgrade.
  blazeEnabled: false,
  // Invisible free media backend (Cloudflare Worker + R2/Tigris bucket).
  // After deploying worker/ set this to e.g.
  // "https://ph-academy-media.<account>.workers.dev" — students never see
  // storage credentials; the Worker mints short-lived presigned URLs after
  // verifying the Firebase token + enrolment. Empty = uploads disabled
  // with a clear setup message (never a silent Storage failure).
  mediaWorkerUrl: "https://ph-academy-two.vercel.app/api/media"
};

export const isFirebaseConfigured = !Object.values(firebaseConfig)
  .some((value) => typeof value === "string" && value.includes("REPLACE_WITH_"));
