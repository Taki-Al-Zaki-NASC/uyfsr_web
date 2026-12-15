import React, { useState, useRef, useEffect } from 'react'
import { sounds } from '../lib/audio'
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, Calendar, Users, Award, X, Phone, Sparkles } from 'lucide-react'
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

const events: EventItem[] = [
  {
    id: "nyis-2027",
    title: "National Youth Innovation Summit 2027",
    dateDisplay: {
      days: "5–6",
      monthYear: "February 2027",
      duration: "2-Day Summit"
    },
    category: "National Summit & Olympiads",
    uyfsrRole: "Lead Organizer",
    organizer: "United Youth Forum of Science and Research (UYFSR) & DCGPSC Astronomy Club",
    detailsNote: "Venue: Isfendiar Zahed Hasan Auditorium, Bishwo Shahitto Kendro, Dhaka",
    venue: "Isfendiar Zahed Hasan Auditorium, Bishwo Shahitto Kendro, Dhaka, Bangladesh",
    bannerImage: "/images/nyis-2027-banner.jpg",
    description: "A dynamic national platform bringing together aspiring innovators, young researchers, science enthusiasts, and creative minds across 10 Solo & Team competition segments.",
    status: "Upcoming 2027"
  },
  {
    id: "eclipse-2026",
    title: "National Science Eclipse 2026",
    dateDisplay: {
      days: "16–18",
      monthYear: "April 2026",
      duration: "3-Day Event"
    },
    category: "Science Fair & Olympiad",
    uyfsrRole: "Lead Organizer",
    organizer: "United Youth Forum of Science and Research (UYFSR)",
    detailsNote: "Official UYFSR Flagship Program",
    description: "Our flagship national science festival uniting young researchers, students, and aspiring innovators through project exhibitions, science competitions, and theoretical problem-solving olympiads.",
    status: "Upcoming 2026"
  },
  {
    id: "junior-talent-season-1",
    title: "KIDLON Presents Junior Talent Award – Season 1",
    dateDisplay: {
      days: "18",
      monthYear: "July 2026",
      duration: "21-Day Event"
    },
    category: "Talent & Research Search",
    uyfsrRole: "Community Partner",
    organizer: "TWIMBOL (Presented by KIDLON)",
    detailsNote: "Venue Partner: KIDLON",
    description: "A 21-day youth talent discovery program empowering school and college students to showcase original ideas, discover research interests, and receive structured mentorship.",
    status: "Scheduled"
  },
  {
    id: "junior-startup-season-1",
    title: "Junior Startup Challenge – Season 1",
    dateDisplay: {
      days: "3",
      monthYear: "September 2026",
      duration: "Full-Day Summit"
    },
    category: "Innovation & Project Showcase",
    uyfsrRole: "Community Partner",
    organizer: "TWIMBOL",
    detailsNote: "Innovation & Startup Exhibition",
    description: "Encouraging young innovators to turn scientific inquiry and creative prototypes into meaningful societal solutions and community ventures.",
    status: "Scheduled"
  },
  {
    id: "journalism-carnival-2025",
    title: "1st National Journalism Carnival 2025",
    dateDisplay: {
      days: "17–19",
      monthYear: "October 2025",
      duration: "3-Day Event"
    },
    category: "Workshops & Media",
    uyfsrRole: "Workshop Partner",
    organizer: "Adamjee School News Network & Communication Club",
    detailsNote: "Scientific Communication Sessions",
    description: "Specialized three-day educational carnival promoting scientific communication, objective reporting, and analytical journalism among youth.",
    status: "Completed"
  }
]

interface ProjectsTableProps {
  onOpenJoin?: () => void
  eventsData?: EventItem[]
}

export const ProjectsTable: React.FC<ProjectsTableProps> = ({ onOpenJoin, eventsData }) => {
  const activeEvents = eventsData && eventsData.length > 0 ? eventsData : events
  const dynamicCategories = ['All Programs', ...Array.from(new Set(activeEvents.map((e) => e.category)))]
  const [selectedCategory, setSelectedCategory] = useState("All Programs")
  const [query, setQuery] = useState("")
  const [showAllMobile, setShowAllMobile] = useState(false)
  const [showNyisModal, setShowNyisModal] = useState(false)
  const [nyisSegmentFilter, setNyisSegmentFilter] = useState<'All' | 'Solo' | 'Team'>('All')
  const categoryScrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const checkScroll = () => {
    const el = categoryScrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 8)
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 8)
  }

  useEffect(() => {
    checkScroll()
    const el = categoryScrollRef.current
    if (el) {
      el.addEventListener('scroll', checkScroll, { passive: true })
      window.addEventListener('resize', checkScroll)
      return () => {
        el.removeEventListener('scroll', checkScroll)
        window.removeEventListener('resize', checkScroll)
      }
    }
  }, [])

  const scrollCategories = (dir: 'left' | 'right') => {
    sounds.playHover()
    const el = categoryScrollRef.current
    if (!el) return
    const scrollAmount = 220
    el.scrollBy({ left: dir === 'left' ? -scrollAmount : scrollAmount, behavior: 'smooth' })
  }

  const filtered = activeEvents.filter((e) => {
    const matchesQuery =
      e.title.toLowerCase().includes(query.toLowerCase()) ||
      e.organizer.toLowerCase().includes(query.toLowerCase()) ||
      e.description.toLowerCase().includes(query.toLowerCase()) ||
      e.uyfsrRole.toLowerCase().includes(query.toLowerCase())

    const matchesCategory =
      selectedCategory === 'All Programs' || e.category === selectedCategory

    return matchesQuery && matchesCategory
  })

  // On mobile, show top 2 programs by default unless expanded or filtered
  const isFilteredOrSearched = selectedCategory !== 'All Programs' || query.trim().length > 0
  const displayedEvents = (showAllMobile || isFilteredOrSearched) ? filtered : filtered.slice(0, 2)

  return (
    <section id="events" className="py-14 sm:py-16 bg-[#ecece9] text-left">
      <div className="max-w-6xl mx-auto px-6 sm:px-8">
        {/* Section Heading - Clean Executive Header */}
        <div data-reveal className="mb-8">
          <h2 className="section-title text-[#111111] mb-2">
            Events and programs organized
          </h2>
          <p className="text-[15px] text-[#2b2b28] max-w-[55ch]">
            Explore our calendar of national science fairs, talent awards, startup summits, and educational workshops.
          </p>
        </div>

        {/* FEATURED FLAGSHIP SPOTLIGHT: NATIONAL YOUTH INNOVATION SUMMIT 2027 */}
        <div
          data-reveal
          className="mb-8 bg-[#f7f7f5] border border-[#dcdcd8] hover:border-[#0c7866] transition-colors rounded-xs shadow-xs overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Official Event Banner */}
            <div className="lg:col-span-5 relative bg-[#111111] min-h-[220px] sm:min-h-[260px] overflow-hidden">
              <img
                src={NYIS_2027_EVENT.bannerImage}
                alt={NYIS_2027_EVENT.title}
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-[#0c7866] text-white px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider shadow-sm">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#34d399]"></span>
                </span>
                <span>New Flagship · 2027</span>
              </div>
            </div>

            {/* Event Highlights & CTAs */}
            <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[#064e43] mb-2">
                  <span className="inline-flex items-center gap-1 bg-[#0c7866]/10 px-2.5 py-1 rounded-xs">
                    <Calendar className="w-3.5 h-3.5" />
                    {NYIS_2027_EVENT.dateRange}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white border border-[#dcdcd8] px-2.5 py-1 rounded-xs text-[#2b2b28]">
                    <Award className="w-3.5 h-3.5 text-[#0c7866]" />
                    10 Segments (7 Solo · 3 Team)
                  </span>
                </div>

                <h3 className="font-serif text-2xl sm:text-[28px] font-bold text-[#111111] leading-tight mb-2">
                  {NYIS_2027_EVENT.title}
                </h3>

                <p className="text-[13px] italic text-[#064e43] mb-2.5">
                  {NYIS_2027_EVENT.quote}
                </p>

                <p className="text-[14px] text-[#2b2b28] leading-relaxed mb-3">
                  {NYIS_2027_EVENT.intro}
                </p>

                <div className="flex items-start gap-2 text-[12.5px] text-[#2b2b28] bg-white border border-[#e5e5e0] p-2.5 rounded-xs">
                  <MapPin className="w-4 h-4 text-[#0c7866] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-[#111111]">Venue:</span> {NYIS_2027_EVENT.venue}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#e5e5e0] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5 text-[11.5px] text-[#2b2b28]">
                  <span className="px-2 py-0.5 bg-white border border-[#dcdcd8]">Secondary (6–10)</span>
                  <span className="px-2 py-0.5 bg-white border border-[#dcdcd8]">Higher Secondary (11–Univ)</span>
                  <span className="px-2 py-0.5 bg-white border border-[#dcdcd8]">Open Category</span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick()
                      setShowNyisModal(true)
                    }}
                    className="px-4 py-2 bg-white hover:bg-[#111111] hover:text-white border border-[#111111] text-[#111111] text-[13px] font-medium transition-colors cursor-pointer"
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
                      className="px-4 py-2 bg-[#0c7866] hover:bg-[#111111] text-white text-[13px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 group/nyis"
                    >
                      <span>Register for NYIS 2027</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover/nyis:translate-x-1 transition-transform" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter & Search Bar - High Efficiency Compact Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            {canScrollLeft && (
              <button
                onClick={() => scrollCategories('left')}
                aria-label="Scroll categories left"
                className="hidden sm:flex items-center justify-center w-7 h-7 bg-white hover:bg-[#0c7866] hover:text-white border border-[#dcdcd8] text-[#0c7866] rounded-xs shadow-2xs cursor-pointer transition-colors shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}

            <div 
              ref={categoryScrollRef}
              className="flex overflow-x-auto theme-scrollbar gap-1.5 pb-2.5 -mx-6 px-6 sm:mx-0 sm:px-0 flex-1 min-w-0"
            >
              {dynamicCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={(e) => {
                    sounds.playClick()
                    setSelectedCategory(cat)
                    e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
                  }}
                  className={`px-3 py-1.5 text-[13px] font-medium transition-all duration-200 cursor-pointer shrink-0 rounded-xs active:scale-[0.98] ${
                    selectedCategory === cat
                      ? 'bg-[#111111] text-white shadow-xs'
                      : 'bg-[#f7f7f5] text-[#2b2b28] hover:bg-white hover:text-[#111111] border border-[#dcdcd8]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {canScrollRight && (
              <button
                onClick={() => scrollCategories('right')}
                aria-label="Scroll categories right"
                className="hidden sm:flex items-center justify-center w-7 h-7 bg-white hover:bg-[#0c7866] hover:text-white border border-[#dcdcd8] text-[#0c7866] rounded-xs shadow-2xs cursor-pointer transition-colors shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="w-full sm:w-60 shrink-0">
            <input
              type="text"
              placeholder="Search programs..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full px-3 py-1.5 bg-[#f7f7f5] border border-[#dcdcd8] text-[#111111] text-[13px] rounded-xs focus:outline-none focus:border-[#0c7866] transition-colors"
            />
          </div>
        </div>

        {/* High-Efficiency 2-Column Responsive Grid with Fluid Entrance Animation */}
        <div key={`${selectedCategory}-${query}`} className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {displayedEvents.map((item, idx) => (
            <div
              key={item.id}
              className="animate-fade-scale bg-[#f7f7f5] p-5 sm:p-6 border border-[#e5e5e0] flex flex-col justify-between hover:border-[#0c7866] hover:-translate-y-1 hover:shadow-md transition-all duration-300 group rounded-xs shadow-2xs"
              style={{ animationDelay: `${(idx % 4) * 60}ms` }}
            >
              <div>
                {/* Header: Date + Status Badge with Live Radar Pulse */}
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-[12px] font-semibold text-[#064e43] bg-[#0c7866]/10 px-2.5 py-1 rounded-xs tracking-wide">
                    {item.dateDisplay.days} {item.dateDisplay.monthYear} · {item.dateDisplay.duration}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 text-[11px] font-semibold tracking-wider rounded-xs uppercase flex items-center gap-1.5 ${
                      item.status === 'Upcoming 2027' || item.status === 'Upcoming 2026'
                        ? 'bg-[#0c7866] text-white shadow-xs'
                        : item.status === 'Scheduled'
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'bg-[#ecece9] text-[#2b2b28]'
                    }`}
                  >
                    {(item.status === 'Upcoming 2027' || item.status === 'Upcoming 2026') && (
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#34d399]"></span>
                      </span>
                    )}
                    <span>{item.status}</span>
                  </span>
                </div>

                {/* Subtitle: Track Category & UYFSR Role */}
                <div className="text-[12px] text-[#064e43] font-medium mb-1">
                  {item.category} · UYFSR: {item.uyfsrRole}
                </div>

                {/* Event Title */}
                <h3 className="font-serif text-lg sm:text-xl font-bold text-[#111111] mb-2 group-hover:text-[#0c7866] transition-colors leading-snug">
                  {item.title}
                </h3>

                {/* Event Description (Concise & Readable) */}
                <p className="text-[14px] text-[#2b2b28] leading-relaxed line-clamp-3 mb-4">
                  {item.description}
                </p>
              </div>

              {/* Card Footer: Organizer Credit & Primary Action */}
              <div className="pt-3 border-t border-[#e5e5e0] flex items-center justify-between gap-3 text-[12.5px]">
                <div className="text-[#2b2b28] truncate pr-2">
                  <span className="text-[#2b2b28]/60">By:</span>{' '}
                  <span className="font-medium text-[#111111]">{item.organizer}</span>
                </div>

                {onOpenJoin && (item.status === 'Upcoming 2027' || item.status === 'Upcoming 2026' || item.status === 'Scheduled') ? (
                  <div className="flex items-center gap-2 shrink-0">
                    {item.id === 'nyis-2027' && (
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playClick()
                          setShowNyisModal(true)
                        }}
                        className="px-2.5 py-1.5 bg-white hover:bg-[#ecece9] border border-[#dcdcd8] text-[#111111] text-[12px] font-medium transition-colors cursor-pointer"
                      >
                        Segments
                      </button>
                    )}
                    <button
                      onClick={() => {
                        sounds.playClick()
                        onOpenJoin()
                      }}
                      className="px-3.5 py-1.5 bg-[#111111] hover:bg-[#0c7866] active:scale-[0.98] text-white text-[12.5px] font-medium transition-all duration-200 cursor-pointer shrink-0 inline-flex items-center gap-1.5 group/btn"
                    >
                      <span>Register</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-1 transition-transform duration-200" />
                    </button>
                  </div>
                ) : (
                  <span className="text-[#2b2b28]/60 text-[11px] font-medium shrink-0">
                    Archived
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Mobile View All Expander (Reduces excessive mobile scroll) */}
        {!isFilteredOrSearched && filtered.length > 2 && (
          <div className="md:hidden mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                sounds.playClick()
                setShowAllMobile(!showAllMobile)
              }}
              className="w-full py-2.5 px-4 bg-white hover:bg-[#ecece9] border border-[#dcdcd8] text-[#111111] text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs"
            >
              <span>
                {showAllMobile
                  ? 'Show top 2 programs (Collapse) ↑'
                  : `View all ${filtered.length} programs (${filtered.length - 2} more) ↓`}
              </span>
            </button>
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
            {/* Modal Banner Header */}
            <div className="relative h-44 sm:h-56 bg-[#111111] overflow-hidden">
              <img
                src={NYIS_2027_EVENT.bannerImage}
                alt={NYIS_2027_EVENT.title}
                className="w-full h-full object-cover object-center"
              />
              <button
                type="button"
                onClick={() => setShowNyisModal(false)}
                aria-label="Close summit details"
                className="absolute top-3 right-3 w-9 h-9 bg-black/70 hover:bg-black text-white flex items-center justify-center cursor-pointer transition-colors"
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
