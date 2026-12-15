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
  submittedEntries?: string[]
  submittedAt?: string
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = String(text || '—').trim()
  if (!clean) return ['—']
  const words = clean.split(/\s+/)
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    // Handle very long unbroken tokens (like long emails) gracefully
    if (ctx.measureText(word).width > maxWidth) {
      if (current) {
        lines.push(current)
        current = ''
      }
      let chunk = ''
      for (const ch of word) {
        if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
          lines.push(chunk)
          chunk = ch
        } else {
          chunk += ch
        }
      }
      current = chunk
      continue
    }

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

  // Logical coordinate system (1000px wide), rendered at 2x HiDPI (2000px wide)
  // so every letter is razor-sharp on mobile galleries, laptops, and printouts
  const DPR = 2
  const logicalWidth = 1000
  const padX = 76
  const contentWidth = logicalWidth - padX * 2
  const colGap = 40
  const colWidth = (contentWidth - colGap) / 2
  const rightColX = padX + colWidth + colGap

  const measureCanvas = document.createElement('canvas')
  const mCtx = measureCanvas.getContext('2d')
  if (!mCtx) return

  const valueFont = '600 18px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
  const segFont = '600 18px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'

  const measureRowHeight = (val1: string, val2: string) => {
    mCtx.font = valueFont
    const l1 = wrapText(mCtx, val1, colWidth)
    const l2 = wrapText(mCtx, val2, colWidth)
    const maxLines = Math.max(l1.length, l2.length)
    return 24 + maxLines * 24 + 22
  }

  const segmentsText =
    data.segments && data.segments.length > 0 ? data.segments.join('  •  ') : 'General Track'
  const entriesText =
    data.submittedEntries && data.submittedEntries.length > 0
      ? data.submittedEntries.join('  •  ')
      : ''

  mCtx.font = segFont
  const segmentLines = wrapText(mCtx, segmentsText, contentWidth)
  const teamNameLines = data.teamName ? wrapText(mCtx, `Team Name: ${data.teamName}`, contentWidth) : []
  const teamMembersLines = data.teamMembers ? wrapText(mCtx, `Teammates: ${data.teamMembers}`, contentWidth) : []
  const entryLines = entriesText ? wrapText(mCtx, entriesText, contentWidth) : []

  // Calculate exact logical height dynamically so nothing ever clips or overlaps
  let calcY = 384 // Start of Section 1
  calcY += 42 // Section 1 title
  calcY += measureRowHeight(data.name, data.email)
  calcY += measureRowHeight(data.phone, data.institution)
  calcY += measureRowHeight(data.category || 'Standard Entry', data.studentClass || 'Not specified')

  calcY += 16 + 42 // Section 2 title
  calcY += segmentLines.length * 26 + 8
  if (teamNameLines.length) calcY += teamNameLines.length * 24 + 6
  if (teamMembersLines.length) calcY += teamMembersLines.length * 24 + 6
  if (entryLines.length) calcY += 30 + entryLines.length * 24 + 10

  calcY += 20 + 42 // Section 3 title
  calcY += measureRowHeight(
    data.submittedAt || new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' }),
    data.auditHash || 'LOGGED'
  )

  const footerHeight = 96
  const logicalHeight = Math.max(960, calcY + footerHeight + 56)

  const canvas = document.createElement('canvas')
  canvas.width = logicalWidth * DPR
  canvas.height = logicalHeight * DPR
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Scale canvas for 2x crisp HiDPI rendering
  ctx.scale(DPR, DPR)
  ctx.imageSmoothingEnabled = true
  ctx.textBaseline = 'alphabetic'

  // Background
  ctx.fillStyle = '#f7f7f5'
  ctx.fillRect(0, 0, logicalWidth, logicalHeight)

  // Outer Card
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(36, 36, logicalWidth - 72, logicalHeight - 72)
  ctx.strokeStyle = '#dcdcd8'
  ctx.lineWidth = 2
  ctx.strokeRect(36, 36, logicalWidth - 72, logicalHeight - 72)

  // Top Emerald Header Banner
  ctx.fillStyle = '#064e43'
  ctx.fillRect(36, 36, logicalWidth - 72, 174)

  // Accent Bar
  ctx.fillStyle = '#0c7866'
  ctx.fillRect(36, 210, logicalWidth - 72, 8)

  // Header Typography
  ctx.fillStyle = '#a7f3d0'
  ctx.font = '700 14px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
  ctx.fillText('UNITED YOUTH FORUM OF SCIENCE AND RESEARCH (UYFSR)', padX, 84)

  ctx.fillStyle = '#ffffff'
  ctx.font = '700 34px Georgia, "Times New Roman", serif'
  ctx.fillText('Official Registration Receipt', padX, 132)

  ctx.fillStyle = '#d1fae5'
  ctx.font = '500 15.5px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
  const subtitle = `${data.program || 'National Youth Innovation Summit 2027'}  •  5–6 Feb 2027 · Bishwo Shahitto Kendro, Dhaka`
  const subLines = wrapText(ctx, subtitle, contentWidth)
  subLines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, padX, 168 + i * 21)
  })

  // Tracking ID Highlight Strip
  ctx.fillStyle = '#f0fdf4'
  ctx.fillRect(padX, 248, contentWidth, 94)
  ctx.strokeStyle = '#0c7866'
  ctx.lineWidth = 1.5
  ctx.strokeRect(padX, 248, contentWidth, 94)

  ctx.fillStyle = '#064e43'
  ctx.font = '700 12.5px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
  ctx.fillText('OFFICIAL TRACKING REFERENCE ID', padX + 24, 280)

  ctx.fillStyle = '#111111'
  ctx.font = '800 28px Consolas, "Courier New", ui-monospace, monospace'
  ctx.fillText(data.trackingId, padX + 24, 320)

  // Right Badge: Confirmed Status
  const badgeW = 186
  const badgeX = logicalWidth - padX - badgeW - 22
  ctx.fillStyle = '#d1fae5'
  ctx.fillRect(badgeX, 272, badgeW, 46)
  ctx.strokeStyle = '#0c7866'
  ctx.lineWidth = 1.2
  ctx.strokeRect(badgeX, 272, badgeW, 46)
  ctx.fillStyle = '#064e43'
  ctx.font = '700 14px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('REGISTERED ✓', badgeX + badgeW / 2, 300)
  ctx.textAlign = 'left'

  let y = 384

  const drawSectionTitle = (title: string) => {
    ctx.fillStyle = '#0c7866'
    ctx.font = '700 13.5px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
    ctx.fillText(title.toUpperCase(), padX, y)
    ctx.strokeStyle = '#ecece9'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(padX, y + 12)
    ctx.lineTo(logicalWidth - padX, y + 12)
    ctx.stroke()
    y += 42
  }

  const drawTwoCol = (label1: string, val1: string, label2: string, val2: string) => {
    ctx.fillStyle = '#6b7280'
    ctx.font = '600 12px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
    ctx.fillText(label1.toUpperCase(), padX, y)
    ctx.fillText(label2.toUpperCase(), rightColX, y)

    ctx.fillStyle = '#111111'
    ctx.font = valueFont
    const lines1 = wrapText(ctx, val1 || '—', colWidth)
    const lines2 = wrapText(ctx, val2 || '—', colWidth)

    lines1.forEach((line, idx) => {
      ctx.fillText(line, padX, y + 24 + idx * 24)
    })
    lines2.forEach((line, idx) => {
      ctx.fillText(line, rightColX, y + 24 + idx * 24)
    })

    const maxLines = Math.max(lines1.length, lines2.length)
    y += 24 + maxLines * 24 + 22
  }

  // Section 1: Participant Credentials
  drawSectionTitle('1. Participant Credentials')
  drawTwoCol('Full Name', data.name, 'Email Address', data.email)
  drawTwoCol('Contact Number', data.phone, 'Institution', data.institution)
  drawTwoCol(
    'Participant Category',
    data.category || 'Standard Entry',
    'Class / Academic Level',
    data.studentClass || 'Not specified'
  )

  // Section 2: Competition Segments & Team Roster
  y += 16
  drawSectionTitle('2. Registered Competition Segments')
  ctx.fillStyle = '#111111'
  ctx.font = segFont
  for (const line of segmentLines) {
    ctx.fillText(line, padX, y)
    y += 26
  }
  y += 8

  if (teamNameLines.length) {
    ctx.fillStyle = '#2b2b28'
    ctx.font = '600 16px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
    for (const line of teamNameLines) {
      ctx.fillText(line, padX, y)
      y += 24
    }
    y += 6
  }

  if (teamMembersLines.length) {
    ctx.fillStyle = '#2b2b28'
    ctx.font = '500 15.5px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
    for (const line of teamMembersLines) {
      ctx.fillText(line, padX, y)
      y += 24
    }
    y += 6
  }

  if (entryLines.length > 0) {
    y += 6
    ctx.fillStyle = '#064e43'
    ctx.font = '700 12.5px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
    ctx.fillText('ATTACHED SEGMENT SUBMISSIONS', padX, y)
    y += 24
    ctx.fillStyle = '#111111'
    ctx.font = '500 16px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
    for (const line of entryLines) {
      ctx.fillText(line, padX, y)
      y += 24
    }
    y += 10
  }

  // Section 3: Registry Confirmation Details
  y += 20
  drawSectionTitle('3. Registry Confirmation Details')
  drawTwoCol(
    'Submission Timestamp',
    data.submittedAt || new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' }),
    'Registry Audit Hash',
    data.auditHash || 'LOGGED'
  )

  // Footer
  const footerY = logicalHeight - 122
  ctx.fillStyle = '#f7f7f5'
  ctx.fillRect(padX, footerY, contentWidth, 72)
  ctx.strokeStyle = '#ecece9'
  ctx.lineWidth = 1
  ctx.strokeRect(padX, footerY, contentWidth, 72)

  ctx.fillStyle = '#2b2b28'
  ctx.font = '500 13.5px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
  ctx.fillText(
    'Keep this receipt for event check-in & verification. Track your status anytime at uyfsrweb.vercel.app',
    padX + 20,
    footerY + 28
  )
  ctx.fillStyle = '#064e43'
  ctx.font = '600 13.5px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
  ctx.fillText(
    'Official Secretariat: uyfsr.org@gmail.com  |  CEO: +880 1824-798147  |  COO: +880 1410-581821',
    padX + 20,
    footerY + 52
  )

  const dataUrl = canvas.toDataURL('image/png')
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = `UYFSR-Receipt-${data.trackingId}.png`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
