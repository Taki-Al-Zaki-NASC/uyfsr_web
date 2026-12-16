/**
 * Google Drive Storage & Backup Adapter (via Google Apps Script Web App)
 * When GOOGLE_DRIVE_WEBHOOK_URL is configured in Vercel, all segment submissions
 * (Wall Magazine, Photography, Project Display, Scientific Research PDF/DOCX)
 * are stored in uyfsr.org@gmail.com's 15 GB Google Drive, and uyfsr_db.json
 * is automatically mirrored to Google Drive on mutations.
 */

export function isGoogleDriveConfigured(): boolean {
  return Boolean(process.env.GOOGLE_DRIVE_WEBHOOK_URL && process.env.GOOGLE_DRIVE_WEBHOOK_URL.startsWith('https://'))
}

export async function uploadToGoogleDrive(options: {
  folder: string
  fileName: string
  mimeType: string
  base64: string
}): Promise<{ fileId: string; url: string; downloadUrl: string } | null> {
  const webhook = process.env.GOOGLE_DRIVE_WEBHOOK_URL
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
  const webhook = process.env.GOOGLE_DRIVE_WEBHOOK_URL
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
  } catch {
    return false
  }
}

export async function appendRowToGoogleSheet(headers: string[], row: (string | number)[]): Promise<boolean> {
  const webhook = process.env.GOOGLE_DRIVE_WEBHOOK_URL
  if (!webhook) return false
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
    return res.ok
  } catch {
    return false
  }
}
