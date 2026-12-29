import 'server-only'
import ExcelJS from 'exceljs'
import { GROUP_LABELS, GROUPS } from '@/constants/study'
import type { InstrumentContent } from './instrument-schema'
import { responseRows } from './response-rows'
import type { SurveyResponse } from './responses'
import { interpret, round2, score } from './scoring'

type Options = { content: InstrumentContent; version: number; responses: SurveyResponse[]; hasNames: boolean }
type Cell = string | number | null

function addSheet(book: ExcelJS.Workbook, name: string, rows: Cell[][], widths: number[]) {
  const sheet = book.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] })
  sheet.addRows(rows)
  widths.forEach((width, index) => (sheet.getColumn(index + 1).width = width))
  sheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF004F3B' } }
  })
  sheet.eachRow((row) => (row.alignment = { vertical: 'top', wrapText: true }))
  return sheet
}

const rounded = (value: number | null) => (value === null ? null : round2(value))

/** A summary, one sheet of item scores per group, and the raw answers. */
export async function buildXlsx({ content, version, responses, hasNames }: Options) {
  const book = new ExcelJS.Workbook()
  const groups = GROUPS.map((group) => {
    const own = responses.filter((response) => response.group === group)
    return { group, count: own.length, results: score(content, own) }
  })

  const summary: Cell[][] = [['Group', 'Criterion', 'Responses', 'Mean', 'Interpretation']]
  for (const { group, count, results } of groups) {
    for (const { name, mean } of results.criteria) {
      if (count > 0) summary.push([GROUP_LABELS[group], name, count, rounded(mean), interpret(mean, content.scale)])
    }
    summary.push([
      GROUP_LABELS[group],
      'Overall mean',
      count,
      rounded(results.overall),
      interpret(results.overall, content.scale)
    ])
  }
  const summarySheet = addSheet(book, 'Summary', summary, [18, 28, 12, 10, 20])
  summarySheet.getColumn(4).numFmt = '0.00'
  summarySheet.eachRow((row) => {
    if (row.getCell(2).value === 'Overall mean') row.font = { bold: true }
  })

  for (const { group, results } of groups) {
    const rows: Cell[][] = [
      ['Criterion', 'Code', 'Sub-characteristic', 'Statement', ...content.scale, 'n', 'Mean', 'SD', 'Interpretation'],
      ...results.criteria.flatMap((criterion) =>
        criterion.items.map(({ item, counts, n, mean, sd }) => [
          criterion.name,
          item.code,
          item.subCharacteristic,
          item.statement,
          ...counts,
          n,
          rounded(mean),
          rounded(sd),
          interpret(mean, content.scale)
        ])
      )
    ]
    // Excel does not allow a slash in a sheet's name.
    const name = GROUP_LABELS[group].replaceAll('/', ' ')
    const sheet = addSheet(book, name, rows, [24, 8, 26, 60, 11, 11, 11, 11, 11, 6, 8, 8, 20])
    sheet.getColumn(11).numFmt = '0.00'
    sheet.getColumn(12).numFmt = '0.00'
  }

  const raw = responseRows({ content, version, responses, hasNames })
  addSheet(
    book,
    'Responses',
    raw,
    raw[0].map((heading) => (String(heading).length <= 4 ? 7 : 24))
  )
  return book.xlsx.writeBuffer()
}
