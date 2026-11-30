/**
 * Voting Gateway API — Google Apps Script Web App
 * 1. Paste into Code.gs, run initialSetup once.
 * 2. Project Settings > Script Properties: SCRIPT_SECRET = <your secret>
 * 3. Deploy as Web App (Execute as: Me, Access: Anyone). Use the /exec URL as APPS_SCRIPT_URL.
 */

function initialSetup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var defs = {
    workshops: ["id", "title_ar", "title_en", "description", "presenter", "icon", "order"],
    votes: ["timestamp", "voter_id", "workshop_id", "device_hash"],
    settings: ["key", "value"],
  };
  Object.keys(defs).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(defs[name]);
      sh.getRange(1, 1, 1, defs[name].length).setFontWeight("bold").setBackground("#6a01fc").setFontColor("#ffffff");
      sh.setFrozenRows(1);
    }
  });
  var ws = ss.getSheetByName("workshops");
  if (ws.getLastRow() === 1) {
    var seed = [
      ["ws1", "الذكاء الاصطناعي", "Artificial Intelligence", "", "", "🤖", 1],
      ["ws2", "تطوير الويب", "Web Development", "", "", "🌐", 2],
      ["ws3", "الأمن السيبراني", "Cybersecurity", "", "", "🛡️", 3],
      ["ws4", "تطوير تطبيقات الجوال", "Mobile Development", "", "", "📱", 4],
      ["ws5", "علم البيانات", "Data Science", "", "", "📊", 5],
      ["ws6", "تصميم الألعاب", "Game Development", "", "", "🎮", 6],
      ["ws7", "إنترنت الأشياء", "Internet of Things", "", "", "🔌", 7],
    ];
    ws.getRange(2, 1, seed.length, seed[0].length).setValues(seed);
  }
  var st = ss.getSheetByName("settings");
  if (st.getLastRow() === 1) st.appendRow(["voting_open", "true"]);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return json_({ ok: false, error: "FORBIDDEN" });
}

function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "BAD_REQUEST" }); }
  var secret = PropertiesService.getScriptProperties().getProperty("SCRIPT_SECRET");
  if (!secret || body.secret !== secret) return json_({ ok: false, error: "UNAUTHORIZED" });

  try {
    switch (body.action) {
      case "status": return json_(status_(body.voter_id));
      case "vote": return json_(vote_(body));
      case "stats": return json_(stats_());
      case "setVotingOpen": setSetting_("voting_open", body.voting_open ? "true" : "false"); return json_({ ok: true });
      default: return json_({ ok: false, error: "UNKNOWN_ACTION" });
    }
  } catch (err) {
    return json_({ ok: false, error: "SERVER_ERROR", message: String(err) });
  }
}

function sheet_(name) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name); }

function workshops_() {
  var values = sheet_("workshops").getDataRange().getValues();
  var head = values.shift();
  return values.filter(function (r) { return r[0]; }).map(function (r) {
    var o = {};
    head.forEach(function (h, i) { o[h] = r[i]; });
    o.id = String(o.id);
    return o;
  }).sort(function (a, b) { return Number(a.order) - Number(b.order); });
}

function getSetting_(key) {
  var values = sheet_("settings").getDataRange().getValues();
  for (var i = 1; i < values.length; i++) if (values[i][0] === key) return String(values[i][1]);
  return null;
}

function setSetting_(key, value) {
  var sh = sheet_("settings");
  var values = sh.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (values[i][0] === key) { sh.getRange(i + 1, 2).setValue(value); return; }
  }
  sh.appendRow([key, value]);
}

function findVote_(voterId) {
  if (!voterId) return null;
  var sh = sheet_("votes");
  if (sh.getLastRow() < 2) return null;
  var cell = sh.getRange(2, 2, sh.getLastRow() - 1, 1).createTextFinder(String(voterId)).matchEntireCell(true).findNext();
  if (!cell) return null;
  return String(sh.getRange(cell.getRow(), 3).getValue());
}

function status_(voterId) {
  return {
    ok: true,
    workshops: workshops_(),
    voting_open: getSetting_("voting_open") !== "false",
    voted_workshop: findVote_(voterId),
  };
}

function vote_(body) {
  if (!body.voter_id || !body.workshop_id) return { ok: false, error: "BAD_REQUEST" };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (getSetting_("voting_open") === "false") return { ok: false, error: "VOTING_CLOSED" };
    var exists = workshops_().some(function (w) { return w.id === String(body.workshop_id); });
    if (!exists) return { ok: false, error: "INVALID_WORKSHOP" };
    if (findVote_(body.voter_id)) return { ok: false, error: "ALREADY_VOTED" };
    sheet_("votes").appendRow([new Date(), String(body.voter_id), String(body.workshop_id), String(body.device_hash || "")]);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function stats_() {
  var counts = {};
  var sh = sheet_("votes");
  var total = 0;
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 3, sh.getLastRow() - 1, 1).getValues().forEach(function (r) {
      var id = String(r[0]);
      counts[id] = (counts[id] || 0) + 1;
      total++;
    });
  }
  return {
    ok: true,
    total_votes: total,
    voting_open: getSetting_("voting_open") !== "false",
    results: workshops_().map(function (w) {
      return { id: w.id, title_ar: w.title_ar, title_en: w.title_en, presenter: w.presenter, icon: w.icon, votes: counts[w.id] || 0 };
    }),
  };
}
