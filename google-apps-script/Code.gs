/**
 * ==============================================================================
 * 🏆 Best Workshop Voting Web App - Google Apps Script Backend (Code.gs)
 * ==============================================================================
 * Serves as the secure Sheets API gateway for the Next.js voting application.
 *
 * Requirements & Setup:
 * 1. Open Google Sheet > Extensions > Apps Script.
 * 2. Paste this entire file into Code.gs (replacing any existing code).
 * 3. Go to Project Settings (gear icon) > Script Properties > Add script property:
 *    - Property: SCRIPT_SECRET
 *    - Value: [Your chosen secret key, e.g. a strong random password]
 * 4. Click Deploy > New deployment > Select type: Web app:
 *    - Description: Production v1
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web app URL ending in /exec and put it into .env.local as APPS_SCRIPT_URL.
 *
 * Note: All sheets ("workshops", "votes", "settings") are created and formatted
 * automatically on the very first request if they do not exist yet!
 */

var TAB_WORKSHOPS = "workshops";
var TAB_VOTES = "votes";
var TAB_SETTINGS = "settings";

/**
 * Main Web App POST Router
 * Receives JSON payload sent with Content-Type: text/plain
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ status: "error", error: "BAD_REQUEST", message: "Missing request body" }, 400);
    }

    var body;
    try {
      body = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      return jsonResponse({ status: "error", error: "BAD_JSON", message: "Invalid JSON format" }, 400);
    }

    // 1. Verify Secret Key against Script Properties (SCRIPT_SECRET)
    var scriptSecret = PropertiesService.getScriptProperties().getProperty("SCRIPT_SECRET");
    if (!scriptSecret) {
      return jsonResponse({
        status: "error",
        error: "CONFIG_ERROR",
        message: "SCRIPT_SECRET is missing in Script Properties. Add it in Apps Script > Project Settings > Script Properties."
      }, 500);
    }

    if (!body.secret || body.secret !== scriptSecret) {
      return jsonResponse({
        status: "error",
        error: "UNAUTHORIZED",
        message: "Invalid secret key. Ensure APPS_SCRIPT_SECRET matches SCRIPT_SECRET in Script Properties."
      }, 401);
    }

    var action = body.action;
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    // 2. Action Routing
    switch (action) {
      case "getWorkshops":
        return handleGetWorkshops(ss);

      case "vote":
        return handleVote(ss, body);

      case "checkVoted":
        return handleCheckVoted(ss, body);

      case "results":
      case "getResults":
        return handleGetResults(ss);

      case "saveWorkshop":
        return handleSaveWorkshop(ss, body);

      case "deleteWorkshop":
        return handleDeleteWorkshop(ss, body);

      case "reorderWorkshops":
        return handleReorderWorkshops(ss, body);

      case "setVotingOpen":
        return handleSetVotingOpen(ss, body);

      case "resetVotes":
        return handleResetVotes(ss);

      case "deleteVotes":
        return handleDeleteVotes(ss, body);

      case "exportVotes":
        return handleExportVotes(ss);

      default:
        return jsonResponse({ status: "error", error: "UNKNOWN_ACTION", message: "Action not supported: " + action }, 400);
    }
  } catch (err) {
    return jsonResponse({
      status: "error",
      error: "SERVER_ERROR",
      message: err.toString(),
      stack: err.stack
    }, 500);
  }
}

/**
 * Handle GET requests for connection health checks
 */
function doGet(e) {
  return jsonResponse({
    status: "ok",
    message: "Google Apps Script Voting Gateway is online.",
    timestamp: new Date().toISOString()
  });
}

// ==============================================================================
// Action Handlers
// ==============================================================================

/**
 * Action: getWorkshops
 * Returns ordered workshops list and voting_open status.
 */
function handleGetWorkshops(ss) {
  var settingsSheet = getOrCreateSettingsSheet(ss);
  var workshopsSheet = getOrCreateWorkshopsSheet(ss);

  var votingOpen = getSettingValue(settingsSheet, "voting_open", "true") === "true";
  var workshops = getWorkshopsList(workshopsSheet);

  return jsonResponse({
    status: "ok",
    voting_open: votingOpen,
    workshops: workshops
  });
}

/**
 * Action: vote
 * Atomically records a vote under ScriptLock with TextFinder duplicate check.
 */
function handleVote(ss, body) {
  var voterId = (body.voter_id || "").trim();
  var workshopId = (body.workshop_id || "").trim();
  var deviceHash = (body.device_hash || "").trim();

  if (!voterId || !workshopId) {
    return jsonResponse({ status: "error", error: "BAD_REQUEST", message: "voter_id and workshop_id are required" }, 400);
  }

  // Acquire lock to prevent race conditions (10 seconds timeout)
  var lock = LockService.getScriptLock();
  try {
    var hasLock = lock.waitLock(10000);
    if (!hasLock) {
      return jsonResponse({ status: "error", error: "LOCK_TIMEOUT", message: "Server is busy processing votes, please retry." }, 503);
    }

    var settingsSheet = getOrCreateSettingsSheet(ss);
    var votingOpen = getSettingValue(settingsSheet, "voting_open", "true") === "true";
    if (!votingOpen) {
      lock.releaseLock();
      return jsonResponse({ status: "closed", message: "Voting is closed." });
    }

    var workshopsSheet = getOrCreateWorkshopsSheet(ss);
    var workshop = findWorkshopById(workshopsSheet, workshopId);
    if (!workshop) {
      lock.releaseLock();
      return jsonResponse({ status: "error", error: "WORKSHOP_NOT_FOUND", message: "Selected workshop not found" }, 404);
    }

    var votesSheet = getOrCreateVotesSheet(ss);
    var lastRow = votesSheet.getLastRow();

    // Check if voter_id already exists in column B using TextFinder
    if (lastRow > 1) {
      var voterColumnRange = votesSheet.getRange(2, 2, lastRow - 1, 1);
      var finder = voterColumnRange.createTextFinder(voterId).matchEntireCell(true);
      var existingCell = finder.findNext();
      if (existingCell) {
        lock.releaseLock();
        return jsonResponse({ status: "already_voted", message: "You have already voted." });
      }
    }

    // Append new vote row: timestamp, voter_id, workshop_id, device_hash
    var timestamp = new Date().toISOString();
    votesSheet.appendRow([timestamp, voterId, workshopId, deviceHash]);

    lock.releaseLock();

    return jsonResponse({
      status: "ok",
      vote: {
        timestamp: timestamp,
        voter_id: voterId,
        workshop_id: workshopId
      },
      workshop: workshop
    });
  } catch (err) {
    try { lock.releaseLock(); } catch (e) {}
    throw err;
  }
}

/**
 * Action: checkVoted
 * Checks whether voter_id already voted and returns the chosen workshop.
 */
function handleCheckVoted(ss, body) {
  var voterId = (body.voter_id || "").trim();
  if (!voterId) {
    return jsonResponse({ status: "ok", has_voted: false });
  }

  var votesSheet = getOrCreateVotesSheet(ss);
  var lastRow = votesSheet.getLastRow();
  if (lastRow <= 1) {
    return jsonResponse({ status: "ok", has_voted: false });
  }

  var voterColumnRange = votesSheet.getRange(2, 2, lastRow - 1, 1);
  var finder = voterColumnRange.createTextFinder(voterId).matchEntireCell(true);
  var cell = finder.findNext();

  if (!cell) {
    return jsonResponse({ status: "ok", has_voted: false });
  }

  var rowIndex = cell.getRow();
  var rowValues = votesSheet.getRange(rowIndex, 1, 1, 4).getValues()[0];
  var timestamp = rowValues[0];
  var workshopId = rowValues[2];

  var workshopsSheet = getOrCreateWorkshopsSheet(ss);
  var workshop = findWorkshopById(workshopsSheet, workshopId);

  return jsonResponse({
    status: "ok",
    has_voted: true,
    workshop: workshop,
    vote: {
      timestamp: timestamp,
      voter_id: voterId,
      workshop_id: workshopId
    }
  });
}

/**
 * Action: results / getResults (Admin Analytics)
 * Aggregates vote counts per workshop, percentages, winner, and flags duplicate device_hashes.
 */
function handleGetResults(ss) {
  var settingsSheet = getOrCreateSettingsSheet(ss);
  var workshopsSheet = getOrCreateWorkshopsSheet(ss);
  var votesSheet = getOrCreateVotesSheet(ss);

  var votingOpen = getSettingValue(settingsSheet, "voting_open", "true") === "true";
  var clubName = getSettingValue(settingsSheet, "club_name", "Elite Code");
  var eventName = getSettingValue(settingsSheet, "event_name", "معرض الورش التقنية - تصويت أفضل ورشة");

  var workshops = getWorkshopsList(workshopsSheet);
  var lastVoteRow = votesSheet.getLastRow();

  var voteCounts = {};
  var totalVotes = 0;
  var deviceHashGroups = {}; // hash -> Array of vote details

  for (var i = 0; i < workshops.length; i++) {
    voteCounts[workshops[i].id] = 0;
  }

  if (lastVoteRow > 1) {
    var voteData = votesSheet.getRange(2, 1, lastVoteRow - 1, 4).getValues();
    totalVotes = voteData.length;

    for (var j = 0; j < voteData.length; j++) {
      var vTimestamp = voteData[j][0];
      var vVoterId = voteData[j][1];
      var vWorkshopId = voteData[j][2];
      var vDeviceHash = voteData[j][3];

      if (voteCounts.hasOwnProperty(vWorkshopId)) {
        voteCounts[vWorkshopId]++;
      } else {
        voteCounts[vWorkshopId] = 1;
      }

      if (vDeviceHash) {
        if (!deviceHashGroups[vDeviceHash]) {
          deviceHashGroups[vDeviceHash] = [];
        }
        deviceHashGroups[vDeviceHash].push({
          timestamp: vTimestamp,
          voter_id: vVoterId,
          workshop_id: vWorkshopId
        });
      }
    }
  }

  var workshopsWithVotes = [];
  var winner = null;
  var maxVotes = -1;

  for (var k = 0; k < workshops.length; k++) {
    var w = workshops[k];
    var count = voteCounts[w.id] || 0;
    var percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 1000) / 10 : 0;

    var item = {
      id: w.id,
      title: w.title,
      title_en: w.title_en,
      description: w.description,
      presenter: w.presenter,
      image_url: w.image_url,
      icon: w.icon,
      color: w.color,
      position: w.position,
      vote_count: count,
      percentage: percentage
    };

    workshopsWithVotes.push(item);

    if (count > maxVotes && count > 0) {
      maxVotes = count;
      winner = item;
    }
  }

  var suspiciousGroups = [];
  for (var hash in deviceHashGroups) {
    if (deviceHashGroups.hasOwnProperty(hash)) {
      var group = deviceHashGroups[hash];
      if (group.length > 1) {
        var uniqueWorkshopIds = [];
        var titles = [];
        for (var g = 0; g < group.length; g++) {
          var wId = group[g].workshop_id;
          if (uniqueWorkshopIds.indexOf(wId) === -1) {
            uniqueWorkshopIds.push(wId);
            var foundW = findWorkshopInList(workshops, wId);
            titles.push(foundW ? foundW.title : wId);
          }
        }

        suspiciousGroups.push({
          device_hash: hash,
          vote_count: group.length,
          first_seen: group[0].timestamp,
          last_seen: group[group.length - 1].timestamp,
          workshop_ids: uniqueWorkshopIds,
          workshop_titles: titles
        });
      }
    }
  }

  suspiciousGroups.sort(function(a, b) {
    return b.vote_count - a.vote_count;
  });

  return jsonResponse({
    status: "ok",
    stats: {
      totalVotes: totalVotes,
      votingOpen: votingOpen,
      clubName: clubName,
      eventName: eventName,
      workshops: workshopsWithVotes,
      winner: winner,
      suspiciousGroups: suspiciousGroups
    }
  });
}

/**
 * Action: saveWorkshop
 * Adds or updates a workshop.
 */
function handleSaveWorkshop(ss, body) {
  var data = body.workshop;
  if (!data || !data.title) {
    return jsonResponse({ status: "error", error: "BAD_REQUEST", message: "Workshop data with title is required" }, 400);
  }

  var sheet = getOrCreateWorkshopsSheet(ss);
  var lastRow = sheet.getLastRow();

  var isUpdate = false;
  var targetRow = -1;

  if (data.id && lastRow > 1) {
    var idRange = sheet.getRange(2, 1, lastRow - 1, 1);
    var cell = idRange.createTextFinder(data.id).matchEntireCell(true).findNext();
    if (cell) {
      isUpdate = true;
      targetRow = cell.getRow();
    }
  }

  var workshopId = data.id || ("w-" + new Date().getTime());
  var position = data.position ? parseInt(data.position, 10) : lastRow;

  var rowValues = [
    workshopId,
    data.title || "",
    data.title_en || "",
    data.description || "",
    data.presenter || "",
    data.image_url || "",
    data.icon || "Sparkles",
    data.color || "from-brand-600 to-indigo-800",
    position
  ];

  if (isUpdate && targetRow > 1) {
    sheet.getRange(targetRow, 1, 1, 9).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }

  return jsonResponse({
    status: "ok",
    workshop: {
      id: workshopId,
      title: data.title,
      title_en: data.title_en || null,
      description: data.description || null,
      presenter: data.presenter || null,
      image_url: data.image_url || null,
      icon: data.icon || "Sparkles",
      color: data.color || "from-brand-600 to-indigo-800",
      position: position
    }
  });
}

/**
 * Action: deleteWorkshop
 */
function handleDeleteWorkshop(ss, body) {
  var id = body.id;
  if (!id) {
    return jsonResponse({ status: "error", error: "BAD_REQUEST", message: "id is required" }, 400);
  }

  var sheet = getOrCreateWorkshopsSheet(ss);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return jsonResponse({ status: "ok" });
  }

  var idRange = sheet.getRange(2, 1, lastRow - 1, 1);
  var cell = idRange.createTextFinder(id).matchEntireCell(true).findNext();
  if (cell) {
    sheet.deleteRow(cell.getRow());
  }

  return jsonResponse({ status: "ok" });
}

/**
 * Action: reorderWorkshops
 */
function handleReorderWorkshops(ss, body) {
  var orderedIds = body.orderedIds;
  if (!orderedIds || !Array.isArray(orderedIds)) {
    return jsonResponse({ status: "error", error: "BAD_REQUEST", message: "orderedIds array required" }, 400);
  }

  var sheet = getOrCreateWorkshopsSheet(ss);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return jsonResponse({ status: "ok" });
  }

  var data = sheet.getRange(2, 1, lastRow - 1, 9).getValues();

  for (var i = 0; i < data.length; i++) {
    var id = data[i][0];
    var newPos = orderedIds.indexOf(id);
    if (newPos !== -1) {
      data[i][8] = newPos + 1;
    }
  }

  sheet.getRange(2, 1, lastRow - 1, 9).setValues(data);

  return jsonResponse({ status: "ok" });
}

/**
 * Action: setVotingOpen
 */
function handleSetVotingOpen(ss, body) {
  var votingOpen = body.voting_open ? "true" : "false";
  var sheet = getOrCreateSettingsSheet(ss);

  setSettingValue(sheet, "voting_open", votingOpen);

  return jsonResponse({
    status: "ok",
    voting_open: votingOpen === "true"
  });
}

/**
 * Action: resetVotes
 */
function handleResetVotes(ss) {
  var sheet = getOrCreateVotesSheet(ss);
  var lastRow = sheet.getLastRow();

  if (lastRow > 1) {
    sheet.deleteRows(2, lastRow - 1);
  }

  return jsonResponse({
    status: "ok",
    message: "All votes reset successfully."
  });
}

/**
 * Action: deleteVotes
 */
function handleDeleteVotes(ss, body) {
  var sheet = getOrCreateVotesSheet(ss);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return jsonResponse({ status: "ok", deletedCount: 0 });
  }

  var deviceHash = body.device_hash;
  var voterIds = body.voter_ids;

  var data = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
  var rowsToDelete = [];

  for (var i = 0; i < data.length; i++) {
    var rowVoterId = data[i][1];
    var rowDeviceHash = data[i][3];

    var match = false;
    if (deviceHash && rowDeviceHash === deviceHash) {
      match = true;
    } else if (voterIds && Array.isArray(voterIds) && voterIds.indexOf(rowVoterId) !== -1) {
      match = true;
    }

    if (match) {
      rowsToDelete.push(i + 2);
    }
  }

  for (var d = rowsToDelete.length - 1; d >= 0; d--) {
    sheet.deleteRow(rowsToDelete[d]);
  }

  return jsonResponse({
    status: "ok",
    deletedCount: rowsToDelete.length
  });
}

/**
 * Action: exportVotes
 */
function handleExportVotes(ss) {
  var votesSheet = getOrCreateVotesSheet(ss);
  var workshopsSheet = getOrCreateWorkshopsSheet(ss);

  var workshops = getWorkshopsList(workshopsSheet);
  var lastRow = votesSheet.getLastRow();

  var votes = [];
  if (lastRow > 1) {
    var rawData = votesSheet.getRange(2, 1, lastRow - 1, 4).getValues();
    for (var i = 0; i < rawData.length; i++) {
      var wId = rawData[i][2];
      var foundW = findWorkshopInList(workshops, wId);
      votes.push({
        timestamp: rawData[i][0],
        voter_id: rawData[i][1],
        workshop_id: wId,
        workshop_title: foundW ? foundW.title : wId,
        workshop_title_en: foundW ? foundW.title_en : "",
        device_hash: rawData[i][3]
      });
    }
  }

  return jsonResponse({
    status: "ok",
    votes: votes
  });
}

// ==============================================================================
// Auto-Provisioning & Sheet Management Helpers
// ==============================================================================

function jsonResponse(data, statusCode) {
  var output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}

/**
 * Gets or creates the "votes" sheet with headers automatically
 */
function getOrCreateVotesSheet(ss) {
  var sheet = ss.getSheetByName(TAB_VOTES);
  if (!sheet) {
    sheet = ss.insertSheet(TAB_VOTES);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["timestamp", "voter_id", "workshop_id", "device_hash"]);
    styleHeaderRow(sheet, "#0f172a");
  }
  return sheet;
}

/**
 * Gets or creates the "settings" sheet with default keys automatically
 */
function getOrCreateSettingsSheet(ss) {
  var sheet = ss.getSheetByName(TAB_SETTINGS);
  if (!sheet) {
    sheet = ss.insertSheet(TAB_SETTINGS);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["key", "value"]);
    styleHeaderRow(sheet, "#4338ca");
    sheet.appendRow(["voting_open", "true"]);
    sheet.appendRow(["club_name", "Elite Code"]);
    sheet.appendRow(["event_name", "معرض الورش التقنية - تصويت أفضل ورشة"]);
  }
  return sheet;
}

/**
 * Gets or creates the "workshops" sheet with seed data automatically
 */
function getOrCreateWorkshopsSheet(ss) {
  var sheet = ss.getSheetByName(TAB_WORKSHOPS);
  if (!sheet) {
    sheet = ss.insertSheet(TAB_WORKSHOPS);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["id", "title", "title_en", "description", "presenter", "image_url", "icon", "color", "position"]);
    styleHeaderRow(sheet, "#6a01fc");

    var seedWorkshops = [
      ["w-1", "ورشة الاستقبال", "Reception Workshop", "إدارة استقبال الضيوف وتنظيم الدخول والتسجيل وتقديم الإرشادات العامة لمعرض الورش.", "", "", "Users", "from-emerald-500 to-teal-700", 1],
      ["w-2", "ورشة التصميم والمونتاج", "Design & Video Editing Workshop", "صناعة الهوية البصرية، التصميم الجرافيكي، والمونتاج الإبداعي للوسائط الرقمية.", "", "", "Palette", "from-pink-500 to-rose-700", 2],
      ["w-3", "ورشة الأمن السيبراني", "Cybersecurity Workshop", "مبادئ حماية الأنظمة واكتشاف الثغرات الرقمية وممارسات التشفير والدفاع السيبراني.", "", "", "ShieldCheck", "from-red-500 to-amber-700", 3],
      ["w-4", "ورشة الألعاب - Game Zone", "Games Workshop - Game Zone", "تطوير وتصميم الألعاب التفاعلية وتجارب التحدي والترفيه الرقمي.", "", "", "Gamepad2", "from-amber-500 to-orange-700", 4],
      ["w-5", "ورشة تطوير الويب", "Web Development Workshop", "بناء مواقع وتطبيقات ويب سحابية عصرية وسريعة باستخدام أحدث تقنيات الويب.", "", "", "Globe", "from-cyan-500 to-blue-700", 5],
      ["w-6", "ورشة الذكاء الاصطناعي", "Artificial Intelligence Workshop", "تطبيقات الذكاء الاصطناعي التوليدي، معالجة اللغات الطبيعية ونماذج التعلم الآلي الحديثة.", "", "", "Sparkles", "from-purple-600 to-indigo-800", 6],
      ["w-7", "ورشة تطوير تطبيقات الهاتف", "Mobile App Development Workshop", "برمجة وتصميم تطبيقات الهواتف الذكية متعددة المنصات وتجربة المستخدم الحديثة.", "", "", "Smartphone", "from-blue-600 to-violet-800", 7]
    ];

    for (var i = 0; i < seedWorkshops.length; i++) {
      sheet.appendRow(seedWorkshops[i]);
    }
  }
  return sheet;
}

function getSettingValue(sheet, key, defaultValue) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return defaultValue;

  var range = sheet.getRange(2, 1, lastRow - 1, 2);
  var values = range.getValues();
  for (var i = 0; i < values.length; i++) {
    if (values[i][0] === key) {
      return String(values[i][1]);
    }
  }
  return defaultValue;
}

function setSettingValue(sheet, key, value) {
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var range = sheet.getRange(2, 1, lastRow - 1, 2);
    var values = range.getValues();
    for (var i = 0; i < values.length; i++) {
      if (values[i][0] === key) {
        sheet.getRange(i + 2, 2).setValue(String(value));
        return;
      }
    }
  }
  sheet.appendRow([key, String(value)]);
}

function getWorkshopsList(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  var data = sheet.getRange(2, 1, lastRow - 1, 9).getValues();
  var list = [];

  for (var i = 0; i < data.length; i++) {
    var row = data[i];
    if (row[0]) {
      list.push({
        id: String(row[0]),
        title: String(row[1] || ""),
        title_en: row[2] ? String(row[2]) : null,
        description: row[3] ? String(row[3]) : null,
        presenter: row[4] ? String(row[4]) : null,
        image_url: row[5] ? String(row[5]) : null,
        icon: row[6] ? String(row[6]) : "Sparkles",
        color: row[7] ? String(row[7]) : "from-brand-600 to-indigo-800",
        position: row[8] ? parseInt(row[8], 10) : (i + 1)
      });
    }
  }

  list.sort(function(a, b) {
    return a.position - b.position;
  });

  return list;
}

function findWorkshopById(sheet, id) {
  var workshops = getWorkshopsList(sheet);
  return findWorkshopInList(workshops, id);
}

function findWorkshopInList(list, id) {
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) return list[i];
  }
  return null;
}

function styleHeaderRow(sheet, bgColor) {
  var range = sheet.getRange(1, 1, 1, sheet.getLastColumn());
  range.setBackground(bgColor);
  range.setFontColor("#ffffff");
  range.setFontWeight("bold");
  sheet.setFrozenRows(1);
}

/**
 * Optional manual setup function you can run from Apps Script menu
 */
function initialSetup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  getOrCreateWorkshopsSheet(ss);
  getOrCreateVotesSheet(ss);
  getOrCreateSettingsSheet(ss);
  Logger.log("Initial setup finished successfully!");
}
