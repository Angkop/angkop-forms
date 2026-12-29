import type { Audience, InstrumentContent, RatingItem } from '@/lib/instrument-schema'

const item = (code: string, subCharacteristic: string, statement: string, audience: Audience = 'BOTH'): RatingItem => ({
  id: code,
  code,
  subCharacteristic,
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

/** Version 1 of the questionnaire, written to the database by `pnpm db:seed`. After that the team edits
    the questions at /admin/questions; changing this file does not change a survey that already exists.

    ISO/IEC 25010:2011 names the characteristics and sub-characteristics. The statements are ours. */
export const SEED_INSTRUMENT: InstrumentContent = {
  title: 'Angkop evaluation survey',
  welcome:
    'Thank you for helping us evaluate Angkop, a job matching and career recommendation system. You will try the app first, then rate it on a 5-point scale.',
  consent:
    'We are BS Computer Science students of Lyceum of Alabang evaluating Angkop, our thesis project. This survey asks for a short background profile and your ratings of the system. Participation is voluntary, and you may stop at any time before submitting. We ask for your name and email address so that the team can confirm who answered and contact you about your response. Only the research team can see them, and they are never published. Each link has a code so that it can be used only once; the team keeps a private record of who received each code. Responses are used only for this study, reported as group results, and handled in accordance with the Data Privacy Act of 2012 (RA 10173).',
  contact: '',
  retainUntil: '',
  appUrl: '',
  scale: ['Strongly Disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly Agree'],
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
          'Functional completeness',
          'Angkop provides the functions I need to find and track job opportunities.'
        ),
        item('FS2', 'Functional correctness', 'The match scores reflect how well the jobs fit the profile I entered.'),
        item('FS3', 'Functional correctness', 'The skill gaps shown are relevant to the jobs I saved.'),
        item('FS4', 'Functional appropriateness', 'The recommended jobs help me decide which jobs to apply for.')
      ]
    },
    {
      id: 'performanceEfficiency',
      name: 'Performance Efficiency',
      items: [
        item('PE1', 'Time behaviour', 'Pages in Angkop load within an acceptable time.'),
        item('PE2', 'Time behaviour', 'Match scores appear within an acceptable time.'),
        item('PE3', 'Resource utilization', 'My device stays responsive while I use Angkop.'),
        item(
          'PE4',
          'Resource utilization',
          "The system's use of caching and stored embeddings is appropriate for its workload.",
          'EXPERT'
        ),
        item(
          'PE5',
          'Capacity',
          "The architecture can support the system's expected number of users and job listings.",
          'EXPERT'
        )
      ]
    },
    {
      id: 'compatibility',
      name: 'Compatibility',
      items: [
        item('CO1', 'Co-existence', 'Angkop works without disrupting other websites or applications I have open.'),
        item('CO2', 'Co-existence', 'The browser extension works without disrupting the job pages it appears on.'),
        item(
          'CO3',
          'Interoperability',
          'Jobs I save through the browser extension appear correctly on my Applications page in Angkop.'
        ),
        item(
          'CO4',
          'Interoperability',
          'The web app, API, and machine learning service exchange data correctly.',
          'EXPERT'
        )
      ]
    },
    {
      id: 'usability',
      name: 'Usability',
      items: [
        item('US1', 'Appropriateness recognizability', 'I could easily tell what Angkop is for.'),
        item('US2', 'Learnability', 'I learned to use Angkop without needing much help.'),
        item('US3', 'Operability', 'Angkop is easy to navigate.'),
        item('US4', 'User error protection', 'Angkop helps me avoid or correct mistakes when I enter information.'),
        item('US5', 'User interface aesthetics', 'The design of Angkop is pleasing to look at.'),
        item('US6', 'Accessibility', 'The text, colors, and buttons are easy to read and use on my device.')
      ]
    },
    {
      id: 'reliability',
      name: 'Reliability',
      items: [
        item('RE1', 'Maturity', 'Angkop worked without errors during my use.'),
        item('RE2', 'Availability', 'Angkop was available whenever I tried to use it.'),
        item(
          'RE3',
          'Fault tolerance',
          'When a problem occurred or information was missing, I could still use the rest of Angkop.'
        ),
        item(
          'RE4',
          'Recoverability',
          'My saved information was still there after I refreshed the page or signed in again.'
        )
      ]
    },
    {
      id: 'security',
      name: 'Security',
      items: [
        item(
          'SE1',
          'Confidentiality',
          'I am confident that my personal information is visible only to authorized people.'
        ),
        item('SE2', 'Authenticity', 'The sign-in process gives me confidence that only I can access my account.'),
        item('SE3', 'Integrity', 'My profile information changes only when I change it.'),
        item('SE4', 'Confidentiality', 'Angkop clearly explains what information it collects and why.'),
        item(
          'SE5',
          'Accountability',
          'User actions in the system can be traced to the account that performed them.',
          'EXPERT'
        ),
        item(
          'SE6',
          'Non-repudiation',
          'The system keeps enough records to show that a recorded action took place.',
          'EXPERT'
        )
      ]
    },
    {
      id: 'maintainability',
      name: 'Maintainability',
      items: [
        item(
          'MA1',
          'Modularity',
          'The system is divided into components that can be changed with little effect on the others.',
          'EXPERT'
        ),
        item('MA2', 'Reusability', 'Components and shared code can be reused in other parts of the system.', 'EXPERT'),
        item(
          'MA3',
          'Analysability',
          'The code structure and documentation make it practical to find the cause of a problem.',
          'EXPERT'
        ),
        item('MA4', 'Modifiability', 'The system can be modified without introducing defects elsewhere.', 'EXPERT'),
        item('MA5', 'Testability', "The system's components can be tested effectively.", 'EXPERT'),
        item(
          'MA6',
          'Modularity',
          'The machine learning service can be updated separately from the rest of the system.',
          'EXPERT'
        )
      ]
    }
  ],
  openQuestions: [
    { id: 'mostUseful', label: 'What did you find most useful about Angkop?' },
    { id: 'improvements', label: 'What should be improved?' }
  ]
}
