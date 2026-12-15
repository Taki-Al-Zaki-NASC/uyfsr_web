export interface RegistrationReceiptData {
  trackingId: string
  auditHash?: string
  name: string
  email: string
  phone: string
  institution: string
  studentClass?: string
  category?: string
  program: string
  segments?: string[]
  teamName?: string
  teamMembers?: string
  mfsMethod: string
  mfsPhone: string
  mfsTrxId: string
  payableAmount: number
  voucherCode?: string
  submittedAt?: string
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const test = current ? `${current} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current)
      current = word
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines.length ? lines : ['—']
}

export function downloadRegistrationReceipt(data: RegistrationReceiptData): void {
  if (typeof document === 'undefined') return

  const width = 1000
  const segmentsText =
    data.segments && data.segments.length > 0 ? data.segments.join('  •  ') : 'General Track'

  // Pre-measure wrapped lines so height adapts cleanly for many segments
  const measureCanvas = document.createElement('canvas')
  const mCtx = measureCanvas.getContext('2d')
  if (!mCtx) return
  mCtx.font = '600 20px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  const segmentLines = wrapText(mCtx, segmentsText, width - 160)
  const extraSegHeight = Math.max(0, segmentLines.length - 1) * 28

  const height = 1180 + extraSegHeight
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Background
  ctx.fillStyle = '#f7f7f5'
  ctx.fillRect(0, 0, width, height)

  // Outer card
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(36, 36, width - 72, height - 72)
  ctx.strokeStyle = '#dcdcd8'
  ctx.lineWidth = 2
  ctx.strokeRect(36, 36, width - 72, height - 72)

  // Top Emerald Header Banner
  ctx.fillStyle = '#064e43'
  ctx.fillRect(36, 36, width - 72, 168)

  // Accent bar
  ctx.fillStyle = '#0c7866'
  ctx.fillRect(36, 204, width - 72, 8)

  // Header Typography
  ctx.fillStyle = '#a7f3d0'
  ctx.font = '700 15px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillText('UNITED YOUTH FORUM OF SCIENCE AND RESEARCH (UYFSR)', 76, 86)

  ctx.fillStyle = '#ffffff'
  ctx.font = '700 34px Georgia, serif'
  ctx.fillText('Official Registration Receipt', 76, 134)

  ctx.fillStyle = '#d1fae5'
  ctx.font = '500 17px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillText(
    `${data.program || 'National Youth Innovation Summit 2027'}  |  5–6 Feb 2027 · Bishwo Shahitto Kendro, Dhaka`,
    76,
    172
  )

  // Tracking ID Highlight Strip
  ctx.fillStyle = '#f0fdf4'
  ctx.fillRect(76, 244, width - 152, 92)
  ctx.strokeStyle = '#0c7866'
  ctx.lineWidth = 1.5
  ctx.strokeRect(76, 244, width - 152, 92)

  ctx.fillStyle = '#064e43'
  ctx.font = '700 13px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillText('OFFICIAL TRACKING REFERENCE ID', 100, 276)

  ctx.fillStyle = '#111111'
  ctx.font = '800 30px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
  ctx.fillText(data.trackingId, 100, 316)

  // Right badge: Payment Status
  ctx.fillStyle = '#fef3c7'
  ctx.fillRect(width - 336, 266, 236, 46)
  ctx.strokeStyle = '#f59e0b'
  ctx.lineWidth = 1
  ctx.strokeRect(width - 336, 266, 236, 46)
  ctx.fillStyle = '#92400e'
  ctx.font = '700 14px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillText('PENDING VERIFICATION', width - 306, 294)

  // Helper to draw labeled rows
  let y = 382
  const drawSectionTitle = (title: string) => {
    ctx.fillStyle = '#0c7866'
    ctx.font = '700 14px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
    ctx.fillText(title.toUpperCase(), 76, y)
    ctx.strokeStyle = '#ecece9'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(76, y + 12)
    ctx.lineTo(width - 76, y + 12)
    ctx.stroke()
    y += 42
  }

  const drawTwoCol = (label1: string, val1: string, label2: string, val2: string) => {
    ctx.fillStyle = '#6b7280'
    ctx.font = '600 13px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
    ctx.fillText(label1.toUpperCase(), 76, y)
    ctx.fillText(label2.toUpperCase(), 520, y)

    ctx.fillStyle = '#111111'
    ctx.font = '600 19px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
    ctx.fillText((val1 || '—').slice(0, 38), 76, y + 26)
    ctx.fillText((val2 || '—').slice(0, 38), 520, y + 26)
    y += 66
  }

  // Section 1: Participant Information
  drawSectionTitle('1. Participant Credentials')
  drawTwoCol('Full Name', data.name, 'Email Address', data.email)
  drawTwoCol('Contact Number', data.phone, 'Institution', data.institution)
  drawTwoCol(
    'Participant Category',
    data.category || 'Standard Entry',
    'Class / Academic Level',
    data.studentClass || 'Not specified'
  )

  // Section 2: Competition Segments
  y += 6
  drawSectionTitle('2. Registered Competition Segments')
  ctx.fillStyle = '#111111'
  ctx.font = '600 20px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  for (const line of segmentLines) {
    ctx.fillText(line, 76, y)
    y += 28
  }
  if (data.teamName) {
    y += 8
    ctx.fillStyle = '#374151'
    ctx.font = '600 16px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
    ctx.fillText(`Team Name: ${data.teamName}`, 76, y)
    y += 24
  }
  if (data.teamMembers) {
    ctx.fillStyle = '#374151'
    ctx.font = '500 15px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
    ctx.fillText(`Teammates: ${data.teamMembers.slice(0, 72)}`, 76, y)
    y += 24
  }

  // Section 3: Payment Verification Ledger
  y += 26
  drawSectionTitle('3. Payment & Transaction Details')
  drawTwoCol(
    'Payment Method',
    data.mfsMethod === 'nagad' ? 'Nagad Personal' : 'bKash Personal',
    'Transaction ID (TrxID)',
    data.mfsTrxId
  )
  drawTwoCol(
    'Sender Mobile Number',
    data.mfsPhone,
    'Total Registration Fee',
    `BDT ৳${data.payableAmount}${data.voucherCode ? ` (Voucher: ${data.voucherCode})` : ''}`
  )
  drawTwoCol(
    'Submission Timestamp',
    data.submittedAt || new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' }),
    'Security Audit Hash',
    data.auditHash || 'LOGGED'
  )

  // Footer verification note
  const footerY = height - 126
  ctx.fillStyle = '#f7f7f5'
  ctx.fillRect(76, footerY - 12, width - 152, 74)
  ctx.fillStyle = '#2b2b28'
  ctx.font = '500 14px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillText(
    'Keep this receipt for event check-in & verification. Track your status anytime at uyfsrweb.vercel.app',
    96,
    footerY + 18
  )
  ctx.fillStyle = '#064e43'
  ctx.font = '600 14px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillText(
    'Official Secretariat: uyfsr.org@gmail.com  |  CEO: +880 1824-798147  |  COO: +880 1410-581821',
    96,
    footerY + 44
  )

  // Trigger automatic download
  const dataUrl = canvas.toDataURL('image/png')
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = `UYFSR-Receipt-${data.trackingId}.png`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
