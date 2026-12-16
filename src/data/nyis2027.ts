export interface SummitSegment {
  id: string
  num: number
  title: string
  type: 'Solo' | 'Team'
  eligibility: string
  description: string
}

export const NYIS_2027_EVENT = {
  id: 'nyis-2027',
  title: 'National Youth Innovation Summit 2027',
  quote: '“Every innovation begins with an idea, but every great future begins with minds bold enough to pursue it.”',
  dateRange: '5–6 February 2027',
  duration: '2-Day Summit',
  venue: 'Isfendiar Zahed Hasan Auditorium, Bishwo Shahitto Kendro, Dhaka, Bangladesh',
  organizer: 'United Youth Forum of Science and Research (UYFSR) & DCGPSC Astronomy Club',
  bannerImage: '/images/nyis-2027-banner.jpg',
  intro:
    'Step into a world where imagination meets innovation and curiosity knows no boundaries. National Youth Innovation Summit 2027 is a dynamic platform that brings together aspiring innovators, young researchers, science enthusiasts, and creative minds for an inspiring celebration of science, technology, intellectual excellence, and artistic expression.',
  beyondText:
    'More than just a competitive platform, the National Youth Innovation Summit 2027 aims to inspire a culture of innovation, encourage intellectual exploration, and connect young minds through shared ideas, knowledge, and experiences. Your ideas deserve a platform. Your creativity deserves an audience. Your innovation deserves a beginning.',
  categories: [
    {
      id: 'secondary',
      label: 'Secondary Category',
      range: 'Classes 6–10'
    },
    {
      id: 'higher-secondary',
      label: 'Higher Secondary Category',
      range: 'Classes 11–University'
    },
    {
      id: 'open',
      label: 'Open Category',
      range: 'Eligible participants across respective segments'
    }
  ],
  segments: [
    {
      id: 'astronomy-olympiad',
      num: 1,
      title: 'Astronomy & Astrophysics Olympiad',
      type: 'Solo',
      eligibility: 'Higher Secondary Category',
      description:
        'Explore the mysteries of celestial objects, cosmic phenomena, and the fundamental principles that govern our universe.'
    },
    {
      id: 'science-olympiad',
      num: 2,
      title: 'Science Olympiad',
      type: 'Solo',
      eligibility: 'Secondary & Higher Secondary Categories',
      description:
        'Challenge your scientific knowledge across physics, chemistry, biology, and other fundamental scientific disciplines.'
    },
    {
      id: 'iq-olympiad',
      num: 3,
      title: 'IQ Olympiad',
      type: 'Solo',
      eligibility: 'Secondary & Higher Secondary Categories',
      description:
        'Test your logical reasoning, analytical abilities, problem-solving skills, and pattern recognition through challenging intellectual tasks.'
    },
    {
      id: 'it-olympiad',
      num: 4,
      title: 'IT Olympiad',
      type: 'Solo',
      eligibility: 'Secondary & Higher Secondary Categories',
      description:
        'Demonstrate your knowledge of information technology, computing, digital systems, and emerging technological concepts.'
    },
    {
      id: 'art-competition',
      num: 5,
      title: 'Art Competition',
      type: 'Solo',
      eligibility: 'Open Category',
      description:
        'Transform your imagination into artistic expression. Showcase your creativity, originality, and artistic vision through visual art.'
    },
    {
      id: 'extempore-speech',
      num: 6,
      title: 'Extempore Speech',
      type: 'Solo',
      eligibility: 'Open Category',
      description:
        'Step forward, think on your feet, and express your thoughts with confidence, clarity, and eloquence.'
    },
    {
      id: 'scifi-story-writing',
      num: 7,
      title: 'Sci-Fi Story Writing',
      type: 'Solo',
      eligibility: 'Open Category',
      description:
        'Craft original science-fiction narratives that bring innovative ideas and extraordinary possibilities to life.'
    },
    {
      id: 'project-display',
      num: 8,
      title: 'Project Display',
      type: 'Team',
      eligibility: 'Secondary & Higher Secondary Categories',
      description:
        'Present innovative projects, practical solutions, and creative ideas that demonstrate scientific understanding and teamwork.'
    },
    {
      id: 'wall-magazine',
      num: 9,
      title: 'Wall Magazine',
      type: 'Team',
      eligibility: 'Secondary & Higher Secondary Categories',
      description:
        'Collaborate with your team to create engaging visual publications combining scientific knowledge, research, and artistic presentation.'
    },
    {
      id: 'photography',
      num: 10,
      title: 'Photography – DSLR & Mobile',
      type: 'Team',
      eligibility: 'Open Category',
      description:
        'Capture extraordinary perspectives, tell compelling visual stories, and showcase your photographic creativity through DSLR or mobile photography.'
    },
    {
      id: 'scientific-research',
      num: 11,
      title: 'Scientific Research',
      type: 'Solo',
      eligibility: 'Open Category',
      description:
        'Submit an original scientific research paper, empirical study, or analytical manuscript (PDF / Word document) for review by university researchers and academic judges.'
    }
  ] as SummitSegment[],
  contacts: [
    {
      name: 'Mustafiz Bin Jihad',
      role: 'Chief Executive Officer (CEO)',
      phone: '+880 1824-798147'
    },
    {
      name: 'Shahriar Mejba',
      role: 'Chief Operating Officer (COO)',
      phone: '+880 1410-581821'
    }
  ]
}
