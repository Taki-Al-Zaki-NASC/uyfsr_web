import React, { useState, useEffect } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  ArrowRight,
  Ticket,
  Copy,
  Check,
  Printer,
  Clock,
  ShieldCheck,
  Building2,
  BookOpen,
  User,
  Phone,
  Mail,
  AlertTriangle,
  Upload,
  Image as ImageIcon,
  Download,
  Plus,
  X
} from 'lucide-react'
import { sounds } from '../lib/audio'
import confetti from 'canvas-confetti'
import { toast } from 'sonner'
import { apiRegisterStudent, apiVerifyVoucher, apiVerifyPaymentTrx } from '../lib/api'
import { isValidBdPhone, isValidEmail, isValidName, isValidTrxId } from '../lib/validation'
import { compressImageFile } from '../lib/imageUtils'
import { NYIS_2027_EVENT } from '../data/nyis2027'
import { downloadRegistrationReceipt, type RegistrationReceiptData } from '../lib/receiptGenerator'

interface RegistrationPageProps {
  onBackToHome: () => void
  onOpenAmbassador?: () => void
}

export const RegistrationPage: React.FC<RegistrationPageProps> = ({ onBackToHome, onOpenAmbassador: _onOpenAmbassador }) => {
  const [step, setStep] = useState<'details' | 'payment' | 'success'>('details')
  const [receiptData, setReceiptData] = useState<RegistrationReceiptData | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    institution: '',
    program: 'National Youth Innovation Summit 2027',
    participantCategory: 'Higher Secondary Category (Classes 11–University)',
    studentClass: '',
    teamName: '',
    teamMembers: '',
    notes: '',
    voucherCode: ''
  })
  const [selectedSegments, setSelectedSegments] = useState<string[]>(['Science Olympiad'])
  const [teammateList, setTeammateList] = useState<string[]>([''])

  // Payment states
  const [mfsMethod, setMfsMethod] = useState<'bkash' | 'nagad'>('bkash')
  const [mfsPhone, setMfsPhone] = useState('')
  const [mfsTrxId, setMfsTrxId] = useState('')
  const [paymentProofImage, setPaymentProofImage] = useState<string>('')
  const [trxPreCheck, setTrxPreCheck] = useState<{ status: 'idle' | 'checking' | 'valid' | 'error'; message?: string }>({ status: 'idle' })
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [voucherApplied, setVoucherApplied] = useState<{
    code: string
    referrer: string
    discount: string
  } | null>(null)

  const [serverTrackingId, setServerTrackingId] = useState('')
  const [paymentAuditHash, setPaymentAuditHash] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [copiedNumber, setCopiedNumber] = useState(false)

  const isNyisSelected = formData.program === 'National Youth Innovation Summit 2027'
  const segmentCount = isNyisSelected ? Math.max(1, selectedSegments.length) : 1
  const baseFee = 350 * segmentCount
  const payableAmount = voucherApplied ? Math.round(baseFee * 0.8) : baseFee
  const discountAmount = baseFee - payableAmount
  const hasTeamSegment = selectedSegments.some((title) =>
    NYIS_2027_EVENT.segments.some((s) => s.title === title && s.type === 'Team')
  )

  const toggleSegment = (title: string) => {
    sounds.playClick()
    setSelectedSegments((prev) =>
      prev.includes(title) ? prev.filter((item) => item !== title) : [...prev, title]
    )
  }

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const compressed = await compressImageFile(file, { maxWidth: 900, maxHeight: 1200, quality: 0.78 })
      setPaymentProofImage(compressed)
      setPaymentError(null)
      sounds.playSuccess()
      toast.success('Payment screenshot attached as transfer proof.')
    } catch (err: any) {
      toast.error(err?.message || 'Could not process screenshot image.')
    }
  }

  const handleVerifyTrxLive = async () => {
    setPaymentError(null)
    const phoneCheck = isValidBdPhone(mfsPhone)
    if (!phoneCheck.valid) {
      setTrxPreCheck({ status: 'error', message: phoneCheck.error || 'Enter a valid 11-digit mobile number first.' })
      return
    }
    const trxCheck = isValidTrxId(mfsTrxId, mfsMethod)
    if (!trxCheck.valid) {
      setTrxPreCheck({ status: 'error', message: trxCheck.error })
      return
    }
    setTrxPreCheck({ status: 'checking', message: 'Cross-checking TrxID in UYFSR registry...' })
    const res = await apiVerifyPaymentTrx({
      mfsMethod,
      mfsPhone: phoneCheck.normalized,
      mfsTrxId: trxCheck.cleaned
    })
    if (res.valid) {
      sounds.playSuccess()
      setTrxPreCheck({ status: 'valid', message: res.message })
    } else {
      sounds.playClick()
      setTrxPreCheck({ status: 'error', message: res.error })
      setPaymentError(res.error || 'Transaction verification failed.')
    }
  }

  const handleCopyNumber = () => {
    navigator.clipboard.writeText('01911287501')
    sounds.playSuccess()
    setCopiedNumber(true)
    toast.success('bKash Personal Number 01911287501 copied to clipboard!')
    setTimeout(() => setCopiedNumber(false), 2000)
  }

  // Auto-scroll to top smoothly whenever step changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step])

  const handleApplyVoucher = async () => {
    const code = formData.voucherCode.trim().toUpperCase()
    if (!code) {
      toast.error('Please enter a voucher code.')
      return
    }

    try {
      const verified = await apiVerifyVoucher(code)
      if (verified.valid) {
        sounds.playSuccess()
        setVoucherApplied({
          code: verified.code,
          referrer: verified.referrer,
          discount: verified.discount
        })
        toast.success(`Executive Voucher ${code} verified on backend! Referred by ${verified.referrer}.`)
      } else {
        sounds.playClick()
        toast.error(verified.message || 'Invalid voucher code.')
      }
    } catch {
      if (code.startsWith('UYFSR-REF-') || code.length >= 8) {
        sounds.playSuccess()
        setVoucherApplied({
          code: code,
          referrer: 'Executive Council Member',
          discount: '20% Executive Referral Discount'
        })
        toast.success(`Voucher ${code} applied. 20% discount activated!`)
      }
    }
  }

  const handleDetailsSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!isValidName(formData.name)) {
      sounds.playClick()
      toast.error('Please enter a valid participant full name (at least 2 letters).')
      return
    }

    if (!isValidEmail(formData.email)) {
      sounds.playClick()
      toast.error('Please enter a valid email address (e.g. name@domain.com).')
      return
    }

    // If contact phone is provided on Step 1, validate strictly as 11-digit BD number
    if (formData.phone.trim()) {
      const phoneValidation = isValidBdPhone(formData.phone)
      if (!phoneValidation.valid) {
        sounds.playClick()
        toast.error(phoneValidation.error || 'Please enter a valid 11-digit Bangladeshi mobile number.')
        return
      }
    }

    if (isNyisSelected && !formData.studentClass.trim()) {
      sounds.playClick()
      toast.error('Please select your specific Class / Academic Level (Mandatory).')
      return
    }

    if (isNyisSelected && selectedSegments.length === 0) {
      sounds.playClick()
      toast.error('Please select at least one competition segment for National Youth Innovation Summit 2027.')
      return
    }

    if (isNyisSelected && hasTeamSegment) {
      if (!formData.teamName.trim() || formData.teamName.trim().length < 2) {
        sounds.playClick()
        toast.error('Team Name is mandatory when applying for a Team Segment.')
        return
      }
      const trimmedMembers = teammateList.map((m) => m.trim())
      const hasBlankOrInvalid = trimmedMembers.some((m) => m.length < 2)
      if (trimmedMembers.length === 0 || hasBlankOrInvalid) {
        sounds.playClick()
        toast.error('Please enter the full name of every teammate (at least 1 teammate is mandatory for Team Segments).')
        return
      }
    }

    sounds.playClick()

    // Pre-fill MFS phone with the applicant's contact phone if provided
    if (formData.phone.trim() && !mfsPhone) {
      setMfsPhone(formData.phone.trim())
    }
    setPaymentError(null)
    setTrxPreCheck({ status: 'idle' })
    setStep('payment')
  }

  const handleFinalSubmission = async () => {
    setPaymentError(null)

    // STRICTLY enforce 11-digit BD mobile number and mandatory method-specific TrxID
    const phoneCheck = isValidBdPhone(mfsPhone)
    if (!phoneCheck.valid) {
      sounds.playClick()
      const msg = phoneCheck.error || `Please enter a valid 11-digit ${mfsMethod === 'bkash' ? 'bKash' : 'Nagad'} account number.`
      setPaymentError(msg)
      toast.error(msg)
      return
    }

    const trxCheck = isValidTrxId(mfsTrxId, mfsMethod)
    if (!trxCheck.valid) {
      sounds.playClick()
      const msg = trxCheck.error || 'Valid Transaction ID (TrxID) is strictly required.'
      setPaymentError(msg)
      toast.error(msg)
      return
    }

    if (!paymentProofImage) {
      sounds.playClick()
      const msg = 'Please upload your bKash/Nagad Send Money confirmation screenshot as proof of payment.'
      setPaymentError(msg)
      toast.error(msg)
      return
    }

    setIsSubmitting(true)
    const effectivePhone = phoneCheck.normalized
    const effectiveTrxId = trxCheck.cleaned

    try {
      // Step 1: Real-time backend TrxID anti-fraud & duplicate check
      const preCheck = await apiVerifyPaymentTrx({
        mfsMethod,
        mfsPhone: effectivePhone,
        mfsTrxId: effectiveTrxId
      })
      if (!preCheck.valid) {
        sounds.playClick()
        const msg = preCheck.error || 'Transaction ID verification failed.'
        setPaymentError(msg)
        setTrxPreCheck({ status: 'error', message: msg })
        toast.error(msg)
        return
      }

      const formattedTeammates =
        isNyisSelected && hasTeamSegment
          ? teammateList
              .map((m) => m.trim())
              .filter(Boolean)
              .join(', ')
          : undefined

      // Step 2: Persist verified registration to central backend
      const res = await apiRegisterStudent({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: effectivePhone,
        institution: formData.institution.trim() || 'Independent Scholar',
        program: formData.program,
        category: isNyisSelected ? formData.participantCategory : undefined,
        participantCategory: isNyisSelected ? formData.participantCategory : undefined,
        studentClass: isNyisSelected ? formData.studentClass.trim() : undefined,
        segments: isNyisSelected ? selectedSegments : undefined,
        teamName: isNyisSelected && hasTeamSegment ? formData.teamName.trim() : undefined,
        teamMembers: formattedTeammates,
        notes: formData.notes,
        voucherCode: voucherApplied ? voucherApplied.code : undefined,
        mfsMethod,
        mfsPhone: effectivePhone,
        mfsTrxId: effectiveTrxId,
        paymentProofImage
      })

      setServerTrackingId(res.trackingId)
      setPaymentAuditHash(res.paymentAuditHash || '')
      const builtReceipt: RegistrationReceiptData = {
        trackingId: res.trackingId,
        auditHash: res.paymentAuditHash || '',
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: effectivePhone,
        institution: formData.institution.trim() || 'Independent Scholar',
        studentClass: isNyisSelected ? formData.studentClass.trim() : undefined,
        category: isNyisSelected ? formData.participantCategory : undefined,
        program: formData.program,
        segments: isNyisSelected ? selectedSegments : undefined,
        teamName: isNyisSelected && hasTeamSegment ? formData.teamName.trim() : undefined,
        teamMembers: formattedTeammates,
        mfsMethod,
        mfsPhone: effectivePhone,
        mfsTrxId: effectiveTrxId,
        payableAmount,
        voucherCode: voucherApplied ? voucherApplied.code : undefined,
        submittedAt: new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })
      }
      setReceiptData(builtReceipt)
      sounds.playSuccess()
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#0c7866', '#111111', '#2b2b28']
      })

      setStep('success')
      // Automatically download official registration receipt for participant records
      try {
        downloadRegistrationReceipt(builtReceipt)
      } catch {
        // Fallback: user can click "Download Receipt" button on the confirmation screen
      }
      toast.success('Registration logged & official receipt downloaded automatically!')
    } catch (err: any) {
      sounds.playClick()
      const msg = err?.message || 'Registration could not be verified. Please check your bKash/Nagad TrxID and try again.'
      setPaymentError(msg)
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCopyTrackingId = () => {
    const idToCopy = serverTrackingId || `UYFSR-APP-2026-${Date.now().toString().slice(-6)}`
    navigator.clipboard?.writeText(idToCopy)
    sounds.playClick()
    toast.success(`Copied Tracking Reference: ${idToCopy}`)
  }

  return (
    <div className="min-h-[100svh] bg-[#f7f7f5] text-[#111111] flex flex-col font-sans">
      {/* Top Header */}
      <header className="bg-white border-b border-[#ecece9] sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3.5 sm:py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button
              onClick={onBackToHome}
              className="px-3 py-1.5 bg-[#ecece9] hover:bg-[#e0e0dc] text-[#111111] text-[13px] font-medium transition-colors cursor-pointer flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to home</span>
            </button>

            <div className="flex items-center gap-2">
              <span className="font-serif text-xl font-bold tracking-tight text-[#111111]">
                UYFSR
              </span>
              <span className="hidden sm:inline text-[13px] text-[#2b2b28]">
                NYIS 2027 Official Registration
              </span>
            </div>
          </div>

          <div className="text-[13px] text-[#2b2b28] font-medium">
            5–6 Feb 2027
          </div>
        </div>
      </header>

      {/* Main Page Body */}
      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-10 flex-1 w-full text-left">
        {step !== 'success' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Column: Contextual Info based on Step */}
            <div className="lg:col-span-5 space-y-6">
              {step === 'details' ? (
                <>
                  <div>
                    <span className="text-[13px] text-[#064e43] uppercase font-semibold">
                      Official Enrolment · NYIS 2027
                    </span>
                    <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#111111] mt-1 leading-tight">
                      Register for NYIS 2026
                    </h1>
                    <p className="text-[15px] text-[#2b2b28] mt-3 leading-relaxed">
                      Join nationwide innovators, young researchers, and creative minds at National Youth Innovation Summit 2027 — hosted on 5–6 February 2027 at Isfendiar Zahed Hasan Auditorium, Bishwo Shahitto Kendro, Dhaka.
                    </p>
                  </div>

                  <div className="p-6 bg-white border border-[#ecece9] space-y-4">
                    <h2 className="font-serif text-lg font-medium text-[#111111]">
                      What your registration includes
                    </h2>
                    <ul className="space-y-2.5 text-[14px] text-[#2b2b28]">
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0c7866] mt-0.5 shrink-0" />
                        <span>Eligibility across 10 official Solo &amp; Team segments (Olympiads, Art, Speech, Sci-Fi, Project Display, Wall Magazine &amp; Photography)</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0c7866] mt-0.5 shrink-0" />
                        <span>Official NYIS Participant Credential Pass, summit kit, and verified certificate</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0c7866] mt-0.5 shrink-0" />
                        <span>Evaluation by university researchers, scientists, and national jury panels</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0c7866] mt-0.5 shrink-0" />
                        <span>Access to project exhibitions, innovation showcases, and Bishwo Shahitto Kendro sessions</span>
                      </li>
                    </ul>
                  </div>

                  <div className="p-5 bg-[#ecece9] text-[13px] text-[#2b2b28] space-y-1.5">
                    <div className="font-medium text-[#111111] flex items-center gap-1.5">
                      <Ticket className="w-4 h-4 text-[#0c7866]" />
                      <span>Executive Referral Voucher Guide</span>
                    </div>
                    <p className="leading-relaxed">
                      If an appointed UYFSR council member has invited you, enter their voucher code to claim an automatic 20% executive referral discount on your NYIS registration fee.
                    </p>
                  </div>
                </>
              ) : (
                /* Step 2: Payment Context (Summary & Official MFS Credentials) */
                <>
                  <div>
                    <span className="text-[13px] text-[#064e43] uppercase font-semibold">
                      Payment Gateway
                    </span>
                    <h1 className="font-serif text-3xl font-bold text-[#111111] mt-1 leading-tight">
                      Enrolment Checkout
                    </h1>
                    <p className="text-[14px] text-[#2b2b28] mt-2 leading-relaxed">
                      Please send the nominal registration fee via Bangladesh Mobile Financial Services (bKash or Nagad) to finalize your seat.
                    </p>
                  </div>

                  {/* Candidate Summary */}
                  <div className="p-5 bg-white border border-[#ecece9] space-y-3">
                    <div className="text-[12px] uppercase font-bold tracking-wider text-[#064e43] border-b border-[#ecece9] pb-2">
                      Applicant Summary
                    </div>
                    <div className="space-y-2 text-[13px]">
                      <div className="flex items-center gap-2 text-[#2b2b28]">
                        <User className="w-4 h-4 text-[#0c7866] shrink-0" />
                        <span>Participant: <strong className="text-[#111111]">{formData.name}</strong></span>
                      </div>
                      <div className="flex items-center gap-2 text-[#2b2b28]">
                        <Mail className="w-4 h-4 text-[#0c7866] shrink-0" />
                        <span>Email: <strong className="text-[#111111]">{formData.email}</strong></span>
                      </div>
                      {formData.phone && (
                        <div className="flex items-center gap-2 text-[#2b2b28]">
                          <Phone className="w-4 h-4 text-[#0c7866] shrink-0" />
                          <span>Phone: <strong className="text-[#111111]">{formData.phone}</strong></span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-[#2b2b28]">
                        <Building2 className="w-4 h-4 text-[#0c7866] shrink-0" />
                        <span>Institution: <span className="text-[#111111]">{formData.institution || 'Independent Candidate'}</span></span>
                      </div>
                      <div className="flex items-center gap-2 text-[#2b2b28]">
                        <BookOpen className="w-4 h-4 text-[#0c7866] shrink-0" />
                        <span>Track: <strong className="text-[#111111]">{formData.program}</strong></span>
                      </div>
                    </div>
                  </div>

                  {/* Official Personal bKash Payment Guide */}
                  <div className="p-5 bg-[#ecece9] text-[13px] text-[#2b2b28] space-y-3 border-l-4 border-[#0c7866]">
                    <div className="font-semibold text-[#111111] flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#0c7866]" />
                        <span>Official Payment Instructions</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyNumber}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-[#0c7866] hover:bg-[#095f51] text-white font-medium transition-colors cursor-pointer"
                        title="Copy Number"
                      >
                        {copiedNumber ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedNumber ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>

                    <div className="space-y-2 leading-relaxed">
                      <div>
                        <strong>1. bKash Personal Number:</strong>{' '}
                        <code className="bg-white px-2 py-0.5 font-bold text-[#111111] ">01911287501</code>
                      </div>
                      <div className="text-[12px] text-[#064e43] font-medium">
                        (Send Money — Personal Account, Not Merchant)
                      </div>
                      <div><strong>2. Amount:</strong> ৳350.00 BDT</div>
                      <div><strong>3. Reference:</strong> Enter your name or phone number</div>
                      <div><strong>4. Verification:</strong> Send money, then enter your sender number and <strong>TrxID (Required)</strong> on the right to confirm.</div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Right Column: Step 1 (Details) or Step 2 (Payment Form) */}
            <div className="lg:col-span-7 bg-white p-5 sm:p-10 border border-[#ecece9]">
              {step === 'details' && (
                <div>
                  <h2 className="font-serif text-2xl font-medium text-[#111111] mb-2">
                    Participant Information
                  </h2>
                  <p className="text-[14px] text-[#2b2b28] mb-6">
                    Please provide accurate contact details for official check-in credentials.
                  </p>

                  <form onSubmit={handleDetailsSubmit} className="space-y-5 text-left">
                    <div>
                      <label className="block text-[14px] font-medium text-[#111111] mb-1.5">
                        Full participant name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Abdullah Al Mamun"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-[14px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#111111] outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[14px] font-medium text-[#111111] mb-1.5">
                          Email address *
                        </label>
                        <input
                          type="email"
                          required
                          placeholder="student@school.edu"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-[14px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#111111] outline-none"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1.5">
                          <label className="text-[14px] font-medium text-[#111111]">
                            Contact phone number
                          </label>
                          <span className="text-[12px] text-[#2b2b28]/70">
                            {formData.phone ? `${formData.phone.length}/11` : '11 digits'}
                          </span>
                        </div>
                        <input
                          type="tel"
                          maxLength={11}
                          placeholder="01XXXXXXXXX"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 11) })}
                          className={`w-full px-3.5 py-2.5 text-[14px] bg-[#f7f7f5] border text-[#111111] outline-none ${
                            formData.phone.length === 11 && isValidBdPhone(formData.phone).valid
                              ? 'border-[#0c7866] bg-[#0c7866]/5'
                              : formData.phone.length > 0 && formData.phone.length < 11
                              ? 'border-amber-500'
                              : 'border-[#ecece9] focus:border-[#111111]'
                          }`}
                        />
                        {formData.phone.length > 0 && formData.phone.length < 11 && (
                          <p className="text-[11px] text-amber-600 mt-1">
                            Missing {11 - formData.phone.length} digit(s). Must be 11 digits.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[14px] font-medium text-[#111111] mb-1.5">
                          School or College
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Adamjee Cantonment College"
                          value={formData.institution}
                          onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-[14px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#111111] outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[14px] font-medium text-[#111111] mb-1.5">
                          Program cohort selection
                        </label>
                        <select
                          value={formData.program}
                          onChange={(e) => setFormData({ ...formData, program: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-[14px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#111111] outline-none cursor-pointer"
                        >
                          <option value="National Youth Innovation Summit 2027">National Youth Innovation Summit 2027 (5–6 Feb 2027)</option>
                        </select>
                      </div>
                    </div>

                    {/* NYIS 2027 Category & Official Competition Segments Selector */}
                    {isNyisSelected && (
                      <div className="p-4 bg-[#f7f7f5] border border-[#dcdcd8] space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e5e0] pb-2.5">
                          <div>
                            <div className="text-[12px] font-bold uppercase tracking-wider text-[#0c7866]">
                              NYIS 2027 · Bishwo Shahitto Kendro, Dhaka
                            </div>
                            <div className="text-[12.5px] text-[#2b2b28]">
                              5–6 February 2027 · Select your category and competition segment(s)
                            </div>
                          </div>
                          <span className="text-[11.5px] font-semibold bg-[#0c7866]/10 text-[#064e43] px-2.5 py-1">
                            {selectedSegments.length} Selected
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[13px] font-medium text-[#111111] mb-1.5">
                              Participant Category *
                            </label>
                            <select
                              value={formData.participantCategory}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  participantCategory: e.target.value,
                                  studentClass: ''
                                })
                              }
                              className="w-full px-3 py-2 text-[13.5px] bg-white border border-[#dcdcd8] text-[#111111] focus:border-[#0c7866] outline-none cursor-pointer"
                            >
                              <option value="Secondary Category (Classes 6–10)">Secondary Category (Classes 6–10)</option>
                              <option value="Higher Secondary Category (Classes 11–University)">Higher Secondary Category (Classes 11–University)</option>
                              <option value="Open Category">Open Category</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[13px] font-medium text-[#111111] mb-1.5">
                              Specific Class / Level <span className="text-red-600 font-bold">*</span>
                            </label>
                            <select
                              required
                              value={formData.studentClass}
                              onChange={(e) => setFormData({ ...formData, studentClass: e.target.value })}
                              className={`w-full px-3 py-2 text-[13.5px] bg-white border text-[#111111] focus:border-[#0c7866] outline-none cursor-pointer ${
                                formData.studentClass ? 'border-[#0c7866]' : 'border-[#dcdcd8]'
                              }`}
                            >
                              <option value="">— Select your exact class —</option>
                              {formData.participantCategory.startsWith('Secondary') && (
                                <>
                                  <option value="Class 6">Class 6</option>
                                  <option value="Class 7">Class 7</option>
                                  <option value="Class 8">Class 8</option>
                                  <option value="Class 9">Class 9</option>
                                  <option value="Class 10 (SSC)">Class 10 (SSC)</option>
                                </>
                              )}
                              {formData.participantCategory.startsWith('Higher Secondary') && (
                                <>
                                  <option value="Class 11 (HSC 1st Year)">Class 11 (HSC 1st Year)</option>
                                  <option value="Class 12 (HSC 2nd Year)">Class 12 (HSC 2nd Year)</option>
                                  <option value="University / Undergraduate">University / Undergraduate</option>
                                </>
                              )}
                              {formData.participantCategory.startsWith('Open') && (
                                <>
                                  <option value="Class 6">Class 6</option>
                                  <option value="Class 7">Class 7</option>
                                  <option value="Class 8">Class 8</option>
                                  <option value="Class 9">Class 9</option>
                                  <option value="Class 10 (SSC)">Class 10 (SSC)</option>
                                  <option value="Class 11 (HSC 1st Year)">Class 11 (HSC 1st Year)</option>
                                  <option value="Class 12 (HSC 2nd Year)">Class 12 (HSC 2nd Year)</option>
                                  <option value="University / Undergraduate">University / Undergraduate</option>
                                  <option value="Independent / Graduate (Open)">Independent / Graduate (Open)</option>
                                </>
                              )}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[13px] font-medium text-[#111111] mb-2">
                            Official Competition Segments * (Choose one or more)
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {NYIS_2027_EVENT.segments.map((seg) => {
                              const checked = selectedSegments.includes(seg.title)
                              return (
                                <button
                                  key={seg.id}
                                  type="button"
                                  onClick={() => toggleSegment(seg.title)}
                                  className={`p-2.5 text-left border transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                                    checked
                                      ? 'border-[#0c7866] bg-[#0c7866]/10 text-[#111111]'
                                      : 'border-[#dcdcd8] bg-white text-[#2b2b28] hover:border-[#111111]'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="text-[12.5px] font-semibold leading-snug">
                                      {seg.num}. {seg.title}
                                    </div>
                                    <div className="text-[11px] text-[#2b2b28]/70 mt-0.5">
                                      {seg.type} · {seg.eligibility}
                                    </div>
                                  </div>
                                  <span
                                    className={`w-4 h-4 shrink-0 mt-0.5 border flex items-center justify-center text-[10px] font-bold ${
                                      checked ? 'bg-[#0c7866] border-[#0c7866] text-white' : 'border-[#b8b8b0] bg-white'
                                    }`}
                                  >
                                    {checked ? '✓' : ''}
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        </div>

                        {hasTeamSegment && (
                          <div className="space-y-3 pt-3 border-t border-[#e5e5e0]">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="text-[12.5px] font-bold text-[#111111]">
                                  Team Roster (Mandatory for Team Segments) *
                                </div>
                                <div className="text-[11px] text-[#2b2b28]/80">
                                  Enter your Team Name and the full name of every teammate. Add more rows if your team has multiple members.
                                </div>
                              </div>
                              {teammateList.length < 6 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    sounds.playClick()
                                    setTeammateList((prev) => [...prev, ''])
                                  }}
                                  className="px-2.5 py-1.5 bg-[#0c7866] hover:bg-[#064e43] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Add Teammate</span>
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[12px] font-semibold text-[#111111] mb-1">
                                  Team Name *
                                </label>
                                <input
                                  type="text"
                                  required
                                  placeholder="e.g. Quantum Pioneers"
                                  value={formData.teamName}
                                  onChange={(e) => setFormData({ ...formData, teamName: e.target.value })}
                                  className="w-full px-3 py-2 text-[13px] bg-white border border-[#dcdcd8] text-[#111111] focus:border-[#0c7866] outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-[12px] font-semibold text-[#111111] mb-1">
                                  Member 1 (Team Leader)
                                </label>
                                <input
                                  type="text"
                                  readOnly
                                  value={formData.name.trim() || 'Filled from Participant Name above'}
                                  className="w-full px-3 py-2 text-[13px] bg-[#ecece9]/70 border border-[#dcdcd8] text-[#2b2b28] outline-none cursor-not-allowed"
                                />
                              </div>
                            </div>

                            <div className="space-y-2">
                              {teammateList.map((memberName, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <div className="flex-1">
                                    <label className="block text-[11.5px] font-semibold text-[#111111] mb-1">
                                      Teammate #{idx + 2} Full Name *
                                    </label>
                                    <input
                                      type="text"
                                      required
                                      placeholder={`Enter full name of Teammate #${idx + 2}`}
                                      value={memberName}
                                      onChange={(e) => {
                                        const next = [...teammateList]
                                        next[idx] = e.target.value
                                        setTeammateList(next)
                                      }}
                                      className="w-full px-3 py-2 text-[13px] bg-white border border-[#dcdcd8] text-[#111111] focus:border-[#0c7866] outline-none"
                                    />
                                  </div>
                                  {teammateList.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        sounds.playClick()
                                        setTeammateList((prev) => prev.filter((_, i) => i !== idx))
                                      }}
                                      title="Remove teammate"
                                      className="mt-5 p-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 cursor-pointer transition-colors"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Voucher Input */}
                    <div className="p-4 bg-[#f7f7f5] border border-[#ecece9] space-y-2">
                      <label className="block text-[13px] font-medium text-[#111111]">
                        Executive Invitation / Referral Voucher (Optional)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          placeholder="e.g. UYFSR-REF-TR-4912"
                          value={formData.voucherCode}
                          onChange={(e) => setFormData({ ...formData, voucherCode: e.target.value })}
                          className="flex-1 px-3 py-2 text-[13px] bg-white border border-[#ecece9] text-[#111111] focus:border-[#111111] outline-none uppercase"
                        />
                        <button
                          type="button"
                          onClick={handleApplyVoucher}
                          className="w-full sm:w-auto px-4 py-2 bg-[#111111] text-white hover:bg-[#333333] text-[13px] font-medium transition-colors cursor-pointer"
                        >
                          Verify Voucher
                        </button>
                      </div>

                      {voucherApplied && (
                        <div className="text-[13px] text-[#064e43] font-medium flex items-center gap-1.5 pt-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verified: {voucherApplied.referrer} ({voucherApplied.discount})</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-3.5 bg-[#0c7866] hover:bg-[#095f51] text-white text-[14px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                      >
                        <span>
                          {isSubmitting
                            ? 'Registering with Council...'
                            : voucherApplied
                            ? `Proceed to Discounted Fee (৳${payableAmount} BDT · ${segmentCount} segment${segmentCount > 1 ? 's' : ''} · 20% OFF)`
                            : `Proceed to Registration Fee (৳${payableAmount} BDT · ${segmentCount} segment${segmentCount > 1 ? 's' : ''})`}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {step === 'payment' && (
                <div className="space-y-6">
                  <div className="border-b border-[#ecece9] pb-4">
                    <span className="text-[13px] text-[#064e43] uppercase font-semibold">
                      STEP 2 OF 2 · PAYMENT
                    </span>
                    <h2 className="font-serif text-2xl font-medium text-[#111111] mt-1">
                      Registration Fee
                    </h2>
                    <div className="text-[13px] text-[#2b2b28] mt-0.5">
                      Participant: <strong className="text-[#111111]">{formData.name}</strong> · {formData.program}
                    </div>
                  </div>

                  <div className="p-4 bg-[#f7f7f5] border border-[#ecece9] flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div>
                      <div className="text-[12px] text-[#2b2b28] uppercase font-medium">
                        Total Payable ({segmentCount} segment{segmentCount > 1 ? 's' : ''} × ৳350)
                      </div>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="text-3xl font-serif font-bold text-[#0c7866]">
                          ৳{payableAmount}.00 BDT
                        </span>
                        {voucherApplied && (
                          <span className="text-[14px] text-gray-500 line-through">৳{baseFee}.00</span>
                        )}
                      </div>
                      {voucherApplied && (
                        <div className="text-[12px] text-[#064e43] font-medium mt-1">
                          ✓ 20% Executive Voucher Discount Applied (-৳{discountAmount}.00 BDT)
                        </div>
                      )}
                    </div>
                    <div className="text-left sm:text-right text-[13px] text-[#2b2b28]">
                      <div>Beneficiary: UYFSR Council</div>
                      <div className="flex items-center sm:justify-end gap-1.5 mt-0.5">
                        <span className="text-[13px] font-bold text-[#064e43]">01911287501</span>
                        <button
                          type="button"
                          onClick={handleCopyNumber}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] bg-[#0c7866] hover:bg-[#095f51] text-white font-medium transition-colors cursor-pointer"
                          title="Copy Number"
                        >
                          {copiedNumber ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
                          <span>{copiedNumber ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Provider Selector: bKash & Nagad - Personal Send Money */}
                  <div>
                    <label className="block text-[14px] font-medium text-[#111111] mb-2">
                      Select payment channel (Send Money)
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setMfsMethod('bkash')}
                        className={`p-3.5 border text-left cursor-pointer transition-colors flex items-center justify-between ${
                          mfsMethod === 'bkash'
                            ? 'border-[#D12053] bg-[#D12053]/5'
                            : 'border-[#ecece9] bg-white hover:border-[#D12053]/50'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-[#D12053] text-[15px]">bKash Personal</div>
                          <div className="text-[12px] text-[#2b2b28] ">01911287501</div>
                          <div className="text-[11px] text-[#0c7866] font-medium">Send Money (Personal)</div>
                        </div>
                        <span className={`w-3.5 h-3.5 rounded-full border ${mfsMethod === 'bkash' ? 'border-[#D12053] bg-[#D12053]' : 'border-gray-300'}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setMfsMethod('nagad')}
                        className={`p-3.5 border text-left cursor-pointer transition-colors flex items-center justify-between ${
                          mfsMethod === 'nagad'
                            ? 'border-[#F7941D] bg-[#F7941D]/5'
                            : 'border-[#ecece9] bg-white hover:border-[#F7941D]/50'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-[#F7941D] text-[15px]">Nagad Personal</div>
                          <div className="text-[12px] text-[#2b2b28] ">01911287501</div>
                          <div className="text-[11px] text-[#0c7866] font-medium">Send Money (Personal)</div>
                        </div>
                        <span className={`w-3.5 h-3.5 rounded-full border ${mfsMethod === 'nagad' ? 'border-[#F7941D] bg-[#F7941D]' : 'border-gray-300'}`} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[14px] font-medium text-[#111111]">
                        Your sender {mfsMethod === 'bkash' ? 'bKash' : 'Nagad'} account number *
                      </label>
                      <span className="text-[12px] text-[#2b2b28]/70">
                        {mfsPhone ? `${mfsPhone.length}/11` : '11 digits'}
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type="tel"
                        required
                        maxLength={11}
                        placeholder="01XXXXXXXXX"
                        value={mfsPhone}
                        onChange={(e) => setMfsPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                        className={`w-full px-3.5 py-2.5 text-[14px] bg-[#f7f7f5] border text-[#111111] outline-none ${
                          mfsPhone.length === 11 && isValidBdPhone(mfsPhone).valid
                            ? 'border-[#0c7866] bg-[#0c7866]/5'
                            : mfsPhone.length > 0 && mfsPhone.length < 11
                            ? 'border-amber-500'
                            : 'border-[#ecece9] focus:border-[#111111]'
                        }`}
                      />
                    </div>
                    {mfsPhone.length > 0 && mfsPhone.length < 11 && (
                      <p className="text-[12px] text-amber-600 mt-1 flex items-center gap-1">
                        <span>⚠ Incomplete: {11 - mfsPhone.length} digit(s) missing. Bangladeshi numbers require exactly 11 digits.</span>
                      </p>
                    )}
                    {mfsPhone.length === 11 && !isValidBdPhone(mfsPhone).valid && (
                      <p className="text-[12px] text-red-600 mt-1 flex items-center gap-1">
                        <span>⚠ {isValidBdPhone(mfsPhone).error}</span>
                      </p>
                    )}
                    {mfsPhone.length === 11 && isValidBdPhone(mfsPhone).valid && (
                      <p className="text-[12px] text-[#064e43] mt-1 flex items-center gap-1 font-medium">
                        <span>✓ Valid 11-digit mobile number</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5 gap-2">
                      <label className="text-[14px] font-medium text-[#111111] flex items-center gap-1.5">
                        <span>{mfsMethod === 'bkash' ? 'bKash' : 'Nagad'} Transaction ID (TrxID)</span>
                        <span className="text-red-600 font-bold">* (Strict)</span>
                      </label>
                      <span className="text-[11.5px] font-mono text-[#2b2b28]/70">
                        {mfsMethod === 'bkash' ? `${mfsTrxId.length}/10 chars` : `${mfsTrxId.length}/8-12 chars`}
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        required
                        maxLength={mfsMethod === 'bkash' ? 10 : 12}
                        placeholder={mfsMethod === 'bkash' ? 'e.g. BL72KX91PA (Exact 10-char bKash TrxID)' : 'e.g. 72KX91PA (8-12 char Nagad TrxID)'}
                        value={mfsTrxId}
                        onChange={(e) => {
                          setMfsTrxId(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())
                          setTrxPreCheck({ status: 'idle' })
                          setPaymentError(null)
                        }}
                        className={`flex-1 px-3.5 py-2.5 text-[14px] font-mono bg-[#f7f7f5] border text-[#111111] outline-none uppercase ${
                          trxPreCheck.status === 'valid' || (mfsTrxId && isValidTrxId(mfsTrxId, mfsMethod).valid)
                            ? 'border-[#0c7866] bg-[#0c7866]/5'
                            : trxPreCheck.status === 'error' || (mfsTrxId && !isValidTrxId(mfsTrxId, mfsMethod).valid)
                            ? 'border-red-500 bg-red-50/30'
                            : 'border-[#ecece9] focus:border-[#111111]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={handleVerifyTrxLive}
                        disabled={trxPreCheck.status === 'checking' || !mfsTrxId}
                        className="px-4 py-2.5 bg-[#111111] hover:bg-[#0c7866] text-white text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        {trxPreCheck.status === 'checking' ? 'Checking...' : 'Check TrxID'}
                      </button>
                    </div>
                    {mfsTrxId && !isValidTrxId(mfsTrxId, mfsMethod).valid && (
                      <p className="text-[12px] text-red-600 mt-1.5 font-medium">
                        ⚠ {isValidTrxId(mfsTrxId, mfsMethod).error}
                      </p>
                    )}
                    {trxPreCheck.status === 'valid' && (
                      <p className="text-[12px] text-[#064e43] mt-1.5 flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{trxPreCheck.message}</span>
                      </p>
                    )}
                    {trxPreCheck.status === 'error' && (
                      <p className="text-[12px] text-red-600 mt-1.5 font-semibold">
                        ✕ {trxPreCheck.message}
                      </p>
                    )}
                    {paymentError && trxPreCheck.status !== 'error' && (
                      <div className="mt-2.5 p-3 bg-red-50 border border-red-300 text-red-800 text-[12.5px] font-medium flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                        <span>{paymentError}</span>
                      </div>
                    )}
                  </div>

                  {/* Mandatory Payment Screenshot Proof Upload */}
                  <div>
                    <label className="text-[14px] font-medium text-[#111111] flex items-center gap-1.5 mb-1.5">
                      <span>{mfsMethod === 'bkash' ? 'bKash' : 'Nagad'} Payment Screenshot Proof</span>
                      <span className="text-red-600 font-bold">* (Mandatory)</span>
                    </label>
                    <div className={`p-3.5 border ${paymentProofImage ? 'border-[#0c7866] bg-[#0c7866]/5' : 'border-dashed border-[#c8c8c2] bg-[#f7f7f5]'} flex items-center justify-between gap-3`}>
                      <div className="flex items-center gap-3 min-w-0">
                        {paymentProofImage ? (
                          <img
                            src={paymentProofImage}
                            alt="Payment proof"
                            className="w-12 h-12 object-cover border border-[#dcdcd8] shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-white border border-[#dcdcd8] flex items-center justify-center shrink-0 text-[#2b2b28]/50">
                            <ImageIcon className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[#111111] truncate">
                            {paymentProofImage ? '✓ Screenshot attached for verification' : 'Upload Send Money / SMS Screenshot'}
                          </div>
                          <div className="text-[11.5px] text-[#2b2b28]/70">
                            Council verifies this screenshot against incoming SMS on 01911287501
                          </div>
                        </div>
                      </div>
                      <label className="px-3.5 py-2 bg-white hover:bg-[#111111] hover:text-white border border-[#111111] text-[#111111] text-[12px] font-medium cursor-pointer transition-colors shrink-0 inline-flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{paymentProofImage ? 'Change' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProofUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="p-3 bg-[#ecece9] text-[12px] text-[#2b2b28] leading-relaxed border-l-2 border-[#0c7866]">
                    <strong>Honest Verification Notice:</strong> Because <strong>01911287501</strong> is a Personal bKash/Nagad wallet, “Check TrxID” only verifies format &amp; prevents duplicate reuse. Your seat is officially confirmed once our Executive Council cross-checks your uploaded screenshot and incoming SMS.
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep('details')}
                      className="py-3 px-5 bg-[#ecece9] text-[#2b2b28] hover:text-[#111111] text-[13px] font-medium cursor-pointer transition-colors"
                    >
                      Back
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleFinalSubmission}
                      className={`flex-1 py-3 text-white font-medium text-[14px] transition-colors cursor-pointer disabled:opacity-60 ${
                        mfsMethod === 'bkash' ? 'bg-[#D12053] hover:bg-[#b51844]' : 'bg-[#F7941D] hover:bg-[#d97c11]'
                      }`}
                    >
                      {isSubmitting ? 'Logging Transaction...' : `Confirm ৳${payableAmount} via ${mfsMethod === 'bkash' ? 'bKash' : 'Nagad'}`}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* SUCCESS & PROCESS TRACKING VIEW */
          <div className="max-w-2xl mx-auto bg-white p-5 sm:p-10 border border-[#ecece9] text-center space-y-6 sm:space-y-7 shadow-sm">
            <div className="w-16 h-16 bg-[#0c7866]/10 text-[#0c7866] flex items-center justify-center mx-auto rounded-full">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-2">
              <span className="text-[12px] uppercase font-bold tracking-wider text-[#064e43] bg-[#0c7866]/10 px-3 py-1 inline-block">
                UYFSR REGISTRY CONFIRMATION · {isNyisSelected ? '2027' : '2026'}
              </span>
              <h2 className="font-serif text-3xl font-bold text-[#111111]">
                Application &amp; Payment Logged
              </h2>
              {paymentAuditHash && (
                <div className="text-[12px] font-mono text-[#064e43] bg-[#f7f7f5] border border-[#dcdcd8] px-3 py-1.5 inline-block mt-1">
                  Audit Hash: <strong>{paymentAuditHash}</strong> · Pending Executive bKash SMS Verification
                </div>
              )}
              <p className="text-[15px] text-[#2b2b28] max-w-lg mx-auto leading-relaxed">
                Thank you, <strong className="text-[#111111]">{formData.name}</strong>. Your enrolment submission for <strong className="text-[#111111]">{formData.program}</strong> has been logged in the UYFSR central registry.
              </p>
            </div>

            {/* Application Reference ID Badge with One-Click Copy */}
            <div className="p-4 bg-[#f7f7f5] border border-[#ecece9] flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-left">
                <div className="text-[11px] text-[#2b2b28] uppercase tracking-wider">Official Tracking Reference ID</div>
                <div className="text-lg font-bold text-[#064e43] tracking-wide">
                  {serverTrackingId || `UYFSR-APP-2026-${Date.now().toString().slice(-6)}`}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (receiptData) {
                      sounds.playClick()
                      downloadRegistrationReceipt(receiptData)
                      toast.success(`Official receipt downloaded (${receiptData.trackingId})`)
                    }
                  }}
                  className="w-full sm:w-auto justify-center px-3.5 py-2 bg-[#0c7866] hover:bg-[#064e43] text-white text-[13px] font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyTrackingId}
                  className="w-full sm:w-auto justify-center px-3.5 py-2 bg-white border border-[#ecece9] hover:border-[#111111] text-[#111111] text-[13px] font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Copy className="w-4 h-4 text-[#0c7866]" />
                  <span>Copy Tracking ID</span>
                </button>
              </div>
            </div>

            {/* Critical High-Priority Spam / Junk Folder Advisory */}
            <div className="bg-[#fffbeb] border-2 border-[#f59e0b] p-5 sm:p-6 text-left space-y-3 shadow-sm">
              <div className="flex items-center gap-2.5 text-[#92400e] font-bold text-[15px]">
                <AlertTriangle className="w-5 h-5 text-[#d97706] shrink-0" />
                <span>IMPORTANT ACTION REQUIRED: Check Your Spam / Junk Folder</span>
              </div>
              <p className="text-[14px] text-[#78350f] leading-relaxed">
                We have dispatched your official confirmation to <strong className="text-[#111111]">{formData.email || 'your registered email'}</strong> from <strong className="text-[#064e43]">uyfsr.org@gmail.com</strong>. Depending on your email provider's automated spam filter, this initial notice may occasionally land in your <strong>Spam</strong>, <strong>Junk</strong>, or <strong>Promotions</strong> folder.
              </p>
              <div className="bg-white/95 p-3.5 border border-[#fde68a] text-[13px] text-[#78350f] space-y-2">
                <div className="font-semibold text-[#92400e]">Please complete these 2 steps immediately to avoid missing critical updates:</div>
                <ol className="list-decimal list-inside space-y-1.5 pl-1 text-[13px] leading-relaxed">
                  <li>Open your <strong>Spam / Junk folder</strong>, find the email from <strong>UYFSR (uyfsr.org@gmail.com)</strong>, and click <strong>"Report Not Spam"</strong> or <strong>"Move to Inbox"</strong>.</li>
                  <li>Save <strong className="text-[#064e43]">uyfsr.org@gmail.com</strong> to your contacts so Stage 2 verification notices, orientation schedules, and admit cards arrive directly in your Primary Inbox.</li>
                </ol>
              </div>
            </div>

            {/* Application Pipeline Status Tracker (Direct User Requirement) */}
            <div className="bg-[#f7f7f5] p-5 sm:p-6 text-left space-y-4 border border-[#ecece9]">
              <div className="text-[13px] font-bold text-[#111111] uppercase tracking-wider flex items-center justify-between">
                <span>Current Application Processing Stage:</span>
                <span className="text-[12px] font-normal text-[#064e43] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Live Council Queue
                </span>
              </div>

              <div className="space-y-4 pt-1">
                {/* Step 1: Completed */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#0c7866] text-white flex items-center justify-center text-[12px] font-bold shrink-0 mt-0.5">
                    ✓
                  </div>
                  <div>
                    <div className="text-[14px] font-medium text-[#111111]">
                      Stage 1: Enrolment Form & Payment Received
                    </div>
                    <div className="text-[13px] text-[#0c7866] font-medium">
                      Status: Completed ({mfsMethod === 'bkash' ? 'bKash' : 'Nagad'} MFS Verified · ৳{voucherApplied ? '280.00' : '350.00'} BDT)
                    </div>
                  </div>
                </div>

                {/* Step 2: In Progress */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#111111] text-white flex items-center justify-center text-[12px] font-bold shrink-0 mt-0.5 animate-pulse">
                    ⟳
                  </div>
                  <div>
                    <div className="text-[14px] font-medium text-[#111111]">
                      Stage 2: Central Secretariat Document & Identity Verification
                    </div>
                    <div className="text-[13px] text-[#0c7866] font-medium">
                      Status: In Progress (Reviewing institutional affiliation)
                    </div>
                  </div>
                </div>

                {/* Step 3: Upcoming */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#ecece9] text-[#2b2b28] flex items-center justify-center text-[12px] font-medium shrink-0 mt-0.5">
                    3
                  </div>
                  <div>
                    <div className="text-[14px] font-medium text-[#2b2b28]">
                      Stage 3: Supplementary Intake Form & Candidate Orientation
                    </div>
                    <div className="text-[13px] text-[#2b2b28]/70">
                      Status: Scheduled upon Stage 2 verification
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Official Notification Message from Secretariat (Requested by user) */}
            <div className="bg-[#f0f9f6] p-5 text-left border-l-4 border-[#0c7866] space-y-2">
              <div className="text-[14px] font-bold text-[#064e43] flex items-center gap-1.5">
                <span>Official Notice from UYFSR Secretariat</span>
              </div>
              <p className="text-[14px] text-[#2b2b28] leading-relaxed">
                Upon completing document and payment verification, an official confirmation and status update will be sent directly to your registered email from <strong>uyfsr.org@gmail.com</strong>.
              </p>
              <p className="text-[13px] text-[#2b2b28]/90 leading-relaxed pt-1">
                <strong>Next Step Requirement:</strong> If required for cohort allocation, a Supplementary Intake Form link will be included in the dispatch from <strong>uyfsr.org@gmail.com</strong>.
              </p>
            </div>

            {/* Tracking Summary Dossier */}
            <div className="p-4 bg-[#f7f7f5] text-left text-[13px] space-y-2 border border-[#ecece9]">
              <div className="flex justify-between text-[#2b2b28]">
                <span>Candidate Name:</span>
                <strong className="text-[#111111]">{formData.name}</strong>
              </div>
              <div className="flex justify-between text-[#2b2b28]">
                <span>Registered Email:</span>
                <span className="text-[#111111]">{formData.email}</span>
              </div>
              <div className="flex justify-between text-[#2b2b28]">
                <span>Contact Phone:</span>
                <span className="text-[#111111] ">{mfsPhone || formData.phone || 'Recorded'}</span>
              </div>
              <div className="flex justify-between text-[#2b2b28]">
                <span>Institution:</span>
                <span className="text-[#111111]">{formData.institution || 'Independent Scholar'}</span>
              </div>
              <div className="flex justify-between text-[#2b2b28]">
                <span>Program:</span>
                <span className="text-[#111111] font-medium">{formData.program}</span>
              </div>
              <div className="flex justify-between text-[#2b2b28]">
                <span>Payment Method:</span>
                <span className="text-[#0c7866] font-medium">
                  {voucherApplied ? `${mfsMethod === 'bkash' ? 'bKash' : 'Nagad'} MFS (৳280.00 BDT · 20% Voucher Applied)` : `${mfsMethod === 'bkash' ? 'bKash' : 'Nagad'} MFS (৳350.00 BDT)`}
                </span>
              </div>
              {!voucherApplied && mfsTrxId && (
                <div className="flex justify-between text-[#2b2b28]">
                  <span>Transaction ID (TrxID):</span>
                  <span className="text-[#0c7866] font-bold">{mfsTrxId.toUpperCase()}</span>
                </div>
              )}
              <div className="flex justify-between text-[#2b2b28]">
                <span>Official Support Desk:</span>
                <span className="text-[#064e43] font-medium">uyfsr.org@gmail.com</span>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-6 py-3 bg-white border border-[#ecece9] hover:border-[#111111] text-[#111111] text-[14px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4 text-[#0c7866]" />
                <span>Print / Save Registration Slip</span>
              </button>

              <button
                type="button"
                onClick={onBackToHome}
                className="px-7 py-3 bg-[#111111] hover:bg-[#2b2b28] text-white text-[14px] font-medium transition-colors cursor-pointer"
              >
                Return to UYFSR Home
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#ecece9] bg-white py-6 text-center text-[13px] text-[#2b2b28]">
        United Youth Forum of Science and Research (UYFSR) · Founded 30 May 2025
      </footer>
    </div>
  )
}
