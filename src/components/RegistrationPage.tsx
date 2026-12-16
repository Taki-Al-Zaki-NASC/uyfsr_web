import React, { useState, useEffect } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  ArrowRight,
  Copy,
  Printer,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Upload,
  Image as ImageIcon,
  Download,
  Plus,
  X,
  FileText,
  Camera,
  Cpu,
  Newspaper,
  MailCheck
} from 'lucide-react'
import { sounds } from '../lib/audio'
import confetti from 'canvas-confetti'
import { toast } from 'sonner'
import {
  apiRegisterStudent,
  apiSendRegistrationOtp,
  apiVerifyRegistrationOtp,
  type SegmentSubmissions
} from '../lib/api'
import { isValidBdPhone, isValidEmail, isValidName } from '../lib/validation'
import { compressImageFile } from '../lib/imageUtils'
import { NYIS_2027_EVENT } from '../data/nyis2027'
import { downloadRegistrationReceipt, type RegistrationReceiptData } from '../lib/receiptGenerator'

interface RegistrationPageProps {
  onBackToHome: () => void
  onOpenAmbassador?: () => void
}

export const RegistrationPage: React.FC<RegistrationPageProps> = ({ onBackToHome }) => {
  const [step, setStep] = useState<'details' | 'success'>('details')
  const [receiptData, setReceiptData] = useState<RegistrationReceiptData | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    detailedAddress: '',
    institution: '',
    program: 'National Youth Innovation Summit 2027',
    participantCategory: 'Higher Secondary Category (Classes 11–University)',
    studentClass: '',
    teamName: '',
    ambassadorRef: '',
    notes: ''
  })

  const [selectedSegments, setSelectedSegments] = useState<string[]>(['Science Olympiad'])
  const [teammateList, setTeammateList] = useState<string[]>([''])

  // Segment-specific submission states
  const [submissions, setSubmissions] = useState<SegmentSubmissions>({
    wallMagazineImage: '',
    wallMagazineCaption: '',
    photographyImage: '',
    photographyDevice: 'Mobile Camera',
    photographyCaption: '',
    scifiStoryTitle: '',
    scifiStoryText: '',
    scifiStoryImage: '',
    projectTitle: '',
    projectDescription: '',
    projectImage: '',
    researchPaperTitle: '',
    researchPaperAbstract: '',
    researchPaperFile: '',
    researchPaperFileName: '',
    researchPaperMime: ''
  })

  const [serverTrackingId, setServerTrackingId] = useState('')
  const [auditHash, setAuditHash] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Email OTP verification states
  const [otpChallenge, setOtpChallenge] = useState('')
  const [otpInput, setOtpInput] = useState('')
  const [emailVerificationToken, setEmailVerificationToken] = useState('')
  const [verifiedEmail, setVerifiedEmail] = useState('')
  const [sendingOtp, setSendingOtp] = useState(false)
  const [verifyingOtp, setVerifyingOtp] = useState(false)
  const [otpCooldown, setOtpCooldown] = useState(0)

  const isEmailVerified =
    Boolean(emailVerificationToken) &&
    verifiedEmail.toLowerCase() === formData.email.trim().toLowerCase() &&
    formData.email.trim().length > 0

  useEffect(() => {
    if (otpCooldown <= 0) return
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [otpCooldown])

  const handleSendEmailOtp = async () => {
    if (!isValidEmail(formData.email)) {
      sounds.playClick()
      toast.error('Please enter a valid email address first (e.g. name@gmail.com).')
      return
    }
    setSendingOtp(true)
    sounds.playClick()
    try {
      const res = await apiSendRegistrationOtp({
        email: formData.email.trim(),
        name: formData.name.trim() || undefined,
        program: formData.program
      })
      setOtpChallenge(res.otpChallenge)
      setOtpInput('')
      setEmailVerificationToken('')
      setVerifiedEmail('')
      setOtpCooldown(60)
      sounds.playSuccess()
      toast.success(res.message || '6-digit verification code sent! Check your Inbox or Spam folder.')
    } catch (err: any) {
      toast.error(err?.message || 'Failed to send verification code.')
    } finally {
      setSendingOtp(false)
    }
  }

  const handleVerifyEmailOtp = async () => {
    const cleanCode = otpInput.replace(/\D/g, '').trim()
    if (cleanCode.length !== 6) {
      sounds.playClick()
      toast.error('Please enter the 6-digit verification code sent to your email.')
      return
    }
    if (!otpChallenge) {
      toast.error('Please click "Send Code" first.')
      return
    }
    setVerifyingOtp(true)
    sounds.playClick()
    try {
      const res = await apiVerifyRegistrationOtp({
        email: formData.email.trim(),
        otp: cleanCode,
        otpChallenge
      })
      setEmailVerificationToken(res.emailVerificationToken)
      setVerifiedEmail(res.email)
      sounds.playSuccess()
      toast.success('Email verified successfully!')
    } catch (err: any) {
      toast.error(err?.message || 'Incorrect verification code. Please try again.')
    } finally {
      setVerifyingOtp(false)
    }
  }

  const isNyisSelected = formData.program === 'National Youth Innovation Summit 2027'
  const teamSegmentNames = NYIS_2027_EVENT.segments.filter((s) => s.type === 'Team').map((s) => s.title)
  const hasTeamSegment = selectedSegments.some((title) => teamSegmentNames.includes(title))

  const hasWallMagazine = selectedSegments.includes('Wall Magazine')
  const hasPhotography = selectedSegments.includes('Photography – DSLR & Mobile')
  const hasSciFiStory = selectedSegments.includes('Sci-Fi Story Writing')
  const hasProjectDisplay = selectedSegments.includes('Project Display')
  const hasScientificResearch = selectedSegments.includes('Scientific Research')

  const toggleSegment = (title: string) => {
    sounds.playClick()
    setSelectedSegments((prev) =>
      prev.includes(title) ? prev.filter((item) => item !== title) : [...prev, title]
    )
  }

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'wallMagazineImage' | 'photographyImage' | 'scifiStoryImage' | 'projectImage',
    label: string
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 1800,
        maxHeight: 1800,
        quality: 0.86,
        preserveTransparency: false
      })
      setSubmissions((prev) => ({ ...prev, [field]: compressed }))
      sounds.playSuccess()
      toast.success(`${label} uploaded cleanly!`)
    } catch (err: any) {
      toast.error(err?.message || `Please select a valid image file for ${label}.`)
    } finally {
      e.target.value = ''
    }
  }

  const handleResearchDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const allowedMimes = new Set([
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ])
    const lowerName = file.name.toLowerCase()
    const validExt = lowerName.endsWith('.pdf') || lowerName.endsWith('.doc') || lowerName.endsWith('.docx')
    if (!allowedMimes.has(file.type) && !validExt) {
      toast.error('Please upload a valid PDF, DOC, or DOCX research paper file.')
      e.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Research paper file must be under 5 MB. Please compress the PDF and try again.')
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      let dataUrl = String(reader.result || '')
      // Normalize generic octet-stream MIME if browser didn't detect .docx/.pdf MIME
      if (dataUrl.startsWith('data:application/octet-stream;base64,')) {
        const inferredMime = lowerName.endsWith('.pdf')
          ? 'application/pdf'
          : lowerName.endsWith('.doc')
          ? 'application/msword'
          : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        dataUrl = dataUrl.replace('data:application/octet-stream;base64,', `data:${inferredMime};base64,`)
      }
      setSubmissions((prev) => ({
        ...prev,
        researchPaperFile: dataUrl,
        researchPaperFileName: file.name,
        researchPaperMime: file.type || (lowerName.endsWith('.pdf') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
      }))
      sounds.playSuccess()
      toast.success(`Research paper "${file.name}" attached!`)
    }
    reader.onerror = () => toast.error('Failed to read the document file.')
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handleSubmitRegistration = async (e: React.FormEvent) => {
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

    if (!isEmailVerified) {
      sounds.playClick()
      toast.error('Please verify your email address with the 6-digit code before submitting.')
      return
    }

    const phoneValidation = isValidBdPhone(formData.phone)
    if (!phoneValidation.valid) {
      sounds.playClick()
      toast.error(phoneValidation.error || 'Please enter a valid 11-digit Bangladeshi mobile number (013–019).')
      return
    }

    if (!formData.city.trim()) {
      sounds.playClick()
      toast.error('Please enter your City / District.')
      return
    }

    if (!formData.detailedAddress.trim() || formData.detailedAddress.trim().length < 5) {
      sounds.playClick()
      toast.error('Please enter your Detailed Address (House / Road / Area).')
      return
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
      if (trimmedMembers.length === 0 || trimmedMembers.some((m) => m.length < 2)) {
        sounds.playClick()
        toast.error('Please enter the full name of every teammate (at least 1 teammate is mandatory for Team Segments).')
        return
      }
    }

    // Validate required segment submissions
    if (isNyisSelected && hasWallMagazine && !submissions.wallMagazineImage) {
      sounds.playClick()
      toast.error('Please upload your Wall Magazine image to register for Wall Magazine.')
      return
    }
    if (isNyisSelected && hasPhotography && !submissions.photographyImage) {
      sounds.playClick()
      toast.error('Please upload your Photography entry image to register for Photography.')
      return
    }
    if (isNyisSelected && hasSciFiStory) {
      const hasStoryText = (submissions.scifiStoryText || '').trim().length >= 20
      const hasStoryImg = Boolean(submissions.scifiStoryImage)
      if (!hasStoryText && !hasStoryImg) {
        sounds.playClick()
        toast.error('Please write/paste your Sci-Fi Story (at least 20 characters) or upload your story image.')
        return
      }
    }
    if (isNyisSelected && hasProjectDisplay) {
      const hasTitle = (submissions.projectTitle || '').trim().length >= 2
      const hasDesc = (submissions.projectDescription || '').trim().length >= 15
      const hasImg = Boolean(submissions.projectImage)
      if (!hasTitle || (!hasDesc && !hasImg)) {
        sounds.playClick()
        toast.error('Please provide your Project Title and Project Abstract/Photo for Project Display.')
        return
      }
    }
    if (isNyisSelected && hasScientificResearch) {
      const hasPaperTitle = (submissions.researchPaperTitle || '').trim().length >= 3
      const hasPaperFile = Boolean(submissions.researchPaperFile)
      if (!hasPaperTitle || !hasPaperFile) {
        sounds.playClick()
        toast.error('Please enter your Research Paper Title and upload your PDF / Word document (max 5 MB).')
        return
      }
    }

    setIsSubmitting(true)
    sounds.playClick()

    const formattedTeammates =
      isNyisSelected && hasTeamSegment
        ? teammateList
            .map((m) => m.trim())
            .filter(Boolean)
            .join(', ')
        : undefined

    const activeSubmissions: SegmentSubmissions = {}
    if (hasWallMagazine) {
      activeSubmissions.wallMagazineImage = submissions.wallMagazineImage
      if (submissions.wallMagazineCaption?.trim()) {
        activeSubmissions.wallMagazineCaption = submissions.wallMagazineCaption.trim()
      }
    }
    if (hasPhotography) {
      activeSubmissions.photographyImage = submissions.photographyImage
      activeSubmissions.photographyDevice = submissions.photographyDevice || 'Mobile Camera'
      if (submissions.photographyCaption?.trim()) {
        activeSubmissions.photographyCaption = submissions.photographyCaption.trim()
      }
    }
    if (hasSciFiStory) {
      if (submissions.scifiStoryTitle?.trim()) activeSubmissions.scifiStoryTitle = submissions.scifiStoryTitle.trim()
      if (submissions.scifiStoryText?.trim()) activeSubmissions.scifiStoryText = submissions.scifiStoryText.trim()
      if (submissions.scifiStoryImage) activeSubmissions.scifiStoryImage = submissions.scifiStoryImage
    }
    if (hasProjectDisplay) {
      if (submissions.projectTitle?.trim()) activeSubmissions.projectTitle = submissions.projectTitle.trim()
      if (submissions.projectDescription?.trim()) activeSubmissions.projectDescription = submissions.projectDescription.trim()
      if (submissions.projectImage) activeSubmissions.projectImage = submissions.projectImage
    }
    if (hasScientificResearch) {
      if (submissions.researchPaperTitle?.trim()) activeSubmissions.researchPaperTitle = submissions.researchPaperTitle.trim()
      if (submissions.researchPaperAbstract?.trim()) activeSubmissions.researchPaperAbstract = submissions.researchPaperAbstract.trim()
      if (submissions.researchPaperFile) activeSubmissions.researchPaperFile = submissions.researchPaperFile
      if (submissions.researchPaperFileName) activeSubmissions.researchPaperFileName = submissions.researchPaperFileName
      if (submissions.researchPaperMime) activeSubmissions.researchPaperMime = submissions.researchPaperMime
    }

    const submittedLabels: string[] = []
    if (hasWallMagazine) submittedLabels.push('Wall Magazine Image')
    if (hasPhotography) submittedLabels.push(`Photography (${submissions.photographyDevice || 'Mobile'})`)
    if (hasSciFiStory) submittedLabels.push('Sci-Fi Story')
    if (hasProjectDisplay) submittedLabels.push(`Project Display: ${submissions.projectTitle || 'Submitted'}`)
    if (hasScientificResearch) submittedLabels.push(`Scientific Research: ${submissions.researchPaperFileName || submissions.researchPaperTitle || 'PDF/DOC'}`)

    try {
      const res = await apiRegisterStudent({
        name: formData.name.trim(),
        email: formData.email.trim(),
        emailVerificationToken,
        phone: phoneValidation.normalized,
        city: formData.city.trim(),
        detailedAddress: formData.detailedAddress.trim(),
        institution: formData.institution.trim() || 'Independent Scholar',
        program: formData.program,
        category: isNyisSelected ? formData.participantCategory : undefined,
        participantCategory: isNyisSelected ? formData.participantCategory : undefined,
        studentClass: isNyisSelected ? formData.studentClass.trim() : undefined,
        segments: isNyisSelected ? selectedSegments : undefined,
        teamName: isNyisSelected && hasTeamSegment ? formData.teamName.trim() : undefined,
        teamMembers: formattedTeammates,
        submissions: Object.keys(activeSubmissions).length > 0 ? activeSubmissions : undefined,
        ambassadorRef: formData.ambassadorRef.trim() || undefined,
        notes: formData.notes.trim() || undefined
      })

      setServerTrackingId(res.trackingId)
      setAuditHash(res.paymentAuditHash || '')

      const builtReceipt: RegistrationReceiptData = {
        trackingId: res.trackingId,
        auditHash: res.paymentAuditHash || '',
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: phoneValidation.normalized,
        institution: formData.institution.trim() || 'Independent Scholar',
        studentClass: isNyisSelected ? formData.studentClass.trim() : undefined,
        category: isNyisSelected ? formData.participantCategory : undefined,
        program: formData.program,
        segments: isNyisSelected ? selectedSegments : undefined,
        teamName: isNyisSelected && hasTeamSegment ? formData.teamName.trim() : undefined,
        teamMembers: formattedTeammates,
        submittedEntries: submittedLabels.length > 0 ? submittedLabels : undefined,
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
      try {
        downloadRegistrationReceipt(builtReceipt)
      } catch {
        // User can click Download Receipt on the confirmation screen
      }
      toast.success('Registration confirmed & official receipt downloaded!')
    } catch (err: any) {
      sounds.playClick()
      toast.error(err?.message || 'Registration could not be completed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCopyTrackingId = () => {
    const idToCopy = serverTrackingId || `UYFSR-APP-2027-${Date.now().toString().slice(-6)}`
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
              <span>Return to Website</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-[#0c7866] text-white font-serif font-bold text-[15px] flex items-center justify-center rounded-xs shrink-0">
              U
            </div>
            <div className="text-left leading-tight">
              <div className="font-serif font-bold text-[15px] text-[#111111]">UYFSR</div>
              <div className="text-[10.5px] text-[#064e43] uppercase font-semibold tracking-wider">Official Enrolment</div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-7 sm:py-12">
        {step === 'details' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Column: Event Info */}
            <div className="lg:col-span-5 text-left space-y-6">
              <div>
                <span className="text-[13px] text-[#064e43] uppercase font-semibold">
                  Official Enrolment · NYIS 2027
                </span>
                <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#111111] mt-1 leading-tight">
                  Register for National Youth Innovation Summit 2027
                </h1>
                <p className="text-[14.5px] text-[#2b2b28] mt-3 leading-relaxed">
                  5–6 February 2027 · Isfendiar Zahed Hasan Auditorium, Bishwo Shahitto Kendro, Dhaka. Join nationwide innovators across 7 Solo Olympiads &amp; Competitions and 3 Team Segments.
                </p>
              </div>

              <div className="p-5 bg-white border border-[#ecece9] space-y-3 text-[13.5px]">
                <div className="font-semibold text-[#111111]">What your registration includes</div>
                <ul className="space-y-2 text-[#2b2b28]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0c7866] shrink-0 mt-0.5" />
                    <span>Eligibility across Solo Olympiads, Creative Contests &amp; Team Exhibitions</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0c7866] shrink-0 mt-0.5" />
                    <span>Instant downloadable Official NYIS 2027 Registration Receipt &amp; Tracking ID</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0c7866] shrink-0 mt-0.5" />
                    <span>Direct evaluation by UYFSR Academic Jury &amp; university researchers</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0c7866] shrink-0 mt-0.5" />
                    <span>Official UYFSR Participant Credential Pass &amp; verified certificate</span>
                  </li>
                </ul>
              </div>

              <div className="p-5 bg-[#ecece9] text-[13px] text-[#2b2b28] space-y-2 border-l-4 border-[#0c7866]">
                <div className="font-semibold text-[#111111] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#0c7866]" />
                  <span>Direct Segment Submissions</span>
                </div>
                <p className="leading-relaxed">
                  Applicants for <strong>Wall Magazine</strong>, <strong>Photography</strong>, <strong>Sci-Fi Story Writing</strong>, and <strong>Project Display</strong> can upload their entries directly inside this form for high-resolution jury inspection.
                </p>
              </div>
            </div>

            {/* Right Column: Registration Form */}
            <div className="lg:col-span-7 bg-white p-5 sm:p-10 border border-[#ecece9]">
              <h2 className="font-serif text-2xl font-medium text-[#111111] mb-2">
                Participant Information
              </h2>
              <p className="text-[14px] text-[#2b2b28] mb-6">
                Please provide accurate contact details for official check-in credentials.
              </p>

              <form onSubmit={handleSubmitRegistration} className="space-y-5 text-left">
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
                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="block text-[14px] font-medium text-[#111111]">
                        Email address *
                      </label>
                      {isEmailVerified ? (
                        <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#064e43] bg-[#0c7866]/15 px-2 py-0.5">
                          <MailCheck className="w-3.5 h-3.5 text-[#0c7866]" />
                          <span>Email Verified</span>
                        </span>
                      ) : (
                        <span className="text-[11.5px] text-[#2b2b28]/75">Verification required</span>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="email"
                        required
                        placeholder="student@gmail.com"
                        value={formData.email}
                        onChange={(e) => {
                          const nextEmail = e.target.value
                          setFormData({ ...formData, email: nextEmail })
                          if (nextEmail.trim().toLowerCase() !== verifiedEmail.toLowerCase()) {
                            setEmailVerificationToken('')
                            setVerifiedEmail('')
                            setOtpChallenge('')
                            setOtpInput('')
                          }
                        }}
                        className={`flex-1 px-3.5 py-2.5 text-[14px] bg-[#f7f7f5] border text-[#111111] outline-none ${
                          isEmailVerified
                            ? 'border-[#0c7866] bg-[#0c7866]/5'
                            : 'border-[#ecece9] focus:border-[#111111]'
                        }`}
                      />
                      {!isEmailVerified && (
                        <button
                          type="button"
                          onClick={handleSendEmailOtp}
                          disabled={sendingOtp || otpCooldown > 0}
                          className="w-full sm:w-auto px-4 py-2.5 bg-[#111111] hover:bg-[#0c7866] text-white text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          {sendingOtp
                            ? 'Sending...'
                            : otpCooldown > 0
                            ? `Resend (${otpCooldown}s)`
                            : otpChallenge
                            ? 'Resend Code'
                            : 'Send Verification Code'}
                        </button>
                      )}
                    </div>

                    {otpChallenge && !isEmailVerified && (
                      <div className="mt-2.5 p-3.5 bg-[#f0fdf4] border border-[#0c7866]/40 space-y-2">
                        <div className="text-[12px] text-[#064e43] font-medium">
                          Enter the 6-digit code sent from <strong>uyfsr.org@gmail.com</strong> (check Inbox or Spam folder):
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="Enter 6-digit code"
                            value={otpInput}
                            onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            className="flex-1 px-3 py-2 text-[14px] font-mono tracking-[0.2em] bg-white border border-[#0c7866]/50 text-[#111111] focus:border-[#0c7866] outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleVerifyEmailOtp}
                            disabled={verifyingOtp || otpInput.length !== 6}
                            className="w-full sm:w-auto px-4 py-2 bg-[#0c7866] hover:bg-[#064e43] text-white text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                          >
                            {verifyingOtp ? 'Verifying...' : 'Verify Email'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[14px] font-medium text-[#111111]">
                        Contact phone number *
                      </label>
                      <span className="text-[12px] text-[#2b2b28]/70">
                        {formData.phone ? `${formData.phone.length}/11` : '11 digits'}
                      </span>
                    </div>
                    <input
                      type="tel"
                      required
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
                      School or College *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Adamjee Cantonment College"
                      value={formData.institution}
                      onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-[14px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#111111] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[14px] font-medium text-[#111111] mb-1.5">
                      City / District *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dhaka, Chattogram, Rajshahi"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-[14px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#111111] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[14px] font-medium text-[#111111] mb-1.5">
                      Detailed Address *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="House / Road / Area / Thana"
                      value={formData.detailedAddress}
                      onChange={(e) => setFormData({ ...formData, detailedAddress: e.target.value })}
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
                      <option value="National Youth Innovation Summit 2027">
                        National Youth Innovation Summit 2027 (5–6 Feb 2027)
                      </option>
                    </select>
                  </div>
                </div>

                {/* NYIS 2027 Category, Specific Class, Segments & Team Roster */}
                {isNyisSelected && (
                  <div className="p-4 sm:p-5 bg-[#f7f7f5] border border-[#dcdcd8] space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e5e0] pb-2.5">
                      <div className="text-[12px] font-bold uppercase tracking-wider text-[#064e43]">
                        NYIS 2027 Category &amp; Competition Segments
                      </div>
                      <span className="text-[11px] font-medium text-[#2b2b28]">
                        5–6 Feb 2027 · Bishwo Shahitto Kendro, Dhaka
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[13px] font-semibold text-[#111111] mb-1.5">
                          Participant Category *
                        </label>
                        <select
                          value={formData.participantCategory}
                          onChange={(e) => setFormData({ ...formData, participantCategory: e.target.value })}
                          className="w-full px-3 py-2.5 text-[13.5px] bg-white border border-[#dcdcd8] text-[#111111] focus:border-[#0c7866] outline-none cursor-pointer"
                        >
                          <option value="Secondary Category (Classes 6–10)">
                            Secondary Category (Classes 6–10)
                          </option>
                          <option value="Higher Secondary Category (Classes 11–University)">
                            Higher Secondary Category (Classes 11–University)
                          </option>
                          <option value="Open Category">
                            Open Category (Art, Speech, Sci-Fi, Photography)
                          </option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[13px] font-semibold text-[#111111] mb-1.5">
                          Specific Class / Academic Level *
                        </label>
                        <select
                          required
                          value={formData.studentClass}
                          onChange={(e) => setFormData({ ...formData, studentClass: e.target.value })}
                          className="w-full px-3 py-2.5 text-[13.5px] bg-white border border-[#dcdcd8] text-[#111111] focus:border-[#0c7866] outline-none cursor-pointer"
                        >
                          <option value="">-- Select your exact class --</option>
                          <option value="Class 6">Class 6</option>
                          <option value="Class 7">Class 7</option>
                          <option value="Class 8">Class 8</option>
                          <option value="Class 9">Class 9</option>
                          <option value="Class 10 / SSC Candidate">Class 10 / SSC Candidate</option>
                          <option value="Class 11 / HSC 1st Year">Class 11 / HSC 1st Year</option>
                          <option value="Class 12 / HSC 2nd Year">Class 12 / HSC 2nd Year</option>
                          <option value="O-Level">O-Level</option>
                          <option value="A-Level">A-Level</option>
                          <option value="University (1st Year)">University (1st Year)</option>
                          <option value="University (2nd Year)">University (2nd Year)</option>
                          <option value="University (3rd Year)">University (3rd Year)</option>
                          <option value="University (4th Year / Final Year)">University (4th Year / Final Year)</option>
                          <option value="Postgraduate / Independent">Postgraduate / Independent</option>
                        </select>
                      </div>
                    </div>

                    {/* Solo & Team Segments Selection */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-[13px] font-semibold text-[#111111]">
                          Select Competition Segments * ({selectedSegments.length} selected)
                        </label>
                        <span className="text-[11px] text-[#064e43] font-medium">Select 1 or more</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {NYIS_2027_EVENT.segments.map((seg) => {
                          const checked = selectedSegments.includes(seg.title)
                          return (
                            <label
                              key={seg.id}
                              className={`flex items-start gap-2.5 p-2.5 border text-[12.5px] cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-[#0c7866]/10 border-[#0c7866] text-[#111111]'
                                  : 'bg-white border-[#e5e5e0] text-[#2b2b28] hover:border-[#111111]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleSegment(seg.title)}
                                className="mt-0.5 accent-[#0c7866] cursor-pointer"
                              />
                              <span className="leading-snug">
                                <span className="font-semibold block text-[#111111]">
                                  {seg.num}. {seg.title}
                                </span>
                                <span className="text-[11px] text-[#2b2b28]/75">
                                  {seg.type} · {seg.eligibility}
                                </span>
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    </div>

                    {/* Dynamic Multi-Teammate Roster (Mandatory for Team Segments) */}
                    {hasTeamSegment && (
                      <div className="space-y-3 pt-3 border-t border-[#e5e5e0]">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[12.5px] font-bold text-[#111111]">
                              Team *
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

                    {/* Segment-Specific Submissions */}
                    {(hasWallMagazine || hasPhotography || hasSciFiStory || hasProjectDisplay || hasScientificResearch) && (
                      <div className="space-y-4 pt-3 border-t border-[#e5e5e0]">
                        <div className="text-[12.5px] font-bold uppercase tracking-wider text-[#064e43]">
                          Required Segment Submissions
                        </div>

                        {/* 1. Wall Magazine Upload */}
                        {hasWallMagazine && (
                          <div className="p-4 bg-white border border-[#dcdcd8] space-y-3">
                            <div className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
                              <Newspaper className="w-4 h-4 text-[#0c7866]" />
                              <span>Wall Magazine Submission *</span>
                            </div>
                            <p className="text-[12px] text-[#2b2b28]">
                              Upload a clear, high-resolution photograph or digital layout of your Wall Magazine so judges can zoom in and read all articles.
                            </p>
                            <label className="flex items-center gap-3 p-3 border border-dashed border-[#0c7866] bg-[#f7f7f5] hover:bg-[#ecece9]/70 cursor-pointer transition-colors">
                              {submissions.wallMagazineImage ? (
                                <img
                                  src={submissions.wallMagazineImage}
                                  alt="Wall Magazine preview"
                                  className="w-16 h-16 object-cover border border-[#dcdcd8] shrink-0"
                                />
                              ) : (
                                <div className="w-12 h-12 bg-white border border-[#dcdcd8] flex items-center justify-center text-[#0c7866] shrink-0">
                                  <Upload className="w-5 h-5" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="text-[13px] font-semibold text-[#111111]">
                                  {submissions.wallMagazineImage
                                    ? 'Wall Magazine Uploaded ✓ (Click to replace)'
                                    : 'Click to Upload Wall Magazine Image (JPG / PNG / WebP)'}
                                </div>
                                <div className="text-[11px] text-[#2b2b28]/75">
                                  High-resolution zoomable format preserved for Executive Portal evaluation
                                </div>
                              </div>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleImageUpload(e, 'wallMagazineImage', 'Wall Magazine')}
                                className="hidden"
                              />
                            </label>
                            <input
                              type="text"
                              placeholder="Wall Magazine Title / Theme (Optional)"
                              value={submissions.wallMagazineCaption || ''}
                              onChange={(e) => setSubmissions((prev) => ({ ...prev, wallMagazineCaption: e.target.value }))}
                              className="w-full px-3 py-2 text-[13px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#0c7866] outline-none"
                            />
                          </div>
                        )}

                        {/* 2. Photography Upload */}
                        {hasPhotography && (
                          <div className="p-4 bg-white border border-[#dcdcd8] space-y-3">
                            <div className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
                              <Camera className="w-4 h-4 text-[#0c7866]" />
                              <span>Photography Submission (DSLR &amp; Mobile) *</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[12px] font-semibold text-[#111111] mb-1">
                                  Capture Category *
                                </label>
                                <select
                                  value={submissions.photographyDevice || 'Mobile Camera'}
                                  onChange={(e) => setSubmissions((prev) => ({ ...prev, photographyDevice: e.target.value }))}
                                  className="w-full px-3 py-2 text-[13px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#0c7866] outline-none cursor-pointer"
                                >
                                  <option value="Mobile Camera">Mobile Photography</option>
                                  <option value="DSLR Camera">DSLR / Mirrorless Photography</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[12px] font-semibold text-[#111111] mb-1">
                                  Photo Title / Caption (Optional)
                                </label>
                                <input
                                  type="text"
                                  placeholder="e.g. Dawn Over Dhaka"
                                  value={submissions.photographyCaption || ''}
                                  onChange={(e) => setSubmissions((prev) => ({ ...prev, photographyCaption: e.target.value }))}
                                  className="w-full px-3 py-2 text-[13px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#0c7866] outline-none"
                                />
                              </div>
                            </div>
                            <label className="flex items-center gap-3 p-3 border border-dashed border-[#0c7866] bg-[#f7f7f5] hover:bg-[#ecece9]/70 cursor-pointer transition-colors">
                              {submissions.photographyImage ? (
                                <img
                                  src={submissions.photographyImage}
                                  alt="Photography preview"
                                  className="w-16 h-16 object-cover border border-[#dcdcd8] shrink-0"
                                />
                              ) : (
                                <div className="w-12 h-12 bg-white border border-[#dcdcd8] flex items-center justify-center text-[#0c7866] shrink-0">
                                  <ImageIcon className="w-5 h-5" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="text-[13px] font-semibold text-[#111111]">
                                  {submissions.photographyImage
                                    ? 'Photography Entry Uploaded ✓ (Click to replace)'
                                    : 'Click to Upload Photograph (JPG / PNG / WebP)'}
                                </div>
                                <div className="text-[11px] text-[#2b2b28]/75">
                                  Original clarity preserved for zoomable jury review
                                </div>
                              </div>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleImageUpload(e, 'photographyImage', 'Photography Entry')}
                                className="hidden"
                              />
                            </label>
                          </div>
                        )}

                        {/* 3. Sci-Fi Story Writing Submission */}
                        {hasSciFiStory && (
                          <div className="p-4 bg-white border border-[#dcdcd8] space-y-3">
                            <div className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
                              <FileText className="w-4 h-4 text-[#0c7866]" />
                              <span>Sci-Fi Story Writing Submission *</span>
                            </div>
                            <input
                              type="text"
                              placeholder="Story Title (e.g. The Last Signal from Europa)"
                              value={submissions.scifiStoryTitle || ''}
                              onChange={(e) => setSubmissions((prev) => ({ ...prev, scifiStoryTitle: e.target.value }))}
                              className="w-full px-3 py-2 text-[13px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#0c7866] outline-none"
                            />
                            <textarea
                              rows={5}
                              placeholder="Write or paste your complete Science-Fiction story here (or upload a clear photo of your handwritten/printed manuscript below)..."
                              value={submissions.scifiStoryText || ''}
                              onChange={(e) => setSubmissions((prev) => ({ ...prev, scifiStoryText: e.target.value }))}
                              className="w-full p-3 text-[13px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#0c7866] outline-none leading-relaxed"
                            />
                            <label className="flex items-center gap-3 p-2.5 border border-dashed border-[#dcdcd8] bg-[#f7f7f5] hover:border-[#0c7866] cursor-pointer transition-colors">
                              {submissions.scifiStoryImage ? (
                                <img
                                  src={submissions.scifiStoryImage}
                                  alt="Story manuscript preview"
                                  className="w-12 h-12 object-cover border border-[#dcdcd8] shrink-0"
                                />
                              ) : (
                                <Upload className="w-4 h-4 text-[#0c7866] shrink-0" />
                              )}
                              <span className="text-[12px] text-[#2b2b28]">
                                {submissions.scifiStoryImage
                                  ? 'Story Manuscript Image Attached ✓ (Click to replace)'
                                  : 'Optional: Upload Manuscript / Handwritten Story Image'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleImageUpload(e, 'scifiStoryImage', 'Sci-Fi Story Image')}
                                className="hidden"
                              />
                            </label>
                          </div>
                        )}

                        {/* 4. Project Display Submission */}
                        {hasProjectDisplay && (
                          <div className="p-4 bg-white border border-[#dcdcd8] space-y-3">
                            <div className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
                              <Cpu className="w-4 h-4 text-[#0c7866]" />
                              <span>Project Display Submission *</span>
                            </div>
                            <input
                              type="text"
                              required
                              placeholder="Project Title * (e.g. Solar-Powered Smart Irrigation Rover)"
                              value={submissions.projectTitle || ''}
                              onChange={(e) => setSubmissions((prev) => ({ ...prev, projectTitle: e.target.value }))}
                              className="w-full px-3 py-2 text-[13px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#0c7866] outline-none"
                            />
                            <textarea
                              rows={4}
                              required
                              placeholder="Project Abstract, Problem Statement & Working Mechanism *"
                              value={submissions.projectDescription || ''}
                              onChange={(e) => setSubmissions((prev) => ({ ...prev, projectDescription: e.target.value }))}
                              className="w-full p-3 text-[13px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#0c7866] outline-none leading-relaxed"
                            />
                            <label className="flex items-center gap-3 p-3 border border-dashed border-[#0c7866] bg-[#f7f7f5] hover:bg-[#ecece9]/70 cursor-pointer transition-colors">
                              {submissions.projectImage ? (
                                <img
                                  src={submissions.projectImage}
                                  alt="Project prototype preview"
                                  className="w-16 h-16 object-cover border border-[#dcdcd8] shrink-0"
                                />
                              ) : (
                                <div className="w-11 h-11 bg-white border border-[#dcdcd8] flex items-center justify-center text-[#0c7866] shrink-0">
                                  <Upload className="w-4 h-4" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="text-[12.5px] font-semibold text-[#111111]">
                                  {submissions.projectImage
                                    ? 'Project Diagram / Prototype Photo Uploaded ✓ (Click to replace)'
                                    : 'Upload Project Diagram / Prototype Photo (Optional)'}
                                </div>
                                <div className="text-[11px] text-[#2b2b28]/75">
                                  Viewable with zoom by judges inside the Executive Portal
                                </div>
                              </div>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleImageUpload(e, 'projectImage', 'Project Photo')}
                                className="hidden"
                              />
                            </label>
                          </div>
                        )}

                        {/* 5. Scientific Research Paper Submission (PDF / DOC / DOCX) */}
                        {hasScientificResearch && (
                          <div className="p-4 bg-white border border-[#dcdcd8] space-y-3">
                            <div className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
                              <FileText className="w-4 h-4 text-[#0c7866]" />
                              <span>Scientific Research Paper Submission (Open Category) *</span>
                            </div>
                            <p className="text-[12px] text-[#2b2b28]">
                              Upload your original research paper or manuscript in <strong>PDF</strong>, <strong>DOC</strong>, or <strong>DOCX</strong> format (max 5 MB). Stored securely in private cloud storage for academic jury evaluation.
                            </p>
                            <input
                              type="text"
                              required
                              placeholder="Research Paper Title * (e.g. Microplastic Filtration Using Biochar Composites)"
                              value={submissions.researchPaperTitle || ''}
                              onChange={(e) => setSubmissions((prev) => ({ ...prev, researchPaperTitle: e.target.value }))}
                              className="w-full px-3 py-2 text-[13px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#0c7866] outline-none"
                            />
                            <textarea
                              rows={3}
                              placeholder="Short Abstract / Key Findings (Optional)"
                              value={submissions.researchPaperAbstract || ''}
                              onChange={(e) => setSubmissions((prev) => ({ ...prev, researchPaperAbstract: e.target.value }))}
                              className="w-full p-3 text-[13px] bg-[#f7f7f5] border border-[#ecece9] text-[#111111] focus:border-[#0c7866] outline-none leading-relaxed"
                            />
                            <label className="flex items-center gap-3 p-3 border border-dashed border-[#0c7866] bg-[#f7f7f5] hover:bg-[#ecece9]/70 cursor-pointer transition-colors">
                              <div className="w-11 h-11 bg-white border border-[#dcdcd8] flex items-center justify-center text-[#0c7866] shrink-0">
                                <Upload className="w-5 h-5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-[13px] font-semibold text-[#111111] truncate">
                                  {submissions.researchPaperFileName
                                    ? `Uploaded ✓ ${submissions.researchPaperFileName} (Click to replace)`
                                    : 'Click to Upload Research Paper (PDF / DOC / DOCX · Max 5 MB)'}
                                </div>
                                <div className="text-[11px] text-[#2b2b28]/75">
                                  Encrypted cloud storage · Direct jury review inside Executive Portal
                                </div>
                              </div>
                              <input
                                type="file"
                                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                onChange={handleResearchDocUpload}
                                className="hidden"
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Campus Ambassador Reference (Optional — No Discount / Offer) */}
                <div className="p-4 bg-[#f7f7f5] border border-[#ecece9] space-y-1.5">
                  <label className="block text-[13px] font-semibold text-[#111111]">
                    Campus Ambassador Reference <span className="text-[#2b2b28]/65 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ambassador Name or Reference Code (if referred by a Campus Ambassador)"
                    value={formData.ambassadorRef}
                    onChange={(e) => setFormData({ ...formData, ambassadorRef: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-[13.5px] bg-white border border-[#ecece9] text-[#111111] focus:border-[#0c7866] outline-none"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 bg-[#0c7866] hover:bg-[#095f51] text-white text-[14px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <span>
                      {isSubmitting ? 'Submitting Registration...' : 'Proceed to Registration'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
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
                UYFSR REGISTRY CONFIRMATION · 2027
              </span>
              <h2 className="font-serif text-3xl font-bold text-[#111111]">
                Registration Confirmed
              </h2>
              {auditHash && (
                <div className="text-[12px] font-mono text-[#064e43] bg-[#f7f7f5] border border-[#dcdcd8] px-3 py-1.5 inline-block mt-1">
                  Registry Hash: <strong>{auditHash}</strong>
                </div>
              )}
              <p className="text-[15px] text-[#2b2b28] max-w-lg mx-auto leading-relaxed">
                Thank you, <strong className="text-[#111111]">{formData.name}</strong>. Your registration for <strong className="text-[#111111]">{formData.program}</strong> has been logged in the UYFSR central registry and your official receipt has been downloaded.
              </p>
            </div>

            {/* Application Reference ID Badge + Download Receipt */}
            <div className="p-4 bg-[#f7f7f5] border border-[#ecece9] flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-left">
                <div className="text-[11px] text-[#2b2b28] uppercase tracking-wider">Official Tracking Reference ID</div>
                <div className="text-lg font-bold text-[#064e43] tracking-wide">
                  {serverTrackingId || `UYFSR-APP-2027-${Date.now().toString().slice(-6)}`}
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

            {/* Spam / Junk Folder Advisory */}
            <div className="bg-[#fffbeb] border-2 border-[#f59e0b] p-5 sm:p-6 text-left space-y-3 shadow-sm">
              <div className="flex items-center gap-2.5 text-[#92400e] font-bold text-[15px]">
                <AlertTriangle className="w-5 h-5 text-[#d97706] shrink-0" />
                <span>IMPORTANT: Check Your Spam / Junk Folder</span>
              </div>
              <p className="text-[14px] text-[#78350f] leading-relaxed">
                We have dispatched your official confirmation to <strong className="text-[#111111]">{formData.email}</strong> from <strong className="text-[#064e43]">uyfsr.org@gmail.com</strong>. If you do not see it in your Primary Inbox, please check your <strong>Spam / Junk</strong> folder and mark it as Not Spam.
              </p>
            </div>

            {/* Processing Stage */}
            <div className="bg-[#f7f7f5] p-5 sm:p-6 text-left space-y-3 border border-[#ecece9]">
              <div className="text-[13px] font-bold text-[#111111] uppercase tracking-wider flex items-center justify-between">
                <span>Application Processing Stage</span>
                <span className="text-[12px] font-normal text-[#064e43] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Live Council Queue
                </span>
              </div>
              <div className="text-[13.5px] text-[#2b2b28] space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0c7866] shrink-0" />
                  <span>
                    <strong>Stage 1 Complete:</strong> Participant details{receiptData?.submittedEntries?.length ? ' & segment submissions' : ''} logged. Registration confirmed!
                  </span>
                </div>
                {receiptData?.submittedEntries && receiptData.submittedEntries.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#2b2b28]/60 shrink-0" />
                    <span><strong>Stage 2 In Progress:</strong> Academic Jury &amp; Secretariat review of your submitted entries.</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto justify-center px-5 py-2.5 bg-white border border-[#ecece9] hover:border-[#111111] text-[#111111] text-[13.5px] font-medium transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Confirmation</span>
              </button>
              <button
                type="button"
                onClick={onBackToHome}
                className="w-full sm:w-auto justify-center px-6 py-2.5 bg-[#111111] hover:bg-[#0c7866] text-white text-[13.5px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <span>Return to Main Website</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
