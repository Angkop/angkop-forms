import type { RespondentGroup } from '@/lib/instrument-schema'

/** How many real responses the study needs from each group. */
export const TARGETS: Record<RespondentGroup, number> = { JOB_SEEKER: 30, EXPERT: 10 }

export const GROUPS: RespondentGroup[] = ['JOB_SEEKER', 'EXPERT']

export const GROUP_LABELS: Record<RespondentGroup, string> = { JOB_SEEKER: 'Job seekers', EXPERT: 'IT/AI experts' }

/** Days on the dashboard are counted in this time zone. */
export const TIME_ZONE = 'Asia/Manila'
