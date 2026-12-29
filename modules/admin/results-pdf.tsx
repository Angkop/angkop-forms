import { Document, Font, Page, renderToBuffer, StyleSheet, Text, View } from '@react-pdf/renderer'
import { GROUP_LABELS, GROUPS, TIME_ZONE } from '@/constants/study'
import { identify, type InstrumentContent } from '@/lib/instrument-schema'
import { toPrintable } from '@/lib/printable-text'
import type { SurveyResponse } from '@/lib/responses'
import { formatMean, interpret, score, type Results } from '@/lib/scoring'

// Breaks lines between words only.
Font.registerHyphenationCallback((word) => [word])

const GREEN = '#004f3b'
const LINE = '#dce5e1'
const GREY = '#4b5b6b'

const styles = StyleSheet.create({
  page: { padding: 44, paddingBottom: 56, fontSize: 9.5, fontFamily: 'Helvetica', color: '#0f172a', lineHeight: 1.4 },
  title: { fontSize: 22, fontFamily: 'Helvetica-Bold', color: GREEN, lineHeight: 1.2 },
  heading: { fontSize: 15, fontFamily: 'Helvetica-Bold', color: GREEN, marginTop: 24, marginBottom: 6 },
  subheading: { fontSize: 11, fontFamily: 'Helvetica-Bold', marginTop: 14, marginBottom: 3 },
  grey: { color: GREY },
  bold: { fontFamily: 'Helvetica-Bold' },
  row: { flexDirection: 'row', borderBottomWidth: 0.75, borderBottomColor: LINE, paddingVertical: 4, gap: 8 },
  grow: { flex: 1 },
  comment: { borderBottomWidth: 0.75, borderBottomColor: LINE, paddingVertical: 5 },
  footer: {
    position: 'absolute',
    top: 804,
    left: 44,
    right: 44,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 8,
    color: GREY
  }
})

type Cell = { text: string; width?: number; isRight?: boolean }

const Row = ({ cells, isHeader = false }: { cells: Cell[]; isHeader?: boolean }) => (
  <View style={styles.row} wrap={false}>
    {cells.map(({ text, width, isRight }, index) => (
      <Text
        key={index}
        style={[
          width ? { width } : styles.grow,
          isRight ? { textAlign: 'right' } : {},
          isHeader ? { color: GREY } : {}
        ]}
      >
        {toPrintable(text)}
      </Text>
    ))}
  </View>
)

const ItemTable = ({ results, scale }: { results: Results; scale: string[] }) =>
  results.criteria.map((criterion) => {
    const [first, ...rest] = criterion.items.map(({ item, n, mean, sd }) => (
      <Row
        key={item.id}
        cells={[
          { text: item.code, width: 32 },
          { text: item.statement },
          { text: String(n), width: 22, isRight: true },
          { text: formatMean(mean), width: 32, isRight: true },
          { text: formatMean(sd), width: 28, isRight: true },
          { text: interpret(mean, scale), width: 88 }
        ]}
      />
    ))
    return (
      <View key={criterion.id}>
        {/* The headings and the first item stay on one page. */}
        <View wrap={false}>
          <Text style={styles.subheading}>
            {toPrintable(`${criterion.name}: ${formatMean(criterion.mean)}, ${interpret(criterion.mean, scale)}`)}
          </Text>
          <Row
            isHeader
            cells={[
              { text: 'Code', width: 32 },
              { text: 'Statement' },
              { text: 'n', width: 22, isRight: true },
              { text: 'Mean', width: 32, isRight: true },
              { text: 'SD', width: 28, isRight: true },
              { text: 'Interpretation', width: 88 }
            ]}
          />
          {first}
        </View>
        {rest}
      </View>
    )
  })

type ReportProps = {
  content: InstrumentContent
  version: number
  isTest: boolean
  hasNames: boolean
  responses: SurveyResponse[]
}

const Report = ({ content, version, isTest, hasNames, responses }: ReportProps) => {
  const today = new Date().toLocaleDateString('en-PH', { timeZone: TIME_ZONE, dateStyle: 'long' })
  const groups = GROUPS.map((group) => {
    const own = responses.filter((response) => response.group === group)
    return { group, count: own.length, results: score(content, own) }
  }).filter((entry) => entry.count > 0)

  return (
    <Document title={`${content.title} results`}>
      <Page size='A4' style={styles.page}>
        {/* First, because a fixed element shows only from the page it is written on. */}
        <View style={styles.footer} fixed>
          <Text>{hasNames ? 'Contains personal information. For the research team only.' : ''}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
        <Text style={styles.title}>{toPrintable(content.title)}</Text>
        <Text style={[styles.grey, { marginTop: 4 }]}>
          {`Results as of ${today}. Version ${version} of the questions, based on ISO/IEC 25010:2011.${isTest ? ' TEST RESPONSES ONLY.' : ''}`}
        </Text>

        <Text style={styles.heading}>Summary</Text>
        <Row
          isHeader
          cells={[
            { text: 'Group' },
            { text: 'Responses', width: 70, isRight: true },
            { text: 'Overall mean', width: 80, isRight: true },
            { text: 'Interpretation', width: 110 }
          ]}
        />
        {groups.map(({ group, count, results }) => (
          <Row
            key={group}
            cells={[
              { text: GROUP_LABELS[group] },
              { text: String(count), width: 70, isRight: true },
              { text: formatMean(results.overall), width: 80, isRight: true },
              { text: interpret(results.overall, content.scale), width: 110 }
            ]}
          />
        ))}
        {groups.length === 0 && <Text>No responses yet.</Text>}
        <Text style={[styles.grey, { marginTop: 8 }]}>
          The overall mean is the average of the criterion means, and each criterion mean is the average of its item
          means. SD is the sample standard deviation (n - 1).
        </Text>

        {groups.map(({ group, results }) => (
          <View key={group}>
            <Text style={styles.heading} minPresenceAhead={90}>
              {GROUP_LABELS[group]}
            </Text>
            <ItemTable results={results} scale={content.scale} />
          </View>
        ))}

        {content.openQuestions.map((question) => {
          const comments = responses.filter((response) => response.comments[question.id])
          if (comments.length === 0) return null
          return (
            <View key={question.id}>
              <Text style={styles.heading} minPresenceAhead={50}>
                {toPrintable(question.label)}
              </Text>
              {comments.map((response) => {
                const name = hasNames ? identify(content, response.profile).name : null
                return (
                  <View key={response.id} style={styles.comment} wrap={false}>
                    <Text>{toPrintable(response.comments[question.id])}</Text>
                    <Text style={styles.grey}>
                      {toPrintable([name, GROUP_LABELS[response.group]].filter(Boolean).join(', '))}
                    </Text>
                  </View>
                )
              })}
            </View>
          )
        })}

        {hasNames && responses.length > 0 && (
          <View>
            <Text style={styles.heading} minPresenceAhead={60}>
              People who answered
            </Text>
            <Row
              isHeader
              cells={[
                { text: 'Name' },
                { text: 'Email' },
                { text: 'Group', width: 80 },
                { text: 'Answered', width: 70 },
                { text: 'Mean', width: 32, isRight: true }
              ]}
            />
            {responses.map((response) => {
              const { name, email } = identify(content, response.profile)
              return (
                <Row
                  key={response.id}
                  cells={[
                    { text: name ?? 'Not asked' },
                    { text: email ?? 'Not asked' },
                    { text: GROUP_LABELS[response.group], width: 80 },
                    {
                      text: response.submittedAt.toLocaleDateString('en-PH', {
                        timeZone: TIME_ZONE,
                        dateStyle: 'medium'
                      }),
                      width: 70
                    },
                    { text: formatMean(score(content, [response]).overall), width: 32, isRight: true }
                  ]}
                />
              )
            })}
          </View>
        )}
      </Page>
    </Document>
  )
}

export const renderResultsPdf = (props: ReportProps) => renderToBuffer(<Report {...props} />)
