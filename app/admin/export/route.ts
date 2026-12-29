import type { NextRequest } from 'next/server'
import { getAdminEmail } from '@/lib/auth'
import { toCsv } from '@/lib/csv'
import { responseRows } from '@/lib/response-rows'
import { loadResults } from '@/lib/results-query'
import { buildXlsx } from '@/lib/results-xlsx'
import { renderResultsPdf } from '@/modules/admin/results-pdf'

const TYPES = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv; charset=utf-8'
}

/** `?format=pdf|xlsx|csv&names=yes|no&version=2&data=real|test`. Names are left out unless asked for. */
export async function GET(request: NextRequest) {
  if (!(await getAdminEmail())) return new Response('Sign in at /admin/login first.', { status: 401 })
  const query = Object.fromEntries(request.nextUrl.searchParams)
  const loaded = await loadResults(query)
  if (!loaded) return new Response('There is no published questionnaire yet.', { status: 404 })
  const { selected, isTest, responses } = loaded

  const format = query.format === 'pdf' || query.format === 'xlsx' ? query.format : 'csv'
  const hasNames = query.names === 'yes'
  const options = { content: selected.content, version: selected.version, responses, hasNames }

  const build = {
    pdf: async () => new Uint8Array(await renderResultsPdf({ ...options, isTest })),
    xlsx: async () => new Uint8Array(await buildXlsx(options)),
    csv: async () => toCsv(responseRows(options))
  }
  const name = ['angkop-survey', `v${selected.version}`, isTest && 'test', hasNames && 'with-names'].filter(Boolean)

  return new Response(await build[format](), {
    headers: {
      'Content-Type': TYPES[format],
      'Content-Disposition': `attachment; filename="${name.join('-')}.${format}"`,
      'Cache-Control': 'no-store'
    }
  })
}
