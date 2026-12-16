/**
 * Google Drive Storage & Google Sheets Live Sync Adapter (via free Google Apps Script Web App)
 */

const LIVE_SHEET_FALLBACK_URL =
  'https://docs.google.com/spreadsheets/d/15O-4DaKHZCLTTogh_qlELNJCKJzkdnUgm-gTlalpEEE/edit'

export function getGoogleDriveWebhookUrl(): string {
  const raw = process.env.GOOGLE_DRIVE_WEBHOOK_URL || ''
  return raw
    .replace(/^\uFEFF/, '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim()
}

export function isGoogleDriveConfigured(): boolean {
  const url = getGoogleDriveWebhookUrl()
  return Boolean(url && url.startsWith('https://'))
}

export async function uploadToGoogleDrive(options: {
  folder: string
  fileName: string
  mimeType: string
  base64: string
}): Promise<{ fileId: string; url: string; downloadUrl: string } | null> {
  const webhook = getGoogleDriveWebhookUrl()
  if (!webhook) return null

  const res = await fetch(webhook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'upload',
      folder: options.folder,
      fileName: options.fileName,
      mimeType: options.mimeType,
      base64: options.base64
    }),
    redirect: 'follow'
  })

  if (!res.ok) {
    throw new Error(`Google Drive upload failed (HTTP ${res.status})`)
  }
  const data = (await res.json().catch(() => null)) as any
  if (!data?.success || !data?.fileId) {
    throw new Error(data?.error || 'Google Drive upload did not return a fileId')
  }
  return {
    fileId: String(data.fileId),
    url: String(data.url),
    downloadUrl: String(data.downloadUrl)
  }
}

export async function backupDatabaseToGoogleDrive(jsonText: string): Promise<boolean> {
  const webhook = getGoogleDriveWebhookUrl()
  if (!webhook) return false
  try {
    const res = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'backup_db',
        jsonText
      }),
      redirect: 'follow'
    })
    return res.ok
  } catch (err) {
    console.error('[DRIVE BACKUP ERROR]', err)
    return false
  }
}

export async function appendRowToGoogleSheet(
  headers: string[],
  row: (string | number)[]
): Promise<{ ok: boolean; sheetUrl: string }> {
  const webhook = getGoogleDriveWebhookUrl()
  if (!webhook) return { ok: false, sheetUrl: LIVE_SHEET_FALLBACK_URL }
  try {
    const res = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'sync_sheet',
        headers,
        row
      }),
      redirect: 'follow'
    })
    const data = (await res.json().catch(() => null)) as any
    if (!res.ok || !data?.success) {
      console.error('[GOOGLE SHEET SYNC ERROR]', res.status, data)
      return { ok: false, sheetUrl: LIVE_SHEET_FALLBACK_URL }
    }
    return { ok: true, sheetUrl: data.sheetUrl || LIVE_SHEET_FALLBACK_URL }
  } catch (err) {
    console.error('[GOOGLE SHEET SYNC EXCEPTION]', err)
    return { ok: false, sheetUrl: LIVE_SHEET_FALLBACK_URL }
  }
}

export function getLiveGoogleSheetUrl(): string {
  return LIVE_SHEET_FALLBACK_URL
}
