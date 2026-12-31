import 'server-only'
import type { RespondentGroup } from './instrument-schema'
import { getLiveInstrument } from './instruments'
import { getResponses } from './responses'

/** Which group a page or file is about. */
export type ResultsView = RespondentGroup | 'ALL'

type Query = Record<string, string | string[] | undefined>

/** Reads `?group=EXPERT&data=test` the same way for the results page and the exports, so a file always
    holds what the page showed. `responses` has everyone, and `shown` just the chosen group. */
export async function loadResults(query: Query) {
  const isTest = query.data === 'test'
  const view: ResultsView = query.group === 'EXPERT' || query.group === 'ALL' ? query.group : 'JOB_SEEKER'
  const [live, responses] = await Promise.all([getLiveInstrument(), getResponses({ isTest })])
  if (!live) return null
  const shown = view === 'ALL' ? responses : responses.filter((response) => response.group === view)
  return { content: live.content, isTest, view, responses, shown }
}
