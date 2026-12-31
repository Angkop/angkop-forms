import type { RespondentGroup } from '@/lib/instrument-schema'

/** How many real responses the study needs from each group. */
export const TARGETS: Record<RespondentGroup, number> = { JOB_SEEKER: 30, EXPERT: 10 }

export const GROUPS: RespondentGroup[] = ['JOB_SEEKER', 'EXPERT']

export const GROUP_LABELS: Record<RespondentGroup, string> = { JOB_SEEKER: 'Job seekers', EXPERT: 'IT/AI experts' }

/** Ratings 1 to 5, light to dark, on screen and in Excel. Checked for contrast and visible steps on white. */
export const RATING_COLORS = ['#4dc399', '#24a578', '#0b805a', '#065f46', '#033a2b']

/** Days on the dashboard are counted in this time zone. */
export const TIME_ZONE = 'Asia/Manila'
