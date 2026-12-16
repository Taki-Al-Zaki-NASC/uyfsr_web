import React, { useState } from 'react'
import {
  X,
  Send,
  ShieldCheck,
  Lock,
  Mail,
  MailCheck,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  User,
  Building,
  CreditCard,
  Ticket,
  Copy,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Camera,
  Newspaper,
  Cpu
} from 'lucide-react'
import { toast } from 'sonner'
import { sounds } from '../lib/audio'
import type { SegmentSubmissions } from '../lib/api'

export interface ApplicantDossier {
  id: string
  name: string
  institution: string
  program: string
  proposal: string
  date: string
  status: 'Approved' | 'Reviewing' | 'Pending' | 'Rejected'
  email?: string
  phone?: string
  paymentStatus?: 'paid' | 'waived' | 'pending' | 'pending_verification' | 'rejected'
  mfsMethod?: string
  mfsTrxId?: string
  mfsPhone?: string
  paymentAmount?: number
  paymentAuditHash?: string
  paymentProofImage?: string
  mfsVerifiedBy?: string
  mfsVerifiedAt?: string
  category?: string
  studentClass?: string
  segments?: string[]
  teamName?: string
  teamMembers?: string
  submissions?: SegmentSubmissions
  voucherCode?: string
  referredBy?: string
  mailed?: boolean
  mailedAt?: string
  mailedBy?: string
}

interface ApplicantDetailModalProps {
  isOpen: boolean
  onClose: () => void
  applicant: ApplicantDossier | null
  isCEO: boolean
  onStatusChange: (id: string, status: 'Approved' | 'Reviewing' | 'Pending' | 'Rejected') => void
  onWriteMail: (applicant: ApplicantDossier) => void
  onToggleMailed: (id: string, currentMailed?: boolean) => void
  onVerifyPayment?: (id: string, action: 'verify' | 'reject') => void
  onDelete?: (id: string) => void
}

export const ApplicantDetailModal: React.FC<ApplicantDetailModalProps> = ({
  isOpen,
  onClose,
  applicant,
  isCEO,
  onStatusChange,
  onWriteMail,
  onToggleMailed,
  onVerifyPayment,
  onDelete
}) => {
  const [zoomViewer, setZoomViewer] = useState<{ src: string; title: string; scale: number } | null>(null)

  if (!isOpen || !applicant) return null

  const resolveSecureSrc = (raw?: string) => {
    if (!raw) return ''
    // Proxy Google Drive image URLs through our first-party endpoint to avoid browser cookie/CORS blocks
    if (/drive\.google\.com|drive\.usercontent\.google\.com/i.test(raw)) {
      const idMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]{10,80})/) || raw.match(/\/d\/([a-zA-Z0-9_-]{10,80})/)
      if (idMatch?.[1]) {
        return `/api/drive-image/${encodeURIComponent(idMatch[1])}`
      }
    }
    const authToken = typeof window !== 'undefined' ? localStorage.getItem('uyfsr_auth_token') || '' : ''
    if (raw.startsWith('/api/') && !raw.startsWith('/api/drive-image/') && authToken) {
      return `${raw}${raw.includes('?') ? '&' : '?'}token=${encodeURIComponent(authToken)}`
    }
    return raw
  }

  const handleCopy = (text: string, label: string) => {
    sounds.playClick()
    navigator.clipboard?.writeText(text)
    toast.success(`Copied ${label}: ${text}`)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#111111]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in"
    >
      <div className="bg-white border border-[#ecece9] w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        {/* Masthead */}
        <div className="px-6 py-4.5 bg-[#111111] text-white flex items-center justify-between border-b border-[#222222]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0c7866] rounded-xs flex items-center justify-center text-white shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-widest text-[#0c7866] font-semibold flex items-center gap-1.5">
                <span>UYFSR Official Candidate Dossier</span>
                <span className="text-gray-400">·</span>
                <span className="text-gray-300 font-mono">{applicant.id}</span>
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-white tracking-tight leading-tight mt-0.5">
                {applicant.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Close applicant dossier"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Strip */}
        <div className="px-6 py-3 bg-[#f7f7f5] border-b border-[#ecece9] flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div className="flex items-center gap-2">
            <span className="text-[#2b2b28]/70 text-[12px]">Current Enrolment Status:</span>
            <span
              className={`px-2.5 py-0.5 rounded-xs text-[12px] font-semibold uppercase tracking-wider ${
                applicant.status === 'Approved'
                  ? 'bg-emerald-100 text-[#064e43] border border-emerald-300'
                  : applicant.status === 'Reviewing'
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : applicant.status === 'Rejected'
                  ? 'bg-rose-100 text-rose-900 border border-rose-300'
                  : 'bg-zinc-100 text-zinc-800 border border-zinc-300'
              }`}
            >
              {applicant.status}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[12px] text-[#2b2b28]">
            <span>Registered: <strong className="text-[#111111]">{applicant.date}</strong></span>
            <span>·</span>
            <button
              onClick={() => handleCopy(applicant.id, 'Tracking ID')}
              className="inline-flex items-center gap-1 text-[#0c7866] hover:underline cursor-pointer"
              title="Copy Reference ID"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy ID</span>
            </button>
          </div>
        </div>

        {/* Modal Scroll Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-left text-[#111111]">
          {/* Section 1: Candidate Bio & Academic Info */}
          <div>
            <h3 className="text-[12px] font-bold text-[#0c7866] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <User className="w-4 h-4" />
              <span>Candidate Information</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-[#fafaf8] p-4 border border-[#ecece9]">
              <div>
                <div className="text-[11px] text-[#2b2b28]/70 uppercase">Full Name</div>
                <div className="text-[14px] font-semibold text-[#111111]">{applicant.name}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#2b2b28]/70 uppercase">Academic Institution</div>
                <div className="text-[14px] font-medium text-[#111111]">{applicant.institution || 'Independent Candidate'}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#2b2b28]/70 uppercase">Email Address</div>
                <div className="text-[13.5px] text-[#111111]">
                  {applicant.email ? (
                    <a href={`mailto:${applicant.email}`} className="text-[#0c7866] hover:underline font-mono">
                      {applicant.email}
                    </a>
                  ) : (
                    <span className="text-[#2b2b28]/50 italic">No email provided</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#2b2b28]/70 uppercase">Contact Phone</div>
                <div className="text-[13.5px] font-mono text-[#111111]">
                  {applicant.phone ? (
                    <a href={`tel:${applicant.phone}`} className="text-[#111111] hover:underline">
                      {applicant.phone}
                    </a>
                  ) : (
                    <span className="text-[#2b2b28]/50 italic">No phone provided</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Program & Project Proposal Details */}
          <div>
            <h3 className="text-[12px] font-bold text-[#0c7866] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Building className="w-4 h-4" />
              <span>Program & Project Proposal Submission</span>
            </h3>
            <div className="bg-[#fafaf8] p-4 border border-[#ecece9] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ecece9] pb-2.5">
                <div>
                  <div className="text-[11px] text-[#2b2b28]/70 uppercase">Applied Program</div>
                  <div className="text-[14.5px] font-bold text-[#111111]">{applicant.program}</div>
                </div>
                {applicant.category && (
                  <div>
                    <div className="text-[11px] text-[#2b2b28]/70 uppercase">Participant Category</div>
                    <div className="text-[13px] font-medium text-[#0c7866]">{applicant.category}</div>
                  </div>
                )}
                {applicant.studentClass && (
                  <div>
                    <div className="text-[11px] text-[#2b2b28]/70 uppercase">Specific Class / Level</div>
                    <div className="text-[13px] font-semibold text-[#111111]">{applicant.studentClass}</div>
                  </div>
                )}
              </div>

              {applicant.segments && applicant.segments.length > 0 && (
                <div className="pt-1">
                  <div className="text-[11px] text-[#2b2b28]/70 uppercase mb-1">Registered Competition Segments</div>
                  <div className="flex flex-wrap gap-1.5">
                    {applicant.segments.map((seg) => (
                      <span key={seg} className="px-2 py-0.5 bg-white border border-[#dcdcd8] text-[12px] text-[#111111] font-medium">
                        {seg}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(applicant.teamName || applicant.teamMembers) && (
                <div className="pt-1 text-[12.5px] text-[#2b2b28]">
                  {applicant.teamName && <div><strong>Team Name:</strong> {applicant.teamName}</div>}
                  {applicant.teamMembers && <div><strong>Team Members:</strong> {applicant.teamMembers}</div>}
                </div>
              )}

              <div>
                <div className="text-[11px] text-[#2b2b28]/70 uppercase mb-1">
                  Project Synopsis / Proposal Abstract / Notes
                </div>
                <div className="p-3 bg-white border border-[#ecece9] text-[13.5px] text-[#2b2b28] leading-relaxed whitespace-pre-wrap font-sans max-h-48 overflow-y-auto">
                  {applicant.proposal || 'No project description notes attached with application.'}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2B: Submitted Segment Entries (Zoomable Images & Stories) */}
          {applicant.submissions && Object.keys(applicant.submissions).length > 0 && (
            <div>
              <h3 className="text-[12px] font-bold text-[#0c7866] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <ZoomIn className="w-4 h-4" />
                <span>Submitted Competition Entries (Click Any Image to Zoom)</span>
              </h3>
              <div className="bg-[#fafaf8] p-4 border border-[#ecece9] space-y-4">
                {/* Campus Ambassador Portrait Photograph */}
                {applicant.submissions.ambassadorPhoto && (() => {
                  const src = resolveSecureSrc(applicant.submissions.ambassadorPhoto)
                  return (
                    <div className="p-3.5 bg-white border border-[#dcdcd8] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
                          <Camera className="w-4 h-4 text-[#0c7866]" />
                          <span>Campus Ambassador Portrait Photograph</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setZoomViewer({ src, title: `Ambassador Portrait — ${applicant.name}`, scale: 1 })}
                          className="px-2.5 py-1 bg-[#0c7866] hover:bg-[#064e43] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                          <span>Zoom &amp; Inspect</span>
                        </button>
                      </div>
                      <img
                        src={src}
                        alt={`Portrait of ${applicant.name}`}
                        onClick={() => setZoomViewer({ src, title: `Ambassador Portrait — ${applicant.name}`, scale: 1 })}
                        className="w-40 h-40 object-cover object-top bg-[#f7f7f5] border border-[#ecece9] cursor-zoom-in"
                      />
                    </div>
                  )
                })()}

                {/* Wall Magazine */}
                {applicant.submissions.wallMagazineImage && (() => {
                  const src = resolveSecureSrc(applicant.submissions.wallMagazineImage)
                  return (
                    <div className="p-3.5 bg-white border border-[#dcdcd8] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
                          <Newspaper className="w-4 h-4 text-[#0c7866]" />
                          <span>Wall Magazine Submission</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setZoomViewer({ src, title: `Wall Magazine — ${applicant.name}`, scale: 1 })}
                          className="px-2.5 py-1 bg-[#0c7866] hover:bg-[#064e43] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                          <span>Zoom &amp; Inspect</span>
                        </button>
                      </div>
                      {applicant.submissions.wallMagazineCaption && (
                        <div className="text-[12.5px] text-[#2b2b28]">
                          <strong>Theme / Title:</strong> {applicant.submissions.wallMagazineCaption}
                        </div>
                      )}
                      <img
                        src={src}
                        alt="Wall Magazine Submission"
                        onClick={() => setZoomViewer({ src, title: `Wall Magazine — ${applicant.name}`, scale: 1 })}
                        className="w-full max-h-64 object-contain bg-[#f7f7f5] border border-[#ecece9] cursor-zoom-in"
                      />
                    </div>
                  )
                })()}

                {/* Photography */}
                {applicant.submissions.photographyImage && (() => {
                  const src = resolveSecureSrc(applicant.submissions.photographyImage)
                  return (
                    <div className="p-3.5 bg-white border border-[#dcdcd8] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
                          <Camera className="w-4 h-4 text-[#0c7866]" />
                          <span>
                            Photography Entry ({applicant.submissions.photographyDevice || 'DSLR / Mobile'})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setZoomViewer({ src, title: `Photography — ${applicant.name}`, scale: 1 })}
                          className="px-2.5 py-1 bg-[#0c7866] hover:bg-[#064e43] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                          <span>Zoom &amp; Inspect</span>
                        </button>
                      </div>
                      {applicant.submissions.photographyCaption && (
                        <div className="text-[12.5px] text-[#2b2b28]">
                          <strong>Caption:</strong> {applicant.submissions.photographyCaption}
                        </div>
                      )}
                      <img
                        src={src}
                        alt="Photography Entry"
                        onClick={() => setZoomViewer({ src, title: `Photography — ${applicant.name}`, scale: 1 })}
                        className="w-full max-h-64 object-contain bg-[#f7f7f5] border border-[#ecece9] cursor-zoom-in"
                      />
                    </div>
                  )
                })()}

                {/* Sci-Fi Story */}
                {(applicant.submissions.scifiStoryText || applicant.submissions.scifiStoryImage) && (
                  <div className="p-3.5 bg-white border border-[#dcdcd8] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
                        <FileText className="w-4 h-4 text-[#0c7866]" />
                        <span>Sci-Fi Story Writing Submission</span>
                      </div>
                      {applicant.submissions.scifiStoryImage && (
                        <button
                          type="button"
                          onClick={() =>
                            setZoomViewer({
                              src: resolveSecureSrc(applicant.submissions?.scifiStoryImage),
                              title: `Sci-Fi Story — ${applicant.name}`,
                              scale: 1
                            })
                          }
                          className="px-2.5 py-1 bg-[#0c7866] hover:bg-[#064e43] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                          <span>Zoom Manuscript</span>
                        </button>
                      )}
                    </div>
                    {applicant.submissions.scifiStoryTitle && (
                      <div className="text-[13px] font-semibold text-[#111111]">
                        Title: {applicant.submissions.scifiStoryTitle}
                      </div>
                    )}
                    {applicant.submissions.scifiStoryText && (
                      <div className="p-3 bg-[#f7f7f5] border border-[#ecece9] text-[13px] text-[#2b2b28] leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto">
                        {applicant.submissions.scifiStoryText}
                      </div>
                    )}
                    {applicant.submissions.scifiStoryImage && (
                      <img
                        src={resolveSecureSrc(applicant.submissions.scifiStoryImage)}
                        alt="Sci-Fi Story Manuscript"
                        onClick={() =>
                          setZoomViewer({
                            src: resolveSecureSrc(applicant.submissions?.scifiStoryImage),
                            title: `Sci-Fi Story — ${applicant.name}`,
                            scale: 1
                          })
                        }
                        className="w-full max-h-64 object-contain bg-[#f7f7f5] border border-[#ecece9] cursor-zoom-in"
                      />
                    )}
                  </div>
                )}

                {/* Project Display */}
                {(applicant.submissions.projectTitle || applicant.submissions.projectDescription || applicant.submissions.projectImage) && (
                  <div className="p-3.5 bg-white border border-[#dcdcd8] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
                        <Cpu className="w-4 h-4 text-[#0c7866]" />
                        <span>Project Display Submission</span>
                      </div>
                      {applicant.submissions.projectImage && (
                        <button
                          type="button"
                          onClick={() =>
                            setZoomViewer({
                              src: resolveSecureSrc(applicant.submissions?.projectImage),
                              title: `Project Display — ${applicant.submissions?.projectTitle || applicant.name}`,
                              scale: 1
                            })
                          }
                          className="px-2.5 py-1 bg-[#0c7866] hover:bg-[#064e43] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                          <span>Zoom Photo</span>
                        </button>
                      )}
                    </div>
                    {applicant.submissions.projectTitle && (
                      <div className="text-[13.5px] font-bold text-[#111111]">
                        {applicant.submissions.projectTitle}
                      </div>
                    )}
                    {applicant.submissions.projectDescription && (
                      <div className="p-3 bg-[#f7f7f5] border border-[#ecece9] text-[13px] text-[#2b2b28] leading-relaxed whitespace-pre-wrap max-h-56 overflow-y-auto">
                        {applicant.submissions.projectDescription}
                      </div>
                    )}
                    {applicant.submissions.projectImage && (
                      <img
                        src={resolveSecureSrc(applicant.submissions.projectImage)}
                        alt="Project Display Prototype"
                        onClick={() =>
                          setZoomViewer({
                            src: resolveSecureSrc(applicant.submissions?.projectImage),
                            title: `Project Display — ${applicant.submissions?.projectTitle || applicant.name}`,
                            scale: 1
                          })
                        }
                        className="w-full max-h-64 object-contain bg-[#f7f7f5] border border-[#ecece9] cursor-zoom-in"
                      />
                    )}
                  </div>
                )}

                {/* Scientific Research Paper (PDF / DOC / DOCX) */}
                {(applicant.submissions.researchPaperTitle || applicant.submissions.researchPaperFile) && (
                  <div className="p-3.5 bg-white border border-[#dcdcd8] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
                        <FileText className="w-4 h-4 text-[#0c7866]" />
                        <span>Scientific Research Paper (Open Category)</span>
                      </div>
                      {applicant.submissions.researchPaperFile && (
                        <a
                          href={resolveSecureSrc(applicant.submissions.researchPaperFile)}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 bg-[#0c7866] hover:bg-[#064e43] text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Open / Download Paper ↗</span>
                        </a>
                      )}
                    </div>
                    {applicant.submissions.researchPaperTitle && (
                      <div className="text-[13.5px] font-bold text-[#111111]">
                        {applicant.submissions.researchPaperTitle}
                      </div>
                    )}
                    {applicant.submissions.researchPaperFileName && (
                      <div className="text-[12px] text-[#064e43] font-mono bg-[#f0fdf4] border border-[#0c7866]/30 px-2.5 py-1 inline-block">
                        File: {applicant.submissions.researchPaperFileName}
                      </div>
                    )}
                    {applicant.submissions.researchPaperAbstract && (
                      <div className="p-3 bg-[#f7f7f5] border border-[#ecece9] text-[13px] text-[#2b2b28] leading-relaxed whitespace-pre-wrap max-h-56 overflow-y-auto">
                        {applicant.submissions.researchPaperAbstract}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Section 3: Financial & Voucher Reconciliation */}
          <div>
            <h3 className="text-[12px] font-bold text-[#0c7866] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <CreditCard className="w-4 h-4" />
              <span>Financial & Registration Verification</span>
            </h3>
            <div className="bg-[#fafaf8] p-4 border border-[#ecece9] space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <div className="text-[11px] text-[#2b2b28]/70 uppercase">Registration Fee Status</div>
                  <div className="mt-1">
                    <span
                      className={`inline-block px-2 py-0.5 text-[11px] font-bold uppercase rounded-xs ${
                        applicant.paymentStatus === 'paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : applicant.paymentStatus === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : applicant.paymentStatus === 'waived'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {applicant.paymentStatus ? applicant.paymentStatus.replace('_', ' ').toUpperCase() : 'PENDING VERIFICATION'}
                    </span>
                    {applicant.paymentAmount && (
                      <span className="ml-2 text-[12px] font-mono font-bold text-[#111111]">
                        ৳{applicant.paymentAmount}
                      </span>
                    )}
                  </div>
                  {applicant.mfsVerifiedBy && (
                    <div className="text-[11px] text-[#2b2b28]/70 mt-1">
                      By: {applicant.mfsVerifiedBy}
                    </div>
                  )}
                </div>

                <div>
                  <div className="text-[11px] text-[#2b2b28]/70 uppercase">MFS Method, Number &amp; TrxID</div>
                  <div className="text-[13px] text-[#111111] font-mono mt-0.5">
                    {applicant.mfsTrxId ? (
                      <div className="space-y-0.5">
                        <div>
                          <strong className="text-[#0c7866]">{(applicant.mfsMethod || 'bKash').toUpperCase()}</strong>: {applicant.mfsTrxId}
                        </div>
                        {applicant.mfsPhone && (
                          <div className="text-[11.5px] text-[#2b2b28]/80">Sender: {applicant.mfsPhone}</div>
                        )}
                      </div>
                    ) : (
                      <span className="text-[#2b2b28]/60 italic font-sans">No TrxID submitted</span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] text-[#2b2b28]/70 uppercase">Voucher &amp; Audit Hash</div>
                  <div className="text-[12.5px] text-[#111111] font-mono mt-0.5 space-y-1">
                    {applicant.voucherCode ? (
                      <span className="text-[#0c7866] font-bold bg-[#0c7866]/10 px-2 py-0.5 rounded-xs inline-flex items-center gap-1">
                        <Ticket className="w-3.5 h-3.5" />
                        {applicant.voucherCode}
                      </span>
                    ) : (
                      <div className="text-[#2b2b28]/60 italic font-sans">Direct applicant</div>
                    )}
                    {applicant.paymentAuditHash && (
                      <div className="text-[11px] text-[#2b2b28]/70">Hash: {applicant.paymentAuditHash}</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Payment Proof Screenshot + Executive Verify/Reject Actions */}
              <div className="pt-3 border-t border-[#e5e5e0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {applicant.paymentProofImage ? (() => {
                    const authToken = typeof window !== 'undefined' ? localStorage.getItem('uyfsr_auth_token') || '' : ''
                    const proofSrc =
                      applicant.paymentProofImage.startsWith('/api/') && authToken
                        ? `${applicant.paymentProofImage}${applicant.paymentProofImage.includes('?') ? '&' : '?'}token=${encodeURIComponent(authToken)}`
                        : applicant.paymentProofImage
                    return (
                    <>
                      <a
                        href={proofSrc}
                        target="_blank"
                        rel="noreferrer"
                        className="block w-16 h-16 border border-[#dcdcd8] overflow-hidden shrink-0 hover:opacity-90"
                        title="Click to inspect full screenshot"
                      >
                        <img
                          src={proofSrc}
                          alt="bKash/Nagad Payment Proof"
                          className="w-full h-full object-cover"
                        />
                      </a>
                      <div className="text-[12px] text-[#2b2b28]">
                        <div className="font-semibold text-[#111111]">Payment Proof Screenshot Attached</div>
                        <a
                          href={proofSrc}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#0c7866] hover:underline font-medium"
                        >
                          Open full-size screenshot ↗
                        </a>
                      </div>
                    </>
                    )
                  })() : (
                    <div className="text-[12px] text-amber-800 italic">
                      No payment screenshot attached (legacy record).
                    </div>
                  )}
                </div>

                {onVerifyPayment && applicant.mfsTrxId && (
                  <div className="flex items-center gap-2 shrink-0">
                    {applicant.paymentStatus !== 'paid' && (
                      <button
                        type="button"
                        onClick={() => onVerifyPayment(applicant.id, 'verify')}
                        className="px-3 py-1.5 bg-[#0c7866] hover:bg-[#095f51] text-white text-[12px] font-semibold cursor-pointer transition-colors"
                      >
                        ✓ Verify Money Received
                      </button>
                    )}
                    {applicant.paymentStatus !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => onVerifyPayment(applicant.id, 'reject')}
                        className="px-3 py-1.5 bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 text-[12px] font-medium cursor-pointer transition-colors"
                      >
                        Flag Fake TrxID
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 4: Email Dispatch Log */}
          <div>
            <h3 className="text-[12px] font-bold text-[#0c7866] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Mail className="w-4 h-4" />
              <span>Official Secretariat Notice Dispatch</span>
            </h3>
            <div className="p-4 bg-[#fafaf8] border border-[#ecece9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[13px] font-medium text-[#111111]">
                  Candidate Dispatch Status: {applicant.mailed ? (
                    <span className="text-emerald-700 font-bold inline-flex items-center gap-1 ml-1">
                      <MailCheck className="w-4 h-4" /> Dispatched
                    </span>
                  ) : (
                    <span className="text-zinc-600 font-bold inline-flex items-center gap-1 ml-1">
                      <Clock className="w-4 h-4" /> Pending Dispatch
                    </span>
                  )}
                </div>
                {applicant.mailed && applicant.mailedAt && (
                  <div className="text-[11.5px] text-[#2b2b28]/70 mt-0.5">
                    Dispatched on {new Date(applicant.mailedAt).toLocaleString('en-GB')} {applicant.mailedBy ? `by ${applicant.mailedBy}` : ''}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleMailed(applicant.id, applicant.mailed)}
                  className="px-3 py-1.5 bg-white border border-[#dcdcd8] hover:border-[#111111] text-[12px] font-medium text-[#111111] rounded-xs cursor-pointer transition-colors"
                >
                  {applicant.mailed ? "Mark as Not Mailed" : "Mark as Mailed"}
                </button>

                <button
                  type="button"
                  onClick={() => onWriteMail(applicant)}
                  className="px-3.5 py-1.5 bg-[#0c7866] hover:bg-[#095f51] text-white text-[12px] font-medium rounded-xs cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Write Email</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer & Direct Executive Decision Controls */}
        <div className="px-6 py-4 bg-[#f7f7f5] border-t border-[#ecece9] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-[12px] text-[#2b2b28] flex items-center gap-1.5">
            {isCEO ? (
              <span className="text-emerald-700 font-medium flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-[#0c7866]" />
                CEO Executive Approval Authority Active
              </span>
            ) : (
              <span className="text-amber-800 font-medium flex items-center gap-1">
                <Lock className="w-4 h-4 text-amber-700" />
                Review Mode Only (Approval requires CEO clearance)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            {applicant.status !== 'Approved' && (
              <button
                type="button"
                onClick={() => onStatusChange(applicant.id, 'Approved')}
                disabled={!isCEO}
                title={isCEO ? 'Formally Approve Application' : 'Only CEO has authority to approve'}
                className={`px-4 py-2 text-[12.5px] font-medium rounded-xs transition-colors flex items-center gap-1.5 ${
                  isCEO
                    ? 'bg-[#0c7866] hover:bg-[#095f51] text-white cursor-pointer shadow-xs'
                    : 'bg-[#ecece9] text-[#2b2b28]/50 cursor-not-allowed'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve Enrolment</span>
              </button>
            )}

            {applicant.status !== 'Reviewing' && (
              <button
                type="button"
                onClick={() => onStatusChange(applicant.id, 'Reviewing')}
                className="px-3.5 py-2 bg-white hover:bg-[#ecece9] text-[#111111] border border-[#dcdcd8] text-[12.5px] font-medium rounded-xs cursor-pointer transition-colors"
              >
                Set Under Review
              </button>
            )}

            {applicant.status !== 'Rejected' && (
              <button
                type="button"
                onClick={() => onStatusChange(applicant.id, 'Rejected')}
                disabled={!isCEO}
                title={isCEO ? 'Reject Application' : 'Only CEO can reject'}
                className={`px-3.5 py-2 text-[12.5px] font-medium rounded-xs transition-colors flex items-center gap-1.5 ${
                  isCEO
                    ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 cursor-pointer'
                    : 'bg-[#ecece9] text-[#2b2b28]/50 cursor-not-allowed'
                }`}
              >
                <XCircle className="w-4 h-4" />
                <span>Reject</span>
              </button>
            )}

            {isCEO && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(applicant.id)}
                title="Purge Application Record from Central Registry (CEO Clearance)"
                className="px-3.5 py-2 bg-rose-100 hover:bg-rose-200 text-rose-900 border border-rose-300 text-[12.5px] font-medium rounded-xs cursor-pointer transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4 text-rose-700" />
                <span>Purge Record</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#111111] hover:bg-[#2b2b28] text-white text-[12.5px] font-medium rounded-xs cursor-pointer transition-colors"
            >
              Close Dossier
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen Interactive Zoom Lightbox for Wall Magazine, Photography & Project Inspection */}
      {zoomViewer && (
        <div
          className="fixed inset-0 z-[120] bg-black/90 flex flex-col"
          onClick={() => setZoomViewer(null)}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#111111] border-b border-white/15 text-white shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-[13.5px] font-semibold truncate">{zoomViewer.title}</div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setZoomViewer((prev) => (prev ? { ...prev, scale: Math.max(0.5, Number((prev.scale - 0.25).toFixed(2))) } : null))
                }
                className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xs cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-[12px] font-mono min-w-[48px] text-center">
                {Math.round(zoomViewer.scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setZoomViewer((prev) => (prev ? { ...prev, scale: Math.min(4, Number((prev.scale + 0.25).toFixed(2))) } : null))
                }
                className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xs cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomViewer((prev) => (prev ? { ...prev, scale: 1 } : null))}
                className="px-2 py-1.5 bg-white/10 hover:bg-white/20 text-white text-[11.5px] rounded-xs cursor-pointer inline-flex items-center gap-1"
                title="Reset Zoom"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <a
                href={zoomViewer.src}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1.5 bg-[#0c7866] hover:bg-[#095f51] text-white text-[11.5px] font-semibold rounded-xs"
              >
                Open Raw ↗
              </a>
              <button
                type="button"
                onClick={() => setZoomViewer(null)}
                className="p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xs cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div
            className="flex-1 overflow-auto p-6 flex items-start justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={zoomViewer.src}
              alt={zoomViewer.title}
              style={{
                width: `${Math.round(zoomViewer.scale * 100)}%`,
                maxWidth: zoomViewer.scale <= 1 ? '100%' : 'none'
              }}
              className="object-contain transition-all duration-150 select-none"
            />
          </div>
        </div>
      )}
    </div>
  )
}
