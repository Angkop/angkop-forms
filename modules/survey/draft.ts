import { allItems, type InstrumentContent } from '@/lib/instrument-schema'

export type Values = {
  consentedAt: string | null
  tasks: string[]
  profile: Record<string, string | string[]>
  answers: Record<string, number>
  comments: Record<string, string>
}

const EMPTY: Values = { consentedAt: null, tasks: [], profile: {}, answers: {}, comments: {} }

const storageKey = (code: string) => `angkop-survey:${code}`

/** The exact question behind every answer, so an answer is dropped if its question was reworded. */
function wording(content: InstrumentContent): Record<string, string> {
  return Object.fromEntries([
    ['consent', content.consent],
    ...content.profile.map((field) => [
      `profile.${field.id}`,
      JSON.stringify([field.label, field.type, field.options])
    ]),
    ...allItems(content).map((item) => [`answers.${item.code}`, item.statement]),
    ...content.openQuestions.map((question) => [`comments.${question.id}`, question.label])
  ])
}

export function saveDraft(code: string, content: InstrumentContent, values: Values, step: string) {
  try {
    localStorage.setItem(storageKey(code), JSON.stringify({ values, step, wording: wording(content) }))
  } catch {
    // Storage is full or blocked. The survey still works; it just will not survive a refresh.
  }
}

export function loadDraft(code: string, content: InstrumentContent): { values: Values; step: string | null } {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(code)) ?? 'null')
    if (!saved) return { values: EMPTY, step: null }
    const current = wording(content)
    const keep = <T>(section: string, entries: Record<string, T>) =>
      Object.fromEntries(
        Object.entries(entries).filter(([key]) => {
          const path = `${section}.${key}`
          return path in current && saved.wording[path] === current[path]
        })
      )
    const sameConsent = saved.wording.consent === current.consent
    return {
      step: sameConsent ? saved.step : null,
      values: {
        consentedAt: sameConsent ? saved.values.consentedAt : null,
        tasks: saved.values.tasks,
        profile: keep('profile', saved.values.profile),
        answers: keep('answers', saved.values.answers),
        comments: keep('comments', saved.values.comments)
      }
    }
  } catch {
    return { values: EMPTY, step: null }
  }
}

export function clearDraft(code: string) {
  try {
    localStorage.removeItem(storageKey(code))
  } catch {
    // Nothing was stored.
  }
}
