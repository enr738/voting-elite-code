import fs from "fs";
import path from "path";

// Load .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  }
}

async function run() {
  const url = (process.env.APPS_SCRIPT_URL || "").trim();
  const secret = (process.env.APPS_SCRIPT_SECRET || "").trim();

  console.log("\n========================================================");
  console.log("🔍 Testing Google Sheets & Apps Script Connection...");
  console.log("========================================================\n");

  if (!url) {
    console.log("❌ DIAGNOSIS: wrong URL (APPS_SCRIPT_URL is missing or empty in .env.local)");
    console.log("👉 Action: In Apps Script, click Deploy > New deployment > Web app.");
    console.log("   Set 'Who has access: Anyone', copy the Web app URL ending in /exec, and add it to .env.local as APPS_SCRIPT_URL.\n");
    process.exitCode = 1;
    return;
  }

  if (!url.startsWith("https://script.google.com/macros/s/") || !url.endsWith("/exec")) {
    console.log("❌ DIAGNOSIS: wrong URL (Invalid URL format)");
    console.log(`Current URL: ${url}`);
    console.log("👉 Action: The Web App URL must begin with 'https://script.google.com/macros/s/' and end with '/exec'.\n");
    process.exitCode = 1;
    return;
  }

  if (!secret) {
    console.log("❌ DIAGNOSIS: \"unauthorized\" (APPS_SCRIPT_SECRET is missing in .env.local)");
    console.log("👉 Action: Define APPS_SCRIPT_SECRET in your .env.local file matching the SCRIPT_SECRET in Script Properties.\n");
    process.exitCode = 1;
    return;
  }

  const payload = JSON.stringify({
    secret: secret,
    action: "getResults",
  });

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
        Accept: "application/json",
      },
      body: payload,
      redirect: "follow",
    });

    const finalUrl = res.url || "";
    const rawText = await res.text();

    // 1. Check if blocked by Google Authentication (Access not set to Anyone)
    const isGoogleAuthBlocked =
      finalUrl.includes("accounts.google.com") ||
      rawText.includes("accounts.google.com") ||
      rawText.includes("ServiceLogin") ||
      rawText.includes("Sign in - Google Accounts") ||
      rawText.includes("Connexion - Comptes Google") ||
      (res.status === 401 && rawText.includes("<!DOCTYPE html>")) ||
      res.status === 403;

    if (isGoogleAuthBlocked) {
      console.log("❌ DIAGNOSIS: The script is not deployed with access set to 'Anyone'");
      console.log("------------------------------------------------------------------");
      console.log("💡 سبب المشكلة بالتحديد:");
      console.log("الرابط صحيح، لكنك قمت بنشره مع خيار وصول مقيد (Only myself أو حساب Google فقط).");
      console.log("خادم Google يرفض طلبات Next.js لأنها تأتي بدون تسجيل دخول إلى حساب Google.");
      console.log("\n👉 الحل الدقيق بضغطة زر:");
      console.log("1. في محرر Apps Script، اضغط على زر Deploy (نشر) الأزرق > Manage deployments (إدارة عمليات النشر).");
      console.log("2. اضغط على أيقونة القلم ✏️ (تعديل).");
      console.log("3. في خانة 'Who has access' (من يملك حق الوصول)، غيّر الخيار إلى: 'Anyone' (أي شخص).");
      console.log("4. في خانة 'Version' (الإصدار)، اختر: 'New version' (إصدار جديد).");
      console.log("5. اضغط Deploy (نشر).\n");
      process.exitCode = 1;
      return;
    }

    // 2. Check for 404 / Page not found / Wrong URL
    const isNotFound =
      res.status === 404 ||
      (rawText.includes("Page introuvable") && res.status !== 401) ||
      rawText.includes("Sorry, the file you have requested does not exist") ||
      rawText.includes("File not found");

    if (isNotFound) {
      console.log("❌ DIAGNOSIS: wrong URL");
      console.log("👉 Action: The deployment URL was not found on Google servers (returned 404 / Page not found).");
      console.log("   Open your Apps Script project, click Deploy > New deployment > Web app, and copy the new /exec URL.\n");
      process.exitCode = 1;
      return;
    }

    // 3. Parse JSON response
    let json;
    try {
      json = JSON.parse(rawText);
    } catch {
      console.log("❌ DIAGNOSIS: wrong URL (Server returned HTML instead of JSON)");
      console.log("👉 Action: Verify that you copied the 'Web app URL' (ending in /exec), not the Library or editor URL.\n");
      process.exitCode = 1;
      return;
    }

    // 4. Check for CONFIG_ERROR (SCRIPT_SECRET missing in Script Properties)
    if (json.error === "CONFIG_ERROR") {
      console.log("❌ DIAGNOSIS: CONFIG_ERROR (SCRIPT_SECRET missing in Script Properties)");
      console.log("👉 Action: In Apps Script, click the gear icon ⚙️ (Project Settings).");
      console.log("   Scroll down to 'Script Properties', click 'Add script property':");
      console.log("   - Property: SCRIPT_SECRET");
      console.log("   - Value: [Your secret token from .env.local]");
      console.log("   Click 'Save script properties'.\n");
      process.exitCode = 1;
      return;
    }

    // 5. Check for unauthorized (Secret mismatch)
    if (json.error === "UNAUTHORIZED" || res.status === 401) {
      console.log("❌ DIAGNOSIS: \"unauthorized\" (Secret mismatch)");
      console.log("👉 Action: The secret sent from APPS_SCRIPT_SECRET does not match SCRIPT_SECRET in Script Properties.");
      console.log("   Ensure both values match identically.\n");
      process.exitCode = 1;
      return;
    }

    // 6. Check for success (OK)
    if (json.status === "ok") {
      console.log("✅ DIAGNOSIS: OK");
      console.log("--------------------------------------------------------");
      console.log("🎉 Successfully connected to Google Sheet via Apps Script!");
      if (json.stats) {
        console.log(`📊 Total recorded votes: ${json.stats.totalVotes ?? 0}`);
        console.log(`🏷️  Voting open status:   ${json.stats.votingOpen ? "Open" : "Closed"}`);
        console.log(`🏢 Active workshops:     ${json.stats.workshops?.length ?? 0}`);
      }
      console.log("--------------------------------------------------------\n");
      process.exitCode = 0;
      return;
    }

    // 7. Generic error
    console.log(`❌ DIAGNOSIS: Error from gateway: ${json.message || json.error}`);
    process.exitCode = 1;
    return;
  } catch (err) {
    console.log("❌ DIAGNOSIS: Network Error");
    console.log(`Detail: ${err.message}`);
    console.log("👉 Action: Verify your internet connection and check that APPS_SCRIPT_URL is reachable.\n");
    process.exitCode = 1;
    return;
  }
}

run();
