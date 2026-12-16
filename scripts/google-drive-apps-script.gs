/**
 * Google Apps Script — Deploy as Web App inside uyfsr.org@gmail.com (15 GB Free Google Drive)
 *
 * Setup (takes ~60 seconds):
 * 1. Open https://script.google.com while signed in as uyfsr.org@gmail.com
 * 2. Click "New project", paste this entire script, and click Save.
 * 3. Click "Deploy" -> "New deployment" -> Type: "Web app"
 *    - Execute as: "Me (uyfsr.org@gmail.com)"
 *    - Who has access: "Anyone"
 * 4. Click "Deploy", authorize Google Drive access, and copy the Web App URL (https://script.google.com/macros/s/.../exec).
 * 5. Send that URL to connect UYFSR's 15 GB Google Drive storage & database backup.
 */

var ROOT_FOLDER_NAME = 'UYFSR_NYIS_2027_STORAGE';

function getOrCreateFolder(parent, name) {
  var iter = parent.getFoldersByName(name);
  if (iter.hasNext()) return iter.next();
  return parent.createFolder(name);
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var root = getOrCreateFolder(DriveApp.getRootFolder(), ROOT_FOLDER_NAME);

    if (payload.action === 'upload') {
      var folderName = payload.folder || 'submissions';
      var subFolder = getOrCreateFolder(root, folderName);
      var bytes = Utilities.base64Decode(payload.base64);
      var blob = Utilities.newBlob(bytes, payload.mimeType || 'application/octet-stream', payload.fileName);

      // Overwrite existing file with same name if present
      var existing = subFolder.getFilesByName(payload.fileName);
      while (existing.hasNext()) {
        existing.next().setTrashed(true);
      }

      var file = subFolder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return ContentService.createTextOutput(
        JSON.stringify({
          success: true,
          fileId: file.getId(),
          url: 'https://drive.google.com/uc?export=view&id=' + file.getId(),
          downloadUrl: 'https://drive.google.com/uc?export=download&id=' + file.getId()
        })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'backup_db') {
      var backupFolder = getOrCreateFolder(root, 'db_backups');
      var existingDb = backupFolder.getFilesByName('uyfsr_db.json');
      while (existingDb.hasNext()) {
        existingDb.next().setTrashed(true);
      }
      var dbBlob = Utilities.newBlob(payload.jsonText, 'application/json', 'uyfsr_db.json');
      var saved = backupFolder.createFile(dbBlob);
      return ContentService.createTextOutput(
        JSON.stringify({ success: true, fileId: saved.getId() })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'sync_sheet') {
      var sheetName = 'UYFSR_NYIS_2027_Registrations';
      var files = root.getFilesByName(sheetName);
      var ss;
      if (files.hasNext()) {
        ss = SpreadsheetApp.open(files.next());
      } else {
        ss = SpreadsheetApp.create(sheetName);
        var createdFile = DriveApp.getFileById(ss.getId());
        root.addFile(createdFile);
        DriveApp.getRootFolder().removeFile(createdFile);
      }
      var sheet = ss.getSheets()[0];
      if (sheet.getLastRow() === 0 && payload.headers) {
        sheet.appendRow(payload.headers);
        sheet.getRange(1, 1, 1, payload.headers.length).setFontWeight('bold');
      }
      if (payload.row) {
        sheet.appendRow(payload.row);
      }
      return ContentService.createTextOutput(
        JSON.stringify({ success: true, sheetUrl: ss.getUrl() })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(
      JSON.stringify({ success: false, error: 'Unknown action' })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
