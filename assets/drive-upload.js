/**
 * منصة ترياق — Google Drive direct upload / Picker (admin + moderator).
 *
 * Two flows, both end with the Drive link auto-filled into the form:
 *  1) "ارفع على درايف من هنا": pick a local file, it is uploaded straight
 *     to the signed-in Google account's Drive (resumable, chunked, with
 *     progress), shared "anyone with the link", link auto-filled.
 *  2) "اختر من درايف": Google Picker opens the account's Drive (browse or
 *     upload inside Picker), the chosen file is shared + link auto-filled.
 *
 * Auth: Google Identity Services OAuth token client, scope drive.file
 * (least privilege: only files this app creates or the user picks).
 * No client secret is used or needed in the browser.
 *
 * Setup (one time, see GOOGLE-DRIVE-SETUP-AR.md): enable Drive API +
 * Picker API in Google Cloud, create a Web OAuth client ID + a restricted
 * API key, and fill googleDriveConfig in firebase-config.js.
 * Direct upload needs only clientId; Picker also needs apiKey (+ appId).
 */

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const CHUNK = 8 * 1024 * 1024; // multiple of 256KB, as Drive requires

let cfg = {};
let toastFn = (m) => console.log(m);
let canManageFn = () => false;
let showUploadFn = () => {};
let getLoginHintFn = () => "";
let accessToken = "";
let tokenExpiry = 0;
let tokenClient = null;
const scriptCache = {};

function loadScript(src) {
  if (!scriptCache[src]) {
    scriptCache[src] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src; s.async = true; s.defer = true;
      s.onload = resolve;
      s.onerror = () => { delete scriptCache[src]; reject(new Error("تعذر تحميل مكتبات جوجل — اتأكد من النت وحاول تاني")); };
      document.head.appendChild(s);
    });
  }
  return scriptCache[src];
}

const driveConfigured = () => !!(cfg.clientId || "").trim();
const pickerConfigured = () => driveConfigured() && !!(cfg.apiKey || "").trim();

function setupMsg() {
  return "⚠️ ربط جوجل درايف لسه محتاج إعداد مرة واحدة: فعّل Drive API وPicker API في Google Cloud وحط Client ID وAPI Key في firebase-config.js (الخطوات في GOOGLE-DRIVE-SETUP-AR.md). لحد ما يخلص، الصق رابط درايف يدويًا زي ما هو شغال.";
}

/* OAuth access token via Google Identity Services (popup, no secret). */
async function getAccessToken() {
  if (!driveConfigured()) throw new Error(setupMsg());
  if (accessToken && Date.now() < tokenExpiry - 60000) return accessToken;
  await loadScript("https://accounts.google.com/gsi/client");
  return new Promise((resolve, reject) => {
    if (!tokenClient) {
      tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: cfg.clientId.trim(),
        scope: DRIVE_SCOPE,
        callback: () => {},
        error_callback: () => {},
      });
    }
    tokenClient.callback = (resp) => {
      if (resp.error) {
        reject(new Error(resp.error === "access_denied"
          ? "تم رفض إذن الوصول لدرايف — لازم توافق على الإذن عشان الرفع يشتغل"
          : `تعذر تسجيل الدخول لدرايف (${resp.error})`));
        return;
      }
      accessToken = resp.access_token;
      tokenExpiry = Date.now() + (Number(resp.expires_in) || 3600) * 1000;
      resolve(accessToken);
    };
    tokenClient.error_callback = (err) => reject(new Error(
      err?.type === "popup_closed"
        ? "اتقفلت نافذة تسجيل دخول جوجل قبل ما تكمّل"
        : "تعذر فتح نافذة تسجيل دخول جوجل — اسمح بالنوافذ المنبثقة للموقع وحاول تاني"));
    const hint = getLoginHintFn() || "";
    tokenClient.requestAccessToken({
      prompt: accessToken ? "" : "consent",
      ...(hint ? { hint } : {}),
    });
  });
}

async function driveApi(path, options = {}) {
  const token = await getAccessToken();
  const res = await fetch(`https://www.googleapis.com${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message
      ? `درايف رفض الطلب: ${data.error.message}`
      : `درايف رفض الطلب (${res.status})`);
  }
  return data;
}

/* Share "anyone with the link" so the in-platform preview plays for
   students. Returns false (not throw) when the account cannot share it
   (e.g. picked a file owned by someone else) — caller warns the admin. */
async function shareAnyoneReader(fileId) {
  try {
    await driveApi(`/drive/v3/files/${encodeURIComponent(fileId)}/permissions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "reader", type: "anyone" }),
    });
    return true;
  } catch { return false; }
}

const driveViewUrl = (id) => `https://drive.google.com/file/d/${id}/view`;

/* Resumable chunked upload straight to the admin's Drive. */
async function uploadToDrive(file, onProgress) {
  const token = await getAccessToken();
  const mimeType = file.type || "application/octet-stream";
  const meta = { name: file.name, mimeType };
  if ((cfg.folderId || "").trim()) meta.parents = [cfg.folderId.trim()];
  const init = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable" +
    "&fields=id,name,mimeType,size,webViewLink",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": mimeType,
        "X-Upload-Content-Length": String(file.size),
      },
      body: JSON.stringify(meta),
    });
  if (!init.ok) {
    const data = await init.json().catch(() => ({}));
    throw new Error(data?.error?.message
      ? `تعذر بدء الرفع لدرايف: ${data.error.message}`
      : `تعذر بدء الرفع لدرايف (${init.status}) — اتأكد إن Drive API مفعّلة في Google Cloud`);
  }
  const sessionUri = init.headers.get("Location");
  if (!sessionUri) throw new Error("درايف ما رجّعش رابط جلسة الرفع — حاول تاني");

  let offset = 0;
  while (offset < file.size || file.size === 0) {
    const end = Math.min(offset + CHUNK, file.size);
    const chunk = file.slice(offset, end);
    const result = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", sessionUri);
      xhr.setRequestHeader("Content-Type", mimeType);
      if (file.size > 0) {
        xhr.setRequestHeader("Content-Range",
          `bytes ${offset}-${end - 1}/${file.size}`);
      }
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && file.size > 0) {
          onProgress(Math.min(100,
            Math.round(((offset + ev.loaded) / file.size) * 100)));
        }
      };
      xhr.onload = () => resolve({ status: xhr.status, text: xhr.responseText,
        range: xhr.getResponseHeader("Range") });
      xhr.onerror = () => reject(new Error(
        "النت قطع أثناء الرفع لدرايف — حاول تاني، والملفات الكبيرة محتاجة نت ثابت"));
      xhr.send(chunk);
    });
    if (result.status === 200 || result.status === 201) {
      onProgress(100);
      return JSON.parse(result.text || "{}");
    }
    if (result.status === 308) {
      // Resume Incomplete: trust Drive's Range header for the next offset.
      const m = /bytes=0-(\d+)/.exec(result.range || "");
      offset = m ? Number(m[1]) + 1 : end;
      continue;
    }
    let msg = "";
    try { msg = JSON.parse(result.text)?.error?.message || ""; } catch {}
    throw new Error(msg ? `الرفع لدرايف فشل: ${msg}`
      : `الرفع لدرايف فشل (${result.status})`);
  }
  throw new Error("الرفع لدرايف ما اكتملش — حاول تاني");
}

/* Google Picker: browse the account's Drive or upload inside Picker. */
async function pickFromDrive(mimeTypes) {
  if (!pickerConfigured()) throw new Error(setupMsg());
  const token = await getAccessToken();
  await loadScript("https://apis.google.com/js/api.js");
  await new Promise((resolve, reject) =>
    window.gapi.load("picker", { callback: resolve, onerror: reject }));
  return new Promise((resolve) => {
    const docsView = new window.google.picker.DocsView()
      .setIncludeFolders(false)
      .setSelectFolderEnabled(false);
    if (mimeTypes) docsView.setMimeTypes(mimeTypes);
    const uploadView = new window.google.picker.DocsUploadView()
      .setIncludeFolders(true);
    const builder = new window.google.picker.PickerBuilder()
      .setOAuthToken(token)
      .setDeveloperKey(cfg.apiKey.trim())
      .addView(uploadView)
      .addView(docsView)
      .setTitle("اختر ملفًا من جوجل درايف أو ارفع ملفًا جديدًا")
      .setCallback((data) => {
        if (data.action === window.google.picker.Action.PICKED && data.docs?.[0]) {
          const d = data.docs[0];
          resolve({ id: d.id, name: d.name || "", mimeType: d.mimeType || "",
            webViewLink: d.url || driveViewUrl(d.id) });
        } else if (data.action === window.google.picker.Action.CANCEL) {
          resolve(null);
        }
      });
    if ((cfg.appId || "").trim()) builder.setAppId(cfg.appId.trim());
    if ((cfg.folderId || "").trim()) uploadView.setParent(cfg.folderId.trim());
    builder.build().setVisible(true);
  });
}

function fillDriveResult(btn, file, shared) {
  const input = document.getElementById(btn.dataset.driveTarget || "");
  if (input) {
    input.value = file.webViewLink || driveViewUrl(file.id);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
  const titleInput = document.getElementById(btn.dataset.titleTarget || "");
  if (titleInput && !titleInput.value.trim() && file.name) {
    titleInput.value = file.name.replace(/\.[^.]+$/, "");
  }
  const status = document.getElementById(btn.dataset.statusTarget || "");
  if (status) {
    status.textContent = shared
      ? `✅ «${file.name || "الملف"}» بقى على درايف ومشارك «أي شخص لديه الرابط» — اللينك اتملى لوحده، راجع العنوان واضغط نشر.`
      : `⚠️ «${file.name || "الملف"}» اتربط، بس مقدرناش نظبط المشاركة تلقائيًا — افتحه على درايف وشاركه «أي شخص لديه الرابط» عشان يشتغل عند الطلاب.`;
  }
  toastFn(shared
    ? "تم الرفع على درايف واللينك اتملى لوحده"
    : "اتربط الملف — ظبط مشاركته «أي شخص لديه الرابط» على درايف");
}

/**
 * Bind every [data-drive-upload] / [data-drive-pick] button on the page.
 * Button dataset: driveTarget (link input id), titleTarget (optional),
 * statusTarget (optional), accept (file picker accept), mimeTypes
 * (Picker filter), progressPrefix (existing upload progress box prefix).
 */
export function initDriveUpload({ config, toast, canManageContent, showUpload, getLoginHint }) {
  cfg = config || {};
  if (toast) toastFn = toast;
  if (canManageContent) canManageFn = canManageContent;
  if (showUpload) showUploadFn = showUpload;
  if (getLoginHint) getLoginHintFn = getLoginHint;

  document.querySelectorAll("[data-drive-upload]").forEach((btn) => {
    if (btn.dataset.driveBound) return;
    btn.dataset.driveBound = "1";
    btn.addEventListener("click", () => {
      if (!canManageFn()) { toastFn("الرفع لدرايف للأدمن أو المشرف فقط"); return; }
      if (!driveConfigured()) { toastFn(setupMsg()); return; }
      const picker = document.createElement("input");
      picker.type = "file";
      if (btn.dataset.accept) picker.accept = btn.dataset.accept;
      picker.addEventListener("change", async () => {
        const file = picker.files?.[0];
        if (!file) return;
        btn.disabled = true;
        const prefix = btn.dataset.progressPrefix || "";
        try {
          toastFn("سجّل دخول بحساب جوجل اللي عليه درايف المحاضرات ووافق على الإذن");
          const uploaded = await uploadToDrive(file, (pct) => {
            if (prefix) showUploadFn(prefix, pct, "جاري الرفع على جوجل درايف...");
          });
          const shared = await shareAnyoneReader(uploaded.id);
          fillDriveResult(btn, { ...uploaded, name: uploaded.name || file.name }, shared);
        } catch (err) {
          toastFn(err.message || "تعذر الرفع على درايف");
        } finally { btn.disabled = false; }
      });
      picker.click();
    });
  });

  document.querySelectorAll("[data-drive-pick]").forEach((btn) => {
    if (btn.dataset.driveBound) return;
    btn.dataset.driveBound = "1";
    btn.addEventListener("click", async () => {
      if (!canManageFn()) { toastFn("الاختيار من درايف للأدمن أو المشرف فقط"); return; }
      if (!pickerConfigured()) { toastFn(setupMsg()); return; }
      btn.disabled = true;
      try {
        const picked = await pickFromDrive(btn.dataset.mimeTypes || "");
        if (!picked) return; // admin cancelled Picker
        const shared = await shareAnyoneReader(picked.id);
        fillDriveResult(btn, picked, shared);
      } catch (err) {
        toastFn(err.message || "تعذر فتح جوجل درايف");
      } finally { btn.disabled = false; }
    });
  });
}
