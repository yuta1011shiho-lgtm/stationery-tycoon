/**
 * 文房具メーカー経営シミュレーター：共有ランキング用 Apps Script
 *
 * このファイルを既存の Apps Script プロジェクトへ「Leaderboard.gs」として追加してください。
 * 既存の doGet() は変更しません。初回のランキング送信／取得時に保存用スプレッドシートを自動作成します。
 */

const STATIONERY_LEADERBOARD_PROPERTY_KEY = 'STATIONERY_TYCOON_LEADERBOARD_SPREADSHEET_ID';
const STATIONERY_LEADERBOARD_SHEET_NAME = 'ランキング記録';
const STATIONERY_LEADERBOARD_HEADERS = [
  'runId',
  'milestone',
  'companyName',
  'baseCity',
  'companyLevel',
  'playSeconds',
  'totalRevenue',
  'totalExpenses',
  'netProfit',
  'salesCount',
  'acquisitionCount',
  'acquisitionCost',
  'recordedAt'
];

/** ランキング用スプレッドシートを取得。初回のみ自動作成する。 */
function _stationeryGetLeaderboardSheet_() {
  const properties = PropertiesService.getScriptProperties();
  let spreadsheetId = properties.getProperty(STATIONERY_LEADERBOARD_PROPERTY_KEY);
  let spreadsheet;

  if (spreadsheetId) {
    try {
      spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    } catch (error) {
      // 保存先が削除されていた場合は、新しい保存先を作り直す。
      spreadsheetId = '';
    }
  }

  if (!spreadsheetId) {
    spreadsheet = SpreadsheetApp.create('文房具メーカー経営シミュレーター・共有ランキング');
    properties.setProperty(STATIONERY_LEADERBOARD_PROPERTY_KEY, spreadsheet.getId());
  }

  let sheet = spreadsheet.getSheetByName(STATIONERY_LEADERBOARD_SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(STATIONERY_LEADERBOARD_SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, STATIONERY_LEADERBOARD_HEADERS.length)
      .setValues([STATIONERY_LEADERBOARD_HEADERS]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/** クライアントから届いた記録を検証・整形する。 */
function _stationerySanitizeLeaderboardRecord_(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('ランキング記録の形式が正しくありません。');
  }

  const milestone = String(raw.milestone || '');
  if (milestone !== 'levelMax' && milestone !== 'worldClear') {
    throw new Error('不明なランキング種別です。');
  }

  const runId = String(raw.runId || '').trim();
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(runId)) {
    throw new Error('プレイ記録IDが正しくありません。');
  }

  const cleanText = (value, maxLength, fallback) => {
    let cleaned = String(value == null ? fallback : value)
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .trim()
      .slice(0, maxLength) || fallback;
    // Google Sheets の数式として解釈される文字から始まる会社名等を保護する。
    if (/^[=+\-@]/.test(cleaned)) cleaned = "'" + cleaned;
    return cleaned;
  };

  const safeNumber = (value) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return 0;
    return Math.max(0, Math.min(9000000000000000, Math.round(number)));
  };

  return {
    runId: runId,
    milestone: milestone,
    companyName: cleanText(raw.companyName, 40, '名称未設定'),
    baseCity: cleanText(raw.baseCity, 60, '未設定'),
    companyLevel: Math.max(1, Math.min(50, safeNumber(raw.companyLevel) || 1)),
    playSeconds: safeNumber(raw.playSeconds),
    totalRevenue: safeNumber(raw.totalRevenue),
    totalExpenses: safeNumber(raw.totalExpenses),
    netProfit: Number.isFinite(Number(raw.netProfit))
      ? Math.max(-9000000000000000, Math.min(9000000000000000, Math.round(Number(raw.netProfit))))
      : 0,
    salesCount: safeNumber(raw.salesCount),
    acquisitionCount: safeNumber(raw.acquisitionCount),
    acquisitionCost: safeNumber(raw.acquisitionCost),
    recordedAt: new Date().toISOString()
  };
}

/**
 * Lv.50到達／世界統一の記録を共有ランキングへ登録する。
 * 同一 runId・milestone の重複送信は上書きし、二重登録を防止する。
 */
function submitLeaderboardRecord(rawRecord) {
  const record = _stationerySanitizeLeaderboardRecord_(rawRecord);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const sheet = _stationeryGetLeaderboardSheet_();
    const lastRow = sheet.getLastRow();
    let targetRow = -1;

    if (lastRow >= 2) {
      const keyValues = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
      for (let index = 0; index < keyValues.length; index++) {
        if (String(keyValues[index][0]) === record.runId &&
            String(keyValues[index][1]) === record.milestone) {
          targetRow = index + 2;
          break;
        }
      }
    }

    const values = STATIONERY_LEADERBOARD_HEADERS.map(header => record[header]);
    if (targetRow >= 2) {
      sheet.getRange(targetRow, 1, 1, values.length).setValues([values]);
    } else {
      sheet.appendRow(values);
    }

    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/**
 * 初回セットアップ用。Apps Script エディタから一度実行して権限を承認してください。
 * 作成された共有ランキング用スプレッドシートのURLを返します。
 */
function initializeStationeryLeaderboard() {
  const sheet = _stationeryGetLeaderboardSheet_();
  return sheet.getParent().getUrl();
}

/** 指定された達成条件の共有ランキングを返す。 */
function getLeaderboardRecords(milestone) {
  const selectedMilestone = String(milestone || '');
  if (selectedMilestone !== 'levelMax' && selectedMilestone !== 'worldClear') {
    return [];
  }

  const sheet = _stationeryGetLeaderboardSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const rows = sheet.getRange(2, 1, lastRow - 1, STATIONERY_LEADERBOARD_HEADERS.length).getValues();
  return rows
    .filter(row => String(row[1]) === selectedMilestone)
    .slice(-500)
    .map(row => ({
      runId: String(row[0]),
      milestone: String(row[1]),
      companyName: String(row[2]),
      baseCity: String(row[3]),
      companyLevel: Number(row[4]) || 1,
      playSeconds: Number(row[5]) || 0,
      totalRevenue: Number(row[6]) || 0,
      totalExpenses: Number(row[7]) || 0,
      netProfit: Number(row[8]) || 0,
      salesCount: Number(row[9]) || 0,
      acquisitionCount: Number(row[10]) || 0,
      acquisitionCost: Number(row[11]) || 0,
      recordedAt: String(row[12] || '')
    }));
}
