/**
 * GitHub Pages 版のランキングAPI。既存の Leaderboard.gs と同じプロジェクトで使う。
 * 旧ゲームは以前のデプロイを残して利用可能。
 */
function _stationeryApiJson_(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (!params.action || params.action === 'health') {
      return _stationeryApiJson_({ok: true, service: 'stationery-leaderboard', version: 1});
    }
    if (params.action === 'list' &&
        ['levelMax', 'worldClear'].includes(params.milestone)) {
      return _stationeryApiJson_({ok: true, records: getLeaderboardRecords(params.milestone)});
    }
    return _stationeryApiJson_({ok: false, error: 'INVALID_ACTION'});
  } catch (error) {
    console.error(error);
    return _stationeryApiJson_({ok: false, error: 'SERVER_ERROR'});
  }
}

function doPost(e) {
  try {
    const body = e && e.postData && e.postData.contents;
    if (!body || body.length > 8192) {
      return _stationeryApiJson_({ok: false, error: 'INVALID_BODY'});
    }
    const request = JSON.parse(body);
    const record = request && request.record;
    if (!request || request.action !== 'submit' || !record ||
        Number(record.companyLevel) !== 50 ||
        !['levelMax', 'worldClear'].includes(record.milestone) ||
        (record.milestone === 'worldClear' && Number(record.acquisitionCount) < 50)) {
      return _stationeryApiJson_({ok: false, error: 'INVALID_RECORD'});
    }
    const result = submitLeaderboardRecord(record);
    return _stationeryApiJson_({ok: result && result.ok === true});
  } catch (error) {
    console.error(error);
    return _stationeryApiJson_({ok: false, error: 'SERVER_ERROR'});
  }
}
