import 'server-only'
import { listVersions } from './instruments'
import { getResponses } from './responses'

type Query = Record<string, string | string[] | undefined>

/** Reads `?version=2&data=test` the same way for the results page and the export. */
export async function loadResults(query: Query) {
  const versions = await listVersions()
  const selected = versions.find((entry) => String(entry.version) === query.version) ?? versions[0]
  if (!selected) return null
  const isTest = query.data === 'test'
  return { versions, selected, isTest, responses: await getResponses({ isTest, instrumentId: selected.id }) }
}
