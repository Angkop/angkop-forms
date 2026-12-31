import 'server-only'
import { getLiveInstrument } from './instruments'
import { getResponses } from './responses'

type Query = Record<string, string | string[] | undefined>

/** Reads `?data=test` the same way for the results page and the export. */
export async function loadResults(query: Query) {
  const isTest = query.data === 'test'
  const [live, responses] = await Promise.all([getLiveInstrument(), getResponses({ isTest })])
  return live && { content: live.content, isTest, responses }
}
