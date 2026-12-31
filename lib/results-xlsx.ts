import 'server-only'
import ExcelJS from 'exceljs'
import { GROUP_LABELS, RATING_COLORS } from '@/constants/study'
import type { InstrumentContent } from './instrument-schema'
import { responseRows } from './response-rows'
import type { SurveyResponse } from './responses'
import type { ResultsView } from './results-query'
import { interpret, ratingCounts, round2, score } from './scoring'
import { addCharts } from './xlsx-charts'

type Options = {
  content: InstrumentContent
  /** Only the group the page was showing. */
  responses: SurveyResponse[]
  hasNames: boolean
  view: ResultsView
  isTest: boolean
}
type Cell = string | number | null

const GREEN = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF004F3B' } } as const

function styleHeader(row: ExcelJS.Row) {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = GREEN
  })
}

function addSheet(book: ExcelJS.Workbook, name: string, rows: Cell[][], widths: number[]) {
  const sheet = book.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] })
  sheet.addRows(rows)
  widths.forEach((width, index) => (sheet.getColumn(index + 1).width = width))
  sheet.eachRow((row) => (row.alignment = { vertical: 'top', wrapText: true }))
  styleHeader(sheet.getRow(1))
  return sheet
}

const rounded = (value: number | null) => (value === null ? null : round2(value))

/** Three sheets for the group on the page: a summary with charts, the results per statement, and the answers. */
export async function buildXlsx({ content, responses, hasNames, view, isTest }: Options): Promise<Uint8Array> {
  const book = new ExcelJS.Workbook()
  const results = score(content, responses)
  const { criteria } = results
  const counts = ratingCounts(results)
  const total = counts.reduce((sum, count) => sum + count, 0)
  const group = view === 'ALL' ? 'Everyone (job seekers and IT/AI experts combined)' : GROUP_LABELS[view]

  const summary = book.addWorksheet('Summary', { views: [{ showGridLines: false }] })
  ;[30, 12, 16, 3].forEach((width, index) => (summary.getColumn(index + 1).width = width))
  summary.addRows([
    [content.title],
    [`${group}, ${isTest ? 'TEST RESPONSES ONLY' : 'real responses'}, n = ${responses.length}`],
    [],
    ['Characteristic', 'Mean', 'Interpretation'],
    ...criteria.map(({ name, mean }) => [name, rounded(mean), interpret(mean)]),
    ['Overall mean', rounded(results.overall), interpret(results.overall)],
    [],
    ['Rating', 'Times given', 'Share'],
    ...counts.map((count, index) => [`${index + 1} ${content.scale[index]}`, count, total ? count / total : null])
  ])
  const firstMean = 5
  const overallRow = firstMean + criteria.length
  const firstRating = overallRow + 3
  summary.getRow(1).font = { bold: true, size: 14 }
  styleHeader(summary.getRow(firstMean - 1))
  styleHeader(summary.getRow(firstRating - 1))
  summary.getRow(overallRow).font = { bold: true }
  for (let row = firstMean; row <= overallRow; row += 1) summary.getCell(row, 2).numFmt = '0.00'
  for (let row = firstRating; row < firstRating + 5; row += 1) summary.getCell(row, 3).numFmt = '0%'

  const items: Cell[][] = [
    ['Characteristic', 'Code', 'Statement', ...content.scale, 'n', 'Mean', 'SD', 'Interpretation'],
    ...criteria.flatMap((criterion) =>
      criterion.items.map(({ item, counts: given, n, mean, sd }) => [
        criterion.name,
        item.code,
        item.statement,
        ...given,
        n,
        rounded(mean),
        rounded(sd),
        interpret(mean)
      ])
    )
  ]
  const resultsSheet = addSheet(book, 'Results', items, [24, 8, 60, 11, 11, 11, 11, 11, 6, 8, 8, 16])
  resultsSheet.getColumn(10).numFmt = '0.00'
  resultsSheet.getColumn(11).numFmt = '0.00'

  const raw = responseRows({ content, responses, hasNames })
  addSheet(
    book,
    'Responses',
    raw,
    raw[0].map((heading) => (String(heading).length <= 4 ? 7 : 24))
  )

  const file = new Uint8Array(await book.xlsx.writeBuffer())
  // An empty chart only looks broken.
  if (total === 0) return file
  const range = (column: string, first: number, length: number) =>
    `Summary!$${column}$${first}:$${column}$${first + length - 1}`
  return addCharts(file, [
    {
      kind: 'bar',
      title: 'Mean for each characteristic',
      labels: { ref: range('A', firstMean, criteria.length), values: criteria.map(({ name }) => name) },
      numbers: { ref: range('B', firstMean, criteria.length), values: criteria.map(({ mean }) => rounded(mean)) },
      colors: ['#047857'],
      from: { column: 4, row: 3 },
      to: { column: 13, row: 21 }
    },
    {
      kind: 'pie',
      title: 'Ratings given',
      labels: {
        ref: range('A', firstRating, 5),
        values: content.scale.map((label, index) => `${index + 1} ${label}`)
      },
      numbers: { ref: range('B', firstRating, 5), values: counts },
      colors: RATING_COLORS,
      from: { column: 4, row: 22 },
      to: { column: 13, row: 40 }
    }
  ])
}
