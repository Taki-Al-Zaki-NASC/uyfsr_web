import React, { useState } from 'react'
import { sounds } from '../lib/audio'
import { ArrowRight, MapPin, Calendar, Users, Award, X, Phone, Sparkles } from 'lucide-react'
import { NYIS_2027_EVENT } from '../data/nyis2027'

export interface EventItem {
  id: string
  title: string
  dateDisplay: {
    days: string
    monthYear: string
    duration: string
  }
  category: string
  uyfsrRole: string
  organizer: string
  detailsNote: string
  description: string
  venue?: string
  bannerImage?: string
  status: 'Upcoming 2027' | 'Upcoming 2026' | 'Ongoing' | 'Scheduled' | 'Completed'
}

interface ProjectsTableProps {
  onOpenJoin?: () => void
  eventsData?: EventItem[]
}

export const ProjectsTable: React.FC<ProjectsTableProps> = ({ onOpenJoin, eventsData }) => {
  const [showNyisModal, setShowNyisModal] = useState(false)
  const [nyisSegmentFilter, setNyisSegmentFilter] = useState<'All' | 'Solo' | 'Team'>('All')

  // Any additional future events added via CEO CMS (excluding the legacy 2025/2026 events and nyis-2027 which is featured above)
  const legacyIds = new Set([
    'nyis-2027',
    'eclipse-2026',
    'junior-talent-season-1',
    'junior-startup-season-1',
    'journalism-carnival-2025'
  ])
  const extraCmsEvents = (eventsData || []).filter((e) => !legacyIds.has(e.id))

  return (
    <section id="events" className="py-14 sm:py-16 bg-[#ecece9] text-left">
      <div className="max-w-6xl mx-auto px-6 sm:px-8">
        {/* Section Heading */}
        <div data-reveal className="mb-8">
          <h2 className="section-title text-[#111111] mb-2">
            Upcoming flagship event
          </h2>
          <p className="text-[15px] text-[#2b2b28] max-w-[60ch]">
            Official national platform uniting aspiring innovators, young researchers, and creative minds across Bangladesh.
          </p>
        </div>

        {/* FULL-WIDTH UNCROPPED BANNER SHOWCASE: NATIONAL YOUTH INNOVATION SUMMIT 2027 */}
        <div
          data-reveal
          className="bg-[#f7f7f5] border border-[#dcdcd8] hover:border-[#0c7866] transition-colors rounded-xs shadow-sm overflow-hidden"
        >
          {/* Full Uncropped 16:9 Official Banner (100% visible edge-to-edge, zero cropping) */}
          <div className="relative w-full bg-[#0d0d0d] border-b border-[#dcdcd8]">
            <img
              src={NYIS_2027_EVENT.bannerImage}
              alt={NYIS_2027_EVENT.title}
              className="w-full h-auto block object-contain"
            />
            <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex items-center gap-1.5 bg-[#0c7866] text-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider shadow-md">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#34d399]"></span>
              </span>
              <span>Upcoming · 5–6 Feb 2027</span>
            </div>
          </div>

          {/* Event Details & CTAs */}
          <div className="p-5 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[#064e43]">
              <span className="inline-flex items-center gap-1.5 bg-[#0c7866]/10 px-3 py-1 rounded-xs">
                <Calendar className="w-3.5 h-3.5" />
                {NYIS_2027_EVENT.dateRange} · {NYIS_2027_EVENT.duration}
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white border border-[#dcdcd8] px-3 py-1 rounded-xs text-[#2b2b28]">
                <Award className="w-3.5 h-3.5 text-[#0c7866]" />
                10 Official Segments (7 Solo · 3 Team)
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white border border-[#dcdcd8] px-3 py-1 rounded-xs text-[#2b2b28]">
                <Users className="w-3.5 h-3.5 text-[#0c7866]" />
                Secondary · Higher Secondary · Open
              </span>
            </div>

            <div>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#111111] leading-tight mb-2">
                {NYIS_2027_EVENT.title}
              </h3>
              <p className="text-[13.5px] sm:text-[14px] italic text-[#064e43] mb-3">
                {NYIS_2027_EVENT.quote}
              </p>
              <p className="text-[14.5px] text-[#2b2b28] leading-relaxed max-w-4xl">
                {NYIS_2027_EVENT.intro}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-start gap-2.5 text-[13px] text-[#2b2b28] bg-white border border-[#e5e5e0] p-3.5 rounded-xs">
                <MapPin className="w-4 h-4 text-[#0c7866] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#111111] block mb-0.5">Official Venue</span>
                  <span>{NYIS_2027_EVENT.venue}</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-[13px] text-[#2b2b28] bg-white border border-[#e5e5e0] p-3.5 rounded-xs">
                <Award className="w-4 h-4 text-[#0c7866] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#111111] block mb-0.5">Organized By</span>
                  <span>{NYIS_2027_EVENT.organizer}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#e5e5e0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap gap-1.5 text-[12px] text-[#2b2b28]">
                <span className="px-2.5 py-1 bg-white border border-[#dcdcd8]">Secondary (Classes 6–10)</span>
                <span className="px-2.5 py-1 bg-white border border-[#dcdcd8]">Higher Secondary (Classes 11–University)</span>
                <span className="px-2.5 py-1 bg-white border border-[#dcdcd8]">Open Category</span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick()
                    setShowNyisModal(true)
                  }}
                  className="px-4 py-2.5 bg-white hover:bg-[#111111] hover:text-white border border-[#111111] text-[#111111] text-[13.5px] font-medium transition-colors cursor-pointer"
                >
                  View All 10 Segments
                </button>
                {onOpenJoin && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick()
                      onOpenJoin()
                    }}
                    className="px-5 py-2.5 bg-[#0c7866] hover:bg-[#111111] text-white text-[13.5px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 group/nyis"
                  >
                    <span>Register for NYIS 2027</span>
                    <ArrowRight className="w-4 h-4 group-hover/nyis:translate-x-1 transition-transform" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Additional future events added by CEO via Site CMS */}
        {extraCmsEvents.length > 0 && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {extraCmsEvents.map((item) => (
              <div
                key={item.id}
                className="bg-[#f7f7f5] p-5 sm:p-6 border border-[#e5e5e0] flex flex-col justify-between hover:border-[#0c7866] transition-all duration-300 rounded-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-[12px] font-semibold text-[#064e43] bg-[#0c7866]/10 px-2.5 py-1 rounded-xs">
                      {item.dateDisplay.days} {item.dateDisplay.monthYear} · {item.dateDisplay.duration}
                    </span>
                    <span className="px-2.5 py-0.5 text-[11px] font-semibold uppercase bg-[#0c7866] text-white rounded-xs">
                      {item.status}
                    </span>
                  </div>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#111111] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-[14px] text-[#2b2b28] leading-relaxed mb-4">{item.description}</p>
                </div>
                {onOpenJoin && (
                  <div className="pt-3 border-t border-[#e5e5e0] flex justify-end">
                    <button
                      onClick={() => {
                        sounds.playClick()
                        onOpenJoin()
                      }}
                      className="px-3.5 py-1.5 bg-[#111111] hover:bg-[#0c7866] text-white text-[12.5px] font-medium cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <span>Register</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* NYIS 2027 Full Details & 10 Competition Segments Modal */}
      {showNyisModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowNyisModal(false)}
        >
          <div
            className="bg-[#f7f7f5] border border-[#dcdcd8] w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-xl text-left my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Full Uncropped Modal Banner Header */}
            <div className="relative w-full bg-[#0d0d0d]">
              <img
                src={NYIS_2027_EVENT.bannerImage}
                alt={NYIS_2027_EVENT.title}
                className="w-full h-auto block object-contain"
              />
              <button
                type="button"
                onClick={() => setShowNyisModal(false)}
                aria-label="Close summit details"
                className="absolute top-3 right-3 w-9 h-9 bg-black/75 hover:bg-black text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-[#0c7866] mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Official Flagship Event · {NYIS_2027_EVENT.dateRange}</span>
                </div>
                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#111111]">
                  {NYIS_2027_EVENT.title}
                </h3>
                <p className="text-[13.5px] italic text-[#064e43] mt-1.5">
                  {NYIS_2027_EVENT.quote}
                </p>
                <p className="text-[14px] text-[#2b2b28] leading-relaxed mt-3">
                  {NYIS_2027_EVENT.intro}
                </p>
              </div>

              {/* Event Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white border border-[#e5e5e0] p-3.5">
                  <div className="text-[11px] uppercase font-semibold text-[#064e43] mb-0.5">Event Date</div>
                  <div className="text-[14px] font-semibold text-[#111111]">{NYIS_2027_EVENT.dateRange}</div>
                </div>
                <div className="bg-white border border-[#e5e5e0] p-3.5 sm:col-span-2">
                  <div className="text-[11px] uppercase font-semibold text-[#064e43] mb-0.5">Venue</div>
                  <div className="text-[13.5px] font-medium text-[#111111]">{NYIS_2027_EVENT.venue}</div>
                </div>
              </div>

              {/* Participant Categories */}
              <div>
                <h4 className="font-serif text-lg font-bold text-[#111111] mb-2.5 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#0c7866]" />
                  <span>Participant Categories</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {NYIS_2027_EVENT.categories.map((cat) => (
                    <div key={cat.id} className="bg-white border border-[#e5e5e0] p-3.5">
                      <div className="text-[13.5px] font-semibold text-[#111111]">{cat.label}</div>
                      <div className="text-[12.5px] text-[#2b2b28] mt-0.5">{cat.range}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Official Competition Segments (10) */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h4 className="font-serif text-lg font-bold text-[#111111]">
                    Official Competition Segments (10)
                  </h4>
                  <div className="flex items-center gap-1.5">
                    {(['All', 'Solo', 'Team'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setNyisSegmentFilter(tab)}
                        className={`px-3 py-1 text-[12px] font-medium cursor-pointer transition-colors ${
                          nyisSegmentFilter === tab
                            ? 'bg-[#111111] text-white'
                            : 'bg-white border border-[#dcdcd8] text-[#2b2b28] hover:border-[#111111]'
                        }`}
                      >
                        {tab === 'All' ? 'All (10)' : tab === 'Solo' ? 'Solo (7)' : 'Team (3)'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {NYIS_2027_EVENT.segments
                    .filter((s) => nyisSegmentFilter === 'All' || s.type === nyisSegmentFilter)
                    .map((seg) => (
                      <div key={seg.id} className="bg-white border border-[#e5e5e0] p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono font-bold text-[#0c7866]">
                            SEGMENT {String(seg.num).padStart(2, '0')}
                          </span>
                          <span
                            className={`text-[10.5px] font-semibold uppercase px-2 py-0.5 ${
                              seg.type === 'Team'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-[#0c7866]/10 text-[#064e43]'
                            }`}
                          >
                            {seg.type} Segment
                          </span>
                        </div>
                        <div className="font-serif text-[15.5px] font-bold text-[#111111]">
                          {seg.title}
                        </div>
                        <div className="text-[11.5px] font-medium text-[#064e43]">
                          {seg.eligibility}
                        </div>
                        <p className="text-[13px] text-[#2b2b28] leading-relaxed">
                          {seg.description}
                        </p>
                      </div>
                    ))}
                </div>
              </div>

              {/* Beyond the Competitions + Official Contacts */}
              <div className="bg-white border border-[#e5e5e0] p-5 space-y-4">
                <div>
                  <h4 className="font-serif text-base font-bold text-[#111111] mb-1">
                    Beyond the Competitions
                  </h4>
                  <p className="text-[13.5px] text-[#2b2b28] leading-relaxed">
                    {NYIS_2027_EVENT.beyondText}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#ecece9] grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {NYIS_2027_EVENT.contacts.map((c) => (
                    <div key={c.name} className="flex items-center gap-3 text-[13px]">
                      <div className="w-8 h-8 bg-[#0c7866]/10 text-[#0c7866] flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-[#111111]">{c.name}</div>
                        <div className="text-[11.5px] text-[#2b2b28]/70">{c.role}</div>
                        <div className="font-mono text-[12px] text-[#0c7866]">{c.phone}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Action Footer */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNyisModal(false)}
                  className="px-4 py-2.5 bg-white border border-[#dcdcd8] text-[#111111] text-[13px] font-medium hover:bg-[#ecece9] cursor-pointer"
                >
                  Close
                </button>
                {onOpenJoin && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick()
                      setShowNyisModal(false)
                      onOpenJoin()
                    }}
                    className="px-6 py-2.5 bg-[#0c7866] hover:bg-[#111111] text-white text-[13.5px] font-semibold cursor-pointer inline-flex items-center gap-2 transition-colors"
                  >
                    <span>Register for NYIS 2027</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
