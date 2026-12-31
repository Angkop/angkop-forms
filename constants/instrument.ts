import type { Audience, InstrumentContent, RatingItem } from '@/lib/instrument-schema'

/** The paper does not name sub-characteristics, so they start blank. */
const item = (code: string, statement: string, audience: Audience = 'BOTH'): RatingItem => ({
  id: code,
  code,
  subCharacteristic: '',
  statement,
  audience
})

/** The quality model's own names, offered as suggestions when the team edits an item. */
export const ISO_25010_2011: Record<string, string[]> = {
  'Functional Suitability': ['Functional completeness', 'Functional correctness', 'Functional appropriateness'],
  'Performance Efficiency': ['Time behaviour', 'Resource utilization', 'Capacity'],
  Compatibility: ['Co-existence', 'Interoperability'],
  Usability: [
    'Appropriateness recognizability',
    'Learnability',
    'Operability',
    'User error protection',
    'User interface aesthetics',
    'Accessibility'
  ],
  Reliability: ['Maturity', 'Availability', 'Fault tolerance', 'Recoverability'],
  Security: ['Confidentiality', 'Integrity', 'Non-repudiation', 'Accountability', 'Authenticity'],
  Maintainability: ['Modularity', 'Reusability', 'Analysability', 'Modifiability', 'Testability'],
  Portability: ['Adaptability', 'Installability', 'Replaceability']
}

/** The starting questionnaire, written to the database by `pnpm db:seed`. After that the team edits
    the questions at /admin/questions; changing this file does not change a survey that already exists.

    The statements, their order and the scale are Appendix A of the paper, word for word.
    Only experts rate Maintainability, since job seekers do not see the code. */
export const SEED_INSTRUMENT: InstrumentContent = {
  title: 'Angkop evaluation survey',
  welcome:
    'Thank you for helping us evaluate Angkop, a job matching and career recommendation system. You will try the app first, then rate it on a 5-point scale.',
  consent:
    'We are BS Computer Science students of Lyceum of Alabang evaluating Angkop, our thesis project. This survey asks for a short background profile and your ratings of the system. Participation is voluntary, and you may stop at any time before submitting. We ask for your name and email address so that the team can confirm who answered and contact you about your response. Only the research team can see them, and they are never published. Each link has a code so that it can be used only once; the team keeps a private record of who received each code. Responses are used only for this study, reported as group results, and handled in accordance with the Data Privacy Act of 2012 (RA 10173).',
  contact: '',
  retainUntil: '',
  appUrl: '',
  scale: ['Poor', 'Fair', 'Good', 'Very Good', 'Excellent'],
  tasks: [
    { id: 'taskProfile', text: 'Sign in and complete a profile', audience: 'BOTH' },
    { id: 'taskMatches', text: 'Open the ranked matches and read one match score', audience: 'BOTH' },
    { id: 'taskSave', text: 'Save a job and change its application status', audience: 'BOTH' },
    { id: 'taskSkillGap', text: 'Open the Skill Gaps page and view a recommended course', audience: 'BOTH' },
    { id: 'taskLetter', text: 'Generate and edit a cover letter', audience: 'BOTH' },
    { id: 'taskExtension', text: 'View a match score through the browser extension (on a desktop)', audience: 'BOTH' },
    { id: 'taskCode', text: 'Review the architecture and source code, or attend a walkthrough', audience: 'EXPERT' }
  ],
  profile: [
    { id: 'name', label: 'Full name', type: 'name', options: [], audience: 'BOTH' },
    { id: 'email', label: 'Email address', type: 'email', options: [], audience: 'BOTH' },
    {
      id: 'ageRange',
      label: 'Age range',
      type: 'single',
      options: ['18–20', '21–23', '24–26', '27–30', '31 and above'],
      audience: 'BOTH'
    },
    {
      id: 'status',
      label: 'Current status',
      type: 'single',
      options: ['Student', 'Fresh graduate', 'Unemployed', 'Employed and looking'],
      audience: 'JOB_SEEKER'
    },
    { id: 'field', label: 'Field of study or work', type: 'text', options: [], audience: 'JOB_SEEKER' },
    {
      id: 'platforms',
      label: 'Job platforms used before',
      type: 'multi',
      options: ['JobStreet', 'Indeed', 'LinkedIn', 'Kalibrr', 'Facebook groups', 'Other', 'None'],
      audience: 'JOB_SEEKER'
    },
    { id: 'jobTitle', label: 'Job title or specialization', type: 'text', options: [], audience: 'EXPERT' },
    {
      id: 'experience',
      label: 'Years of IT/AI experience',
      type: 'single',
      options: ['Less than 1', '1–3', '4–6', '7–10', 'More than 10'],
      audience: 'EXPERT'
    }
  ],
  criteria: [
    {
      id: 'functionalSuitability',
      name: 'Functional Suitability',
      items: [
        item(
          'FS1',
          'The system provides the functions needed to match job seekers to jobs, including match scores, skill gap reports, course recommendations, and application tracking.'
        ),
        item('FS2', "The match scores and skill gaps shown are relevant to the user's profile.")
      ]
    },
    {
      id: 'reliability',
      name: 'Reliability',
      items: [
        item('RE1', 'The system works consistently without unexpected errors.'),
        item('RE2', 'The system remains usable after an error or interruption.')
      ]
    },
    {
      id: 'usability',
      name: 'Usability',
      items: [
        item('US1', 'The dashboard and the browser extension are easy to learn and use.'),
        item('US2', 'The match score colors and labels (strong, partial, weak) are easy to understand.')
      ]
    },
    {
      id: 'performanceEfficiency',
      name: 'Performance Efficiency',
      items: [
        item('PE1', 'The match score appears within an acceptable time after a job listing is opened.'),
        item('PE2', 'The dashboard loads and responds quickly.')
      ]
    },
    {
      id: 'maintainability',
      name: 'Maintainability',
      items: [
        item('MA1', 'The system is organized into modules that can be updated independently.', 'EXPERT'),
        item(
          'MA2',
          'The system can be extended, for example with more public job data sources, without changing unrelated parts.',
          'EXPERT'
        )
      ]
    },
    {
      id: 'security',
      name: 'Security',
      items: [
        item(
          'SE1',
          "Signing in only through Google OAuth 2.0 protects the user's account and avoids storing passwords."
        ),
        item('SE2', 'Cover letters are shown only as editable drafts and are never sent by the system.')
      ]
    },
    {
      id: 'compatibility',
      name: 'Compatibility',
      items: [
        item('CO1', 'The browser extension works correctly in the supported browser.'),
        item('CO2', 'The dashboard displays and works correctly on both desktop and mobile web browsers.')
      ]
    }
  ],
  openQuestions: [
    { id: 'mostUseful', label: 'What did you find most useful about Angkop?' },
    { id: 'improvements', label: 'What should be improved?' }
  ]
}
