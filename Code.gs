/**
 * DSP REQUEST KONSUMSI V24 — Google Apps Script Backend
 * Spreadsheet: 1jCGXEnCjU0sr5tqM7LuJAQm0uwU_nkaxDfkxZdN3ceE
 * Timezone: Asia/Makassar
 *
 * IMPORTANT:
 * - Jalankan setupDatabase() satu kali dari editor sebelum deploy.
 * - Deploy sebagai Web App, Execute as: Me.
 * - API memakai POST text/plain berisi JSON agar pemanggilan browser lebih sederhana.
 * - Tanpa login/PIN, departmentId hanya penanda pilihan, bukan autentikasi identitas.
 */

const CONFIG = {
  SPREADSHEET_ID: '1jCGXEnCjU0sr5tqM7LuJAQm0uwU_nkaxDfkxZdN3ceE',
  TIMEZONE: 'Asia/Makassar',
  PDF_FOLDER_NAME: 'DSP REQUEST KONSUMSI V24 - ARSIP PDF',
  SHEETS: {
    DEPARTMENTS: 'MASTER_DEPARTEMEN',
    SUBMISSIONS: 'PENGAJUAN',
    DETAILS: 'DETAIL_PENGAJUAN_VERSI',
    REVISIONS: 'RIWAYAT_REVISI',
    PDF: 'ARSIP_PDF',
    ORDERS: 'PESANAN_VENDOR_V24',
    ORDER_DETAILS: 'DETAIL_PESANAN_VENDOR_V24',
    DISTRIBUTION: 'DISTRIBUSI_KONSUMSI',
    LOG: 'LOG_AKTIVITAS',
    ALLOCATION: 'MASTER_ALOKASI_WAKTU'
  }
};

const HEADERS = {
  PENGAJUAN: ['submission_id','department_id','nama_departemen','tanggal_konsumsi','tanggal_dibuat','dibuat_oleh','status_pengajuan','current_version_no','current_revision_id','catatan_departemen','status_pesanan_ga','created_at','updated_at'],
  DETAIL_PENGAJUAN_VERSI: ['detail_id','submission_id','revision_id','version_no','nama_jabatan','periode_makan','jumlah_kotak','jumlah_bungkus','total_porsi','urutan_baris','catatan','created_at'],
  RIWAYAT_REVISI: ['revision_id','submission_id','version_no','jenis_versi','status_revisi','alasan_revisi','diajukan_oleh','diajukan_pada','diputuskan_oleh','diputuskan_pada','catatan_persetujuan','snapshot_json'],
  ARSIP_PDF: ['pdf_id','submission_id','revision_id','version_no','jenis_dokumen','nama_file','drive_file_id','drive_url','dibuat_pada','dibuat_oleh','is_latest'],
  PESANAN_VENDOR_V24: ['order_id','tanggal_pesanan','tanggal_konsumsi','vendor_id','nama_vendor','status_pesanan','dibuat_oleh_ga','difinalkan_pada','catatan','total_kotak','total_bungkus','total_porsi'],
  DETAIL_PESANAN_VENDOR_V24: ['order_detail_id','order_id','kelompok_alokasi','departemen_sumber','periode_makan','jumlah_kotak','jumlah_bungkus','total_porsi','catatan'],
  DISTRIBUSI_KONSUMSI: ['distribution_id','order_id','submission_id','department_id','nama_departemen','tanggal_distribusi','periode_makan','jumlah_kotak','jumlah_bungkus','total_porsi','diterima_oleh','waktu_serah_terima','catatan'],
  LOG_AKTIVITAS: ['log_id','timestamp_wita','actor','actor_role','action','entity_type','entity_id','description','metadata_json']
};

function getDb_() {
  return SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
}

function now_() {
  return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, "yyyy-MM-dd'T'HH:mm:ss");
}

function id_(prefix) {
  return prefix + '-' + Utilities.getUuid().replace(/-/g, '').substring(0, 12).toUpperCase();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function sheet_(name) {
  const sh = getDb_().getSheetByName(name);
  if (!sh) throw new Error('Sheet tidak ditemukan: ' + name);
  return sh;
}

function rowsAsObjects_(sheetName) {
  const sh = sheet_(sheetName);
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(String);
  return values.slice(1).filter(r => r.some(v => v !== '' && v !== null))
    .map(r => {
      const o = {};
      headers.forEach((h, i) => o[h] = r[i]);
      return o;
    });
}

function appendObject_(sheetName, obj) {
  const sh = sheet_(sheetName);
  const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  sh.appendRow(headers.map(h => obj[h] !== undefined ? obj[h] : ''));
}

function ensureHeaders_(sheetName, headers) {
  const sh = getDb_().getSheetByName(sheetName);
  if (!sh) throw new Error('Tab wajib belum ada: ' + sheetName);
  const current = sh.getRange(1, 1, 1, Math.max(headers.length, sh.getLastColumn())).getValues()[0];
  const actual = current.slice(0, headers.length).map(v => String(v || ''));
  if (actual.join('|') !== headers.join('|')) {
    throw new Error('Header tab ' + sheetName + ' tidak sesuai. Harus: ' + headers.join(', '));
  }
}

function setupDatabase() {
  const db = getDb_();
  Object.keys(HEADERS).forEach(name => ensureHeaders_(name, HEADERS[name]));
  const dept = db.getSheetByName(CONFIG.SHEETS.DEPARTMENTS);
  if (!dept || dept.getLastRow() < 2) throw new Error('MASTER_DEPARTEMEN kosong atau tidak ditemukan.');
  const result = {
    ok: true,
    message: 'Struktur database V24 lolos pemeriksaan.',
    spreadsheet: db.getName(),
    spreadsheetUrl: db.getUrl(),
    sheetsChecked: Object.keys(HEADERS).concat([CONFIG.SHEETS.DEPARTMENTS]),
    departmentCount: Math.max(0, dept.getLastRow() - 1),
    checkedAt: now_()
  };
  log_('SYSTEM', 'SYSTEM', 'SETUP_DATABASE', 'SPREADSHEET', CONFIG.SPREADSHEET_ID, result.message, result);
  Logger.log(JSON.stringify(result, null, 2));
  return result;
}

function doGet(e) {
  return json_({ok:true, app:'DSP REQUEST KONSUMSI V24 API', version:'24.0.0', time:now_(),
    actions:['health','departments','getSubmission','getDashboard']});
}

function doPost(e) {
  try {
    const body = e && e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {};
    const action = String(body.action || '');
    let result;
    switch (action) {
      case 'health': result = {ok:true, version:'24.0.0', time:now_()}; break;
      case 'departments': result = getDepartments_(); break;
      case 'submitRequest': result = submitRequest_(body); break;
      case 'getSubmission': result = getSubmission_(body); break;
      case 'createRevision': result = createRevision_(body); break;
      case 'approveRevision': result = approveRevision_(body); break;
      case 'generatePDF': result = generatePdf_(body); break;
      case 'getDashboard': result = getDashboard_(body); break;
      default: throw new Error('Action tidak dikenal: ' + action);
    }
    return json_({ok:true, data:result});
  } catch (err) {
    return json_({ok:false, error:String(err.message || err), stack:err.stack || ''});
  }
}

function getDepartments_() {
  return rowsAsObjects_(CONFIG.SHEETS.DEPARTMENTS)
    .filter(r => String(r.aktif).toUpperCase() !== 'TIDAK')
    .sort((a,b) => Number(a.urutan || 0) - Number(b.urutan || 0));
}

function normalizeItems_(items) {
  if (!Array.isArray(items) || !items.length) throw new Error('Rincian konsumsi minimal satu baris.');
  return items.map((x, i) => {
    const kotak = Number(x.jumlah_kotak || 0);
    const bungkus = Number(x.jumlah_bungkus || 0);
    if (!String(x.nama_jabatan || '').trim()) throw new Error('Nama jabatan wajib pada baris ' + (i+1));
    if (!String(x.periode_makan || '').trim()) throw new Error('Periode makan wajib pada baris ' + (i+1));
    if (!Number.isFinite(kotak) || !Number.isFinite(bungkus) || kotak < 0 || bungkus < 0) {
      throw new Error('Jumlah harus angka nol atau lebih pada baris ' + (i+1));
    }
    return {
      nama_jabatan:String(x.nama_jabatan).trim(),
      periode_makan:String(x.periode_makan).trim(),
      jumlah_kotak:kotak,
      jumlah_bungkus:bungkus,
      total_porsi:kotak + bungkus,
      urutan_baris:i+1,
      catatan:String(x.catatan || '')
    };
  });
}

function findDepartment_(departmentId) {
  const d = getDepartments_().find(x => String(x.department_id) === String(departmentId));
  if (!d) throw new Error('Departemen tidak valid.');
  return d;
}

function saveDetails_(submissionId, revisionId, versionNo, items) {
  const stamp = now_();
  items.forEach(item => appendObject_(CONFIG.SHEETS.DETAILS, {
    detail_id:id_('DTL'), submission_id:submissionId, revision_id:revisionId,
    version_no:versionNo, nama_jabatan:item.nama_jabatan, periode_makan:item.periode_makan,
    jumlah_kotak:item.jumlah_kotak, jumlah_bungkus:item.jumlah_bungkus,
    total_porsi:item.total_porsi, urutan_baris:item.urutan_baris,
    catatan:item.catatan, created_at:stamp
  }));
}

function submitRequest_(body) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const dept = findDepartment_(body.department_id);
    const items = normalizeItems_(body.items);
    const submissionId = id_('SUB');
    const revisionId = id_('REV');
    const stamp = now_();
    appendObject_(CONFIG.SHEETS.SUBMISSIONS, {
      submission_id:submissionId, department_id:dept.department_id,
      nama_departemen:dept.nama_departemen, tanggal_konsumsi:String(body.tanggal_konsumsi || ''),
      tanggal_dibuat:stamp.substring(0,10), dibuat_oleh:String(body.dibuat_oleh || ''),
      status_pengajuan:'Diajukan', current_version_no:0, current_revision_id:revisionId,
      catatan_departemen:String(body.catatan_departemen || ''), status_pesanan_ga:'Belum Difinalkan',
      created_at:stamp, updated_at:stamp
    });
    appendObject_(CONFIG.SHEETS.REVISIONS, {
      revision_id:revisionId, submission_id:submissionId, version_no:0,
      jenis_versi:'ORIGINAL', status_revisi:'Diterapkan', alasan_revisi:'',
      diajukan_oleh:String(body.dibuat_oleh || dept.nama_departemen), diajukan_pada:stamp,
      diputuskan_oleh:'', diputuskan_pada:'', catatan_persetujuan:'', snapshot_json:JSON.stringify(items)
    });
    saveDetails_(submissionId, revisionId, 0, items);
    log_(String(body.dibuat_oleh || dept.nama_departemen), 'DEPARTEMEN', 'SUBMIT_REQUEST', 'PENGAJUAN', submissionId, 'Pengajuan baru dibuat.', {departmentId:dept.department_id, version:0});
    return {submission_id:submissionId, revision_id:revisionId, version_no:0, status:'Diajukan'};
  } finally {
    lock.releaseLock();
  }
}

function getSubmission_(body) {
  const id = String(body.submission_id || '');
  if (!id) throw new Error('submission_id wajib diisi.');
  const sub = rowsAsObjects_(CONFIG.SHEETS.SUBMISSIONS).find(x => String(x.submission_id) === id);
  if (!sub) throw new Error('Pengajuan tidak ditemukan.');
  if (body.department_id && String(body.department_id) !== String(sub.department_id)) throw new Error('Departemen tidak cocok.');
  const revisions = rowsAsObjects_(CONFIG.SHEETS.REVISIONS).filter(x => String(x.submission_id) === id)
    .sort((a,b) => Number(a.version_no)-Number(b.version_no));
  const details = rowsAsObjects_(CONFIG.SHEETS.DETAILS).filter(x => String(x.submission_id) === id);
  const pdfs = rowsAsObjects_(CONFIG.SHEETS.PDF).filter(x => String(x.submission_id) === id);
  return {submission:sub, revisions:revisions, details:details, pdfs:pdfs};
}

function createRevision_(body) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const id = String(body.submission_id || '');
    const deptId = String(body.department_id || '');
    const sh = sheet_(CONFIG.SHEETS.SUBMISSIONS);
    const all = rowsAsObjects_(CONFIG.SHEETS.SUBMISSIONS);
    const sub = all.find(x => String(x.submission_id) === id);
    if (!sub) throw new Error('Pengajuan tidak ditemukan.');
    if (String(sub.department_id) !== deptId) throw new Error('Tidak boleh merevisi pengajuan departemen lain.');
    const items = normalizeItems_(body.items);
    const nextVersion = Number(sub.current_version_no || 0) + 1;
    const revisionId = id_('REV');
    const stamp = now_();
    const finalized = String(sub.status_pesanan_ga).toLowerCase() === 'final';
    const status = finalized ? 'Menunggu Persetujuan' : 'Diterapkan';
    appendObject_(CONFIG.SHEETS.REVISIONS, {
      revision_id:revisionId, submission_id:id, version_no:nextVersion,
      jenis_versi:'REVISI', status_revisi:status,
      alasan_revisi:String(body.alasan_revisi || ''),
      diajukan_oleh:String(body.diajukan_oleh || sub.nama_departemen), diajukan_pada:stamp,
      diputuskan_oleh:finalized ? '' : 'SYSTEM', diputuskan_pada:finalized ? '' : stamp,
      catatan_persetujuan:finalized ? 'Menunggu persetujuan GA karena pesanan sudah final.' : 'Diterapkan otomatis sebelum pesanan difinalkan.',
      snapshot_json:JSON.stringify(items)
    });
    saveDetails_(id, revisionId, nextVersion, items);
    if (!finalized) updateSubmission_(id, {
      current_version_no:nextVersion, current_revision_id:revisionId,
      status_pengajuan:'Diajukan', updated_at:stamp
    });
    log_(String(body.diajukan_oleh || sub.nama_departemen), 'DEPARTEMEN', 'CREATE_REVISION', 'PENGAJUAN', id, 'Revisi ke-' + nextVersion + ' dibuat.', {status:status});
    return {submission_id:id, revision_id:revisionId, version_no:nextVersion, status_revisi:status,
      note:finalized ? 'Revisi menunggu persetujuan GA.' : 'Revisi diterapkan sebagai versi terbaru.'};
  } finally {
    lock.releaseLock();
  }
}

function approveRevision_(body) {
  const revisionId = String(body.revision_id || '');
  const decision = String(body.decision || '').toUpperCase();
  if (!['APPROVE','REJECT'].includes(decision)) throw new Error('decision harus APPROVE atau REJECT.');
  const revisions = rowsAsObjects_(CONFIG.SHEETS.REVISIONS);
  const rev = revisions.find(x => String(x.revision_id) === revisionId);
  if (!rev) throw new Error('Revisi tidak ditemukan.');
  if (String(rev.status_revisi) !== 'Menunggu Persetujuan') throw new Error('Revisi ini tidak sedang menunggu persetujuan.');
  const status = decision === 'APPROVE' ? 'Disetujui' : 'Ditolak';
  updateRowByKey_(CONFIG.SHEETS.REVISIONS, 'revision_id', revisionId, {
    status_revisi:status, diputuskan_oleh:String(body.diputuskan_oleh || 'GA'),
    diputuskan_pada:now_(), catatan_persetujuan:String(body.catatan_persetujuan || '')
  });
  if (decision === 'APPROVE') {
    updateSubmission_(String(rev.submission_id), {
      current_version_no:Number(rev.version_no), current_revision_id:revisionId,
      status_pengajuan:'Diajukan', status_pesanan_ga:'Revisi Menunggu Persetujuan', updated_at:now_()
    });
  }
  log_(String(body.diputuskan_oleh || 'GA'), 'GA', 'DECIDE_REVISION', 'REVISION', revisionId, 'Keputusan revisi: ' + status, {});
  return {revision_id:revisionId, status_revisi:status};
}

function updateSubmission_(id, changes) {
  updateRowByKey_(CONFIG.SHEETS.SUBMISSIONS, 'submission_id', id, changes);
}

function updateRowByKey_(sheetName, key, keyValue, changes) {
  const sh = sheet_(sheetName);
  const values = sh.getDataRange().getValues();
  if (values.length < 2) throw new Error('Data tidak ditemukan pada ' + sheetName);
  const headers = values[0].map(String);
  const keyCol = headers.indexOf(key);
  if (keyCol < 0) throw new Error('Kolom kunci tidak ditemukan: ' + key);
  for (let r=1; r<values.length; r++) {
    if (String(values[r][keyCol]) === String(keyValue)) {
      Object.keys(changes).forEach(k => {
        const c = headers.indexOf(k);
        if (c >= 0) sh.getRange(r+1,c+1).setValue(changes[k]);
      });
      return;
    }
  }
  throw new Error('Record tidak ditemukan: ' + keyValue);
}

function generatePdf_(body) {
  const submissionId = String(body.submission_id || '');
  const versionNo = Number(body.version_no);
  const sub = rowsAsObjects_(CONFIG.SHEETS.SUBMISSIONS).find(x => String(x.submission_id) === submissionId);
  if (!sub) throw new Error('Pengajuan tidak ditemukan.');
  const rev = rowsAsObjects_(CONFIG.SHEETS.REVISIONS).find(x => String(x.submission_id) === submissionId && Number(x.version_no) === versionNo);
  if (!rev) throw new Error('Versi pengajuan tidak ditemukan.');
  if (String(rev.status_revisi) === 'Menunggu Persetujuan') throw new Error('PDF revisi belum boleh diterbitkan sebelum disetujui GA.');
  const items = JSON.parse(String(rev.snapshot_json || '[]'));
  const html = buildPdfHtml_(sub, versionNo, items);
  const blob = HtmlService.createHtmlOutput(html).getBlob().setName('DSP_' + sub.nama_departemen + '_' + submissionId + '_V' + versionNo + '.pdf').getAs(MimeType.PDF);
  const folder = getPdfFolder_();
  const file = folder.createFile(blob);
  rowsAsObjects_(CONFIG.SHEETS.PDF).filter(x => String(x.submission_id) === submissionId && String(x.is_latest).toUpperCase() === 'TRUE')
    .forEach(x => updateRowByKey_(CONFIG.SHEETS.PDF, 'pdf_id', x.pdf_id, {is_latest:false}));
  appendObject_(CONFIG.SHEETS.PDF, {
    pdf_id:id_('PDF'), submission_id:submissionId, revision_id:rev.revision_id,
    version_no:versionNo, jenis_dokumen:versionNo === 0 ? 'ORIGINAL' : 'REVISI',
    nama_file:file.getName(), drive_file_id:file.getId(), drive_url:file.getUrl(),
    dibuat_pada:now_(), dibuat_oleh:String(body.dibuat_oleh || 'SYSTEM'), is_latest:true
  });
  log_(String(body.dibuat_oleh || 'SYSTEM'), 'SYSTEM', 'GENERATE_PDF', 'PENGAJUAN', submissionId, 'PDF versi ' + versionNo + ' dibuat.', {fileId:file.getId()});
  return {file_id:file.getId(), file_url:file.getUrl(), file_name:file.getName(), version_no:versionNo};
}

function buildPdfHtml_(sub, versionNo, items) {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const title = versionNo === 0 ? 'PENGAJUAN KONSUMSI' : 'REVISI KE-' + versionNo;
  const rows = items.map((x,i) => '<tr><td>'+(i+1)+'</td><td>'+esc(x.nama_jabatan)+'</td><td>'+esc(x.periode_makan)+'</td><td>'+Number(x.jumlah_kotak||0)+'</td><td>'+Number(x.jumlah_bungkus||0)+'</td><td>'+Number(x.total_porsi||0)+'</td></tr>').join('');
  const totalKotak = items.reduce((a,x)=>a+Number(x.jumlah_kotak||0),0);
  const totalBungkus = items.reduce((a,x)=>a+Number(x.jumlah_bungkus||0),0);
  return '<html><head><meta charset="UTF-8"><style>body{font-family:Arial,sans-serif;color:#17365D;padding:24px}h1{font-size:20px}table{width:100%;border-collapse:collapse;margin-top:18px}th,td{border:1px solid #9aa7b5;padding:7px;font-size:11px}th{background:#17365D;color:white}.rev{color:#b8860b;font-weight:bold;font-size:18px}.meta{margin:8px 0 16px;font-size:12px}.total{font-weight:bold;background:#eef3f8}</style></head><body><h1>PT DUA SAMUDERA PERKASA</h1><div class="rev">'+title+'</div><div class="meta">Departemen: '+esc(sub.nama_departemen)+'<br>Tanggal konsumsi: '+esc(sub.tanggal_konsumsi)+'<br>No. Pengajuan: '+esc(sub.submission_id)+'</div><table><thead><tr><th>No</th><th>Keterangan / Jabatan</th><th>Periode</th><th>Kotak</th><th>Bungkus</th><th>Total</th></tr></thead><tbody>'+rows+'<tr class="total"><td colspan="3">TOTAL</td><td>'+totalKotak+'</td><td>'+totalBungkus+'</td><td>'+(totalKotak+totalBungkus)+'</td></tr></tbody></table></body></html>';
}

function getPdfFolder_() {
  const props = PropertiesService.getScriptProperties();
  const savedId = props.getProperty('DSP_V24_PDF_FOLDER_ID');
  if (savedId) {
    try { return DriveApp.getFolderById(savedId); } catch (e) {}
  }
  const it = DriveApp.getFoldersByName(CONFIG.PDF_FOLDER_NAME);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(CONFIG.PDF_FOLDER_NAME);
  props.setProperty('DSP_V24_PDF_FOLDER_ID', folder.getId());
  return folder;
}

function getDashboard_(body) {
  const date = String(body.tanggal_konsumsi || '');
  const subs = rowsAsObjects_(CONFIG.SHEETS.SUBMISSIONS).filter(x => !date || String(x.tanggal_konsumsi) === date);
  const detail = rowsAsObjects_(CONFIG.SHEETS.DETAILS);
  const result = subs.map(s => {
    const version = Number(s.current_version_no || 0);
    const rows = detail.filter(d => String(d.submission_id) === String(s.submission_id) && Number(d.version_no) === version);
    return {
      submission_id:s.submission_id, department_id:s.department_id, nama_departemen:s.nama_departemen,
      tanggal_konsumsi:s.tanggal_konsumsi, status_pengajuan:s.status_pengajuan,
      version_no:version,
      total_kotak:rows.reduce((a,x)=>a+Number(x.jumlah_kotak||0),0),
      total_bungkus:rows.reduce((a,x)=>a+Number(x.jumlah_bungkus||0),0),
      total_porsi:rows.reduce((a,x)=>a+Number(x.total_porsi||0),0)
    };
  });
  return {tanggal_konsumsi:date || null, jumlah_pengajuan:result.length,
    total_kotak:result.reduce((a,x)=>a+x.total_kotak,0),
    total_bungkus:result.reduce((a,x)=>a+x.total_bungkus,0),
    total_porsi:result.reduce((a,x)=>a+x.total_porsi,0), pengajuan:result};
}

function log_(actor, role, action, entityType, entityId, description, metadata) {
  appendObject_(CONFIG.SHEETS.LOG, {
    log_id:id_('LOG'), timestamp_wita:now_(), actor:actor, actor_role:role,
    action:action, entity_type:entityType, entity_id:entityId,
    description:description, metadata_json:JSON.stringify(metadata || {})
  });
}

/** Manual test: returns a lightweight report without creating transactions. */
function testDatabaseConnection() {
  const db = getDb_();
  const required = Object.keys(HEADERS).concat([CONFIG.SHEETS.DEPARTMENTS]);
  const missing = required.filter(n => !db.getSheetByName(n));
  if (missing.length) throw new Error('Tab belum ada: ' + missing.join(', '));
  const report = {ok:true, spreadsheetName:db.getName(), spreadsheetUrl:db.getUrl(), requiredTabs:required.length, missingTabs:missing};
  Logger.log(JSON.stringify(report, null, 2));
  return report;
}
