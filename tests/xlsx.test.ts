import ExcelJS from 'exceljs'
import JSZip from 'jszip'
import { expect, it, vi } from 'vitest'
import { SEED_INSTRUMENT } from '@/constants/instrument'
import { allItems } from '@/lib/instrument-schema'
import { buildXlsx } from '@/lib/results-xlsx'

vi.mock('server-only', () => ({}))

const respond = (id: string, rating: (index: number) => number) => ({
  id,
  group: 'EXPERT' as const,
  submittedAt: new Date('2027-01-05T02:00:00Z'),
  profile: { name: 'Ana Cruz', email: 'ana@example.com' },
  comments: {},
  answers: Object.fromEntries(allItems(SEED_INSTRUMENT).map((item, index) => [item.code, rating(index)]))
})

const options = { content: SEED_INSTRUMENT, hasNames: true, view: 'EXPERT' as const, isTest: false }

it('writes a summary with two charts, the results and the responses of the chosen group', async () => {
  const file = await buildXlsx({
    ...options,
    responses: [respond('a', () => 5), respond('b', (index) => 3 + (index % 3))]
  })
  const zip = await JSZip.loadAsync(file)
  expect(Object.keys(zip.files).filter((path) => /charts\/chart\d\.xml$/.test(path))).toHaveLength(2)

  const book = new ExcelJS.Workbook()
  await book.xlsx.load(file.buffer as ArrayBuffer)
  expect(book.worksheets.map((sheet) => sheet.name)).toEqual(['Summary', 'Results', 'Responses'])
  const summary = book.getWorksheet('Summary')
  expect(summary?.getCell('A2').value).toBe('IT/AI experts, real responses, n = 2')
  // The charts read these cells, so the rows must stay where the charts expect them.
  expect(summary?.getCell('A5').value).toBe('Functional Suitability')
  expect(summary?.getCell('A12').value).toBe('Overall mean')
  expect(summary?.getCell('A15').value).toBe('1 Poor')
  expect(summary?.getCell('B19').value).toBe(14 + 4)
  expect(await zip.file('xl/charts/chart1.xml')?.async('string')).toContain('Summary!$B$5:$B$11')
  expect(await zip.file('xl/charts/chart2.xml')?.async('string')).toContain('Summary!$B$15:$B$19')
})

it('leaves the charts out when nobody has answered', async () => {
  const zip = await JSZip.loadAsync(await buildXlsx({ ...options, responses: [] }))
  expect(Object.keys(zip.files).some((path) => path.includes('charts/'))).toBe(false)
})
