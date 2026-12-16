import React, { useState, useEffect, useRef, useCallback } from 'react'
import { ShieldCheck, RefreshCw, ArrowRight, AlertCircle, Lock } from 'lucide-react'
import { sounds } from '../lib/audio'

const HUMAN_VERIFIED_KEY = 'uyfsr_human_verified_v1'
const SESSION_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours per browser session

// Unambiguous alphanumeric alphabet (excludes 0/O, 1/I/l)
const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generateCode(length = 6): string {
  const bytes = new Uint8Array(length)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  let result = ''
  for (let i = 0; i < length; i++) {
    result += CAPTCHA_CHARS[bytes[i] % CAPTCHA_CHARS.length]
  }
  return result
}

export function isHumanSessionVerified(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const raw = sessionStorage.getItem(HUMAN_VERIFIED_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw)
    return Boolean(parsed?.verified && parsed?.exp && Date.now() < parsed.exp)
  } catch {
    return false
  }
}

interface HumanVerificationGateProps {
  onVerified: () => void
}

export const HumanVerificationGate: React.FC<HumanVerificationGateProps> = ({ onVerified }) => {
  const [code, setCode] = useState<string>(() => generateCode(6))
  const [input, setInput] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [error, setError] = useState('')
  const [attempts, setAttempts] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const drawCaptcha = useCallback((text: string) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 2
    const w = 280
    const h = 76
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    // Warm ivory background
    ctx.fillStyle = '#f4f4f0'
    ctx.fillRect(0, 0, w, h)

    // Subtle geometric grid
    ctx.strokeStyle = 'rgba(12, 120, 102, 0.08)'
    ctx.lineWidth = 1
    for (let x = 0; x < w; x += 18) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = 0; y < h; y += 18) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }

    // Interference curves
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(12, 120, 102, 0.25)' : 'rgba(17, 17, 17, 0.16)'
      ctx.lineWidth = 1.2 + Math.random() * 0.8
      ctx.beginPath()
      ctx.moveTo(Math.random() * 40, Math.random() * h)
      ctx.bezierCurveTo(
        w * 0.33,
        Math.random() * h,
        w * 0.66,
        Math.random() * h,
        w - Math.random() * 40,
        Math.random() * h
      )
      ctx.stroke()
    }

    // Render each character with randomized angle, offset & color
    const step = (w - 44) / text.length
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]
      const x = 28 + i * step + (Math.random() * 6 - 3)
      const y = 46 + (Math.random() * 10 - 5)
      const angle = (Math.random() * 28 - 14) * (Math.PI / 180)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.font = `700 ${26 + Math.floor(Math.random() * 4)}px Consolas, "Courier New", ui-monospace, monospace`
      ctx.fillStyle = i % 2 === 0 ? '#064e43' : '#111111'
      ctx.fillText(ch, 0, 0)
      ctx.restore()
    }

    // Fine speckle noise
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(12, 120, 102, 0.35)' : 'rgba(17, 17, 17, 0.22)'
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.8, 1.8)
    }
  }, [])

  useEffect(() => {
    drawCaptcha(code)
  }, [code, drawCaptcha])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const refreshCaptcha = () => {
    sounds.playClick()
    const next = generateCode(6)
    setCode(next)
    setInput('')
    setError('')
    inputRef.current?.focus()
  }

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault()

    // Reject if hidden honeypot field was filled by a bot
    if (honeypot.trim().length > 0) {
      setError('Automated submission blocked.')
      refreshCaptcha()
      return
    }

    const cleaned = input.trim().toUpperCase()
    if (cleaned.length !== code.length) {
      sounds.playClick()
      setError('Please enter all 6 characters shown in the security box.')
      return
    }

    if (cleaned !== code) {
      sounds.playClick()
      const nextAttempts = attempts + 1
      setAttempts(nextAttempts)
      setError('Incorrect security code. A fresh code has been generated — please try again.')
      setCode(generateCode(6))
      setInput('')
      inputRef.current?.focus()
      return
    }

    sounds.playSuccess()
    try {
      sessionStorage.setItem(
        HUMAN_VERIFIED_KEY,
        JSON.stringify({ verified: true, exp: Date.now() + SESSION_TTL_MS })
      )
    } catch {
      // Proceed even if sessionStorage is restricted
    }
    onVerified()
  }

  return (
    <div className="min-h-[100svh] bg-[#f7f7f5] text-[#111111] flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-md bg-white border border-[#dcdcd8] shadow-sm p-6 sm:p-8 space-y-6">
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-[#ecece9] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-[#0c7866] text-white font-serif font-bold text-[16px] flex items-center justify-center rounded-xs">
              U
            </div>
            <div className="text-left leading-tight">
              <div className="font-serif font-bold text-[16px] text-[#111111]">UYFSR</div>
              <div className="text-[10.5px] text-[#064e43] uppercase font-semibold tracking-wider">
                Security Verification
              </div>
            </div>
          </div>
          <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#064e43] bg-[#0c7866]/10 px-2.5 py-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0c7866]" />
            <span>Human Check</span>
          </div>
        </div>

        {/* Heading */}
        <div className="text-left space-y-1.5">
          <h1 className="font-serif text-2xl font-bold text-[#111111] leading-snug">
            Verify you are human
          </h1>
          <p className="text-[13.5px] text-[#2b2b28] leading-relaxed">
            To protect NYIS 2027 registrations from automated bots and spam, please enter the 6-character security code below to enter the UYFSR portal.
          </p>
        </div>

        {/* Captcha Canvas + Refresh */}
        <form onSubmit={handleVerify} className="space-y-4">
          {/* Hidden honeypot for bots */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            aria-hidden="true"
            className="hidden"
          />

          <div className="flex items-center justify-between gap-2.5 p-2.5 bg-[#f7f7f5] border border-[#dcdcd8]">
            <canvas
              ref={canvasRef}
              style={{ width: 280, height: 76 }}
              className="max-w-[calc(100%-46px)] h-[76px] border border-[#e5e5e0] select-none"
              aria-label="Security verification code image"
            />
            <button
              type="button"
              onClick={refreshCaptcha}
              title="Generate a new code"
              className="p-2.5 bg-white border border-[#dcdcd8] hover:border-[#0c7866] text-[#111111] hover:text-[#0c7866] transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5 text-left">
            <label className="block text-[12.5px] font-semibold text-[#111111]">
              Enter the 6-character code *
            </label>
            <input
              ref={inputRef}
              type="text"
              required
              autoComplete="off"
              spellCheck={false}
              maxLength={6}
              placeholder="e.g. K7M4P9"
              value={input}
              onChange={(e) => {
                setInput(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6))
                if (error) setError('')
              }}
              className="w-full px-3.5 py-2.5 text-[16px] font-mono tracking-[0.28em] uppercase bg-[#f7f7f5] border border-[#dcdcd8] text-[#111111] focus:border-[#0c7866] outline-none text-center"
            />
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-[12.5px] flex items-start gap-2 text-left">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={input.length < 6}
            className="w-full py-3 bg-[#0c7866] hover:bg-[#064e43] text-white text-[14px] font-semibold transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <span>Verify &amp; Enter Website</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-3 border-t border-[#ecece9] flex items-center justify-between text-[11.5px] text-[#2b2b28]/70">
          <span className="inline-flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-[#0c7866]" />
            <span>UYFSR Anti-Bot Shield</span>
          </span>
          <span>Verified once per session</span>
        </div>
      </div>
    </div>
  )
}
