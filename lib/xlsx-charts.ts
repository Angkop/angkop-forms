import JSZip from 'jszip'

/** ExcelJS cannot write charts, so these are added to the finished file as Excel's own chart parts.
    They are real charts: they can be edited, and copied into Word. */
type Chart = {
  kind: 'bar' | 'pie'
  title: string
  /** Cell ranges on the sheet, such as `Summary!$A$8:$A$14`, with the values they hold. */
  labels: { ref: string; values: string[] }
  numbers: { ref: string; values: (number | null)[] }
  /** One colour for a bar chart, or one per slice. */
  colors: string[]
  /** Top left and bottom right cells, counted from zero. */
  from: { column: number; row: number }
  to: { column: number; row: number }
}

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const DRAWING_ML = 'http://schemas.openxmlformats.org/drawingml/2006'
const RELATIONS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006/relationships'

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const fill = (color: string) => `<a:solidFill><a:srgbClr val="${color.replace('#', '')}"/></a:solidFill>`
const text = (size: number, isBold = false) =>
  `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${size}" b="${isBold ? 1 : 0}">${fill('#0f172a')}</a:defRPr></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr>`

function series({ kind, labels, numbers, colors }: Chart) {
  const points = <T>(values: T[]) =>
    `<c:ptCount val="${values.length}"/>` +
    values
      .map((value, index) => (value === null ? '' : `<c:pt idx="${index}"><c:v>${escape(String(value))}</c:v></c:pt>`))
      .join('')
  const isPie = kind === 'pie'
  const slices = isPie
    ? colors
        .map(
          (color, index) =>
            `<c:dPt><c:idx val="${index}"/><c:bubble3D val="0"/><c:spPr>${fill(color)}<a:ln w="19050">${fill('#ffffff')}</a:ln></c:spPr></c:dPt>`
        )
        .join('')
    : ''
  return (
    '<c:ser><c:idx val="0"/><c:order val="0"/>' +
    (isPie ? '' : `<c:spPr>${fill(colors[0])}</c:spPr><c:invertIfNegative val="0"/>`) +
    slices +
    // An empty last section in the format hides the label of a slice nobody chose.
    `<c:dLbls><c:numFmt formatCode="${isPie ? '0%;;' : '0.00'}" sourceLinked="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>${text(1000, true)}` +
    `<c:dLblPos val="outEnd"/><c:showLegendKey val="0"/><c:showVal val="${isPie ? 0 : 1}"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="${isPie ? 1 : 0}"/><c:showBubbleSize val="0"/></c:dLbls>` +
    `<c:cat><c:strRef><c:f>${labels.ref}</c:f><c:strCache>${points(labels.values)}</c:strCache></c:strRef></c:cat>` +
    `<c:val><c:numRef><c:f>${numbers.ref}</c:f><c:numCache><c:formatCode>General</c:formatCode>${points(numbers.values)}</c:numCache></c:numRef></c:val>` +
    '</c:ser>'
  )
}

const LINE = `<c:spPr><a:ln w="9525">${fill('#dce5e1')}</a:ln></c:spPr>`

/** Horizontal bars on a 0 to 5 scale, in the same order as the table. */
const barPlot = (chart: Chart) =>
  `<c:barChart><c:barDir val="bar"/><c:grouping val="clustered"/><c:varyColors val="0"/>${series(chart)}<c:gapWidth val="70"/><c:axId val="1001"/><c:axId val="1002"/></c:barChart>` +
  `<c:catAx><c:axId val="1001"/><c:scaling><c:orientation val="maxMin"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>${LINE}${text(1000)}<c:crossAx val="1002"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>` +
  `<c:valAx><c:axId val="1002"/><c:scaling><c:orientation val="minMax"/><c:max val="5"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:majorGridlines>${LINE}</c:majorGridlines><c:numFmt formatCode="0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${text(900)}<c:crossAx val="1001"/><c:crosses val="max"/><c:crossBetween val="between"/><c:majorUnit val="1"/></c:valAx>`

const piePlot = (chart: Chart) =>
  `<c:pieChart><c:varyColors val="1"/>${series(chart)}<c:firstSliceAng val="0"/></c:pieChart>`

const chartXml = (chart: Chart) =>
  `${HEAD}<c:chartSpace xmlns:c="${DRAWING_ML}/chart" xmlns:a="${DRAWING_ML}/main" xmlns:r="${RELATIONS}"><c:roundedCorners val="0"/><c:chart>` +
  `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1300" b="1"/></a:pPr><a:r><a:rPr lang="en-US" sz="1300" b="1">${fill('#0f172a')}</a:rPr><a:t>${escape(chart.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>` +
  `<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${chart.kind === 'pie' ? piePlot(chart) : barPlot(chart)}</c:plotArea>` +
  (chart.kind === 'pie' ? `<c:legend><c:legendPos val="r"/><c:overlay val="0"/>${text(1000)}</c:legend>` : '') +
  `<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr>${fill('#ffffff')}<a:ln w="9525">${fill('#dce5e1')}</a:ln></c:spPr></c:chartSpace>`

const anchor = ({ title, from, to }: Chart, index: number) => {
  const corner = (name: string, { column, row }: Chart['from']) =>
    `<xdr:${name}><xdr:col>${column}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:${name}>`
  return (
    `<xdr:twoCellAnchor>${corner('from', from)}${corner('to', to)}<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${index + 2}" name="Chart ${index + 1}" descr="${escape(title)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>` +
    `<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${DRAWING_ML}/chart"><c:chart xmlns:c="${DRAWING_ML}/chart" r:id="rId${index + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`
  )
}

/** Puts charts on the first sheet of a finished workbook that has no drawings of its own. */
export async function addCharts(file: ArrayBuffer | Uint8Array, charts: Chart[]): Promise<Uint8Array> {
  const zip = await JSZip.loadAsync(file)
  const read = async (path: string) => {
    const entry = zip.file(path)
    if (!entry) throw new Error(`The workbook has no ${path}`)
    return entry.async('string')
  }
  const sheetPath = 'xl/worksheets/sheet1.xml'
  const sheetRels = 'xl/worksheets/_rels/sheet1.xml.rels'
  const sheet = await read(sheetPath)
  if (zip.file(sheetRels) || sheet.includes('<drawing')) throw new Error('The first sheet already has linked parts')

  const drawingTag = `<drawing xmlns:r="${RELATIONS}" r:id="rId1"/>`
  zip.file(sheetPath, sheet.replace('</worksheet>', `${drawingTag}</worksheet>`))
  zip.file(
    sheetRels,
    `${HEAD}<Relationships xmlns="${PACKAGE}"><Relationship Id="rId1" Type="${RELATIONS}/drawing" Target="../drawings/drawing1.xml"/></Relationships>`
  )
  zip.file(
    'xl/drawings/drawing1.xml',
    `${HEAD}<xdr:wsDr xmlns:xdr="${DRAWING_ML}/spreadsheetDrawing" xmlns:a="${DRAWING_ML}/main" xmlns:r="${RELATIONS}">${charts.map(anchor).join('')}</xdr:wsDr>`
  )
  const links = charts.map(
    (_, index) =>
      `<Relationship Id="rId${index + 1}" Type="${RELATIONS}/chart" Target="../charts/chart${index + 1}.xml"/>`
  )
  zip.file(
    'xl/drawings/_rels/drawing1.xml.rels',
    `${HEAD}<Relationships xmlns="${PACKAGE}">${links.join('')}</Relationships>`
  )
  charts.forEach((chart, index) => zip.file(`xl/charts/chart${index + 1}.xml`, chartXml(chart)))

  const types = await read('[Content_Types].xml')
  const added = [
    '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>',
    ...charts.map(
      (_, index) =>
        `<Override PartName="/xl/charts/chart${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`
    )
  ]
  zip.file('[Content_Types].xml', types.replace('</Types>', `${added.join('')}</Types>`))
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
}
