import type { Slice, SliceLink } from '@/types/email'

const HEAD_CSS = `\t\tbody,
\t\ttable,
\t\ttd,
\t\ta {
\t\t\t-webkit-text-size-adjust: 100%;
\t\t\t-ms-text-size-adjust: 100%;
\t\t}

\t\ttable,
\t\ttd {
\t\t\tborder-collapse: collapse !important;
\t\t}

\t\timg {
\t\t\t-ms-interpolation-mode: bicubic;
\t\t\tborder: 0;
\t\t\toutline: none;
\t\t\ttext-decoration: none;
\t\t\tdisplay: block;
\t\t}

\t\ta[x-apple-data-detectors] {
\t\t\tcolor: inherit !important;
\t\t\ttext-decoration: none !important;
\t\t}

\t\t@media only screen and (max-width: 620px) {
\t\t\t.email-container {
\t\t\t\twidth: 100% !important;
\t\t\t\tmax-width: 100% !important;
\t\t\t}

\t\t\t.hero-img,
\t\t\t.full-img {
\t\t\t\twidth: 100% !important;
\t\t\t\tmax-width: 100% !important;
\t\t\t\theight: auto !important;
\t\t\t}
\t\t}`

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function buildFullWidthRow(
  cell: Slice,
  link: SliceLink | undefined,
  imgNum: number,
  isFirst: boolean
): string {
  const url = cell.uploadedUrl ?? ''
  const cls = isFirst ? 'hero-img' : 'full-img'
  const comment = `<!-- IMAGEM ${pad(imgNum)} | WIDTH: 600 | URL: ${url} -->`

  const img = `<img src="${url}" width="600" height="${cell.height}" class="${cls}" alt="" style="display:block; width:100%; max-width:600px; height:auto; border:0; outline:none; text-decoration:none;" />`

  const inner = link?.isClickable && link.href
    ? `<a href="${link.href}" target="_blank" style="text-decoration:none; display:block;">\n\t\t\t\t\t\t\t\t\t${img}\n\t\t\t\t\t\t\t\t</a>`
    : img

  return `\t\t\t\t<tr>
\t\t\t\t\t<td align="center" style="padding:0; margin:0;">
\t\t\t\t\t\t<table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation" style="width:100%; max-width:600px; border-collapse:collapse;">
\t\t\t\t\t\t\t<tr>
\t\t\t\t\t\t\t\t<td width="600" align="center" style="padding:0; margin:0;">
\t\t\t\t\t\t\t\t\t${comment}
\t\t\t\t\t\t\t\t\t${inner}
\t\t\t\t\t\t\t\t</td>
\t\t\t\t\t\t\t</tr>
\t\t\t\t\t\t</table>
\t\t\t\t\t</td>
\t\t\t\t</tr>`
}

function buildMultiColRow(
  cells: Slice[],
  links: Record<string, SliceLink>,
  startNum: number
): string {
  const colsHtml = cells.map((cell, i) => {
    const link = links[cell.id]
    const url = cell.uploadedUrl ?? ''
    const imgNum = startNum + i
    const w = cell.width
    const h = cell.height
    const comment = `<!-- IMAGEM ${pad(imgNum)} | WIDTH: ${w} | URL: ${url} -->`

    const img = `<img src="${url}" width="${w}" height="${h}" alt="" style="display:block; width:${w}px; max-width:${w}px; height:auto; border:0; outline:none; text-decoration:none;" />`

    const inner = link?.isClickable && link.href
      ? `<a href="${link.href}" target="_blank" style="text-decoration:none; display:block;">\n\t\t\t\t\t\t\t\t\t${img}\n\t\t\t\t\t\t\t\t</a>`
      : img

    return `\t\t\t\t\t\t\t\t<td width="${w}" align="left" valign="top" style="padding:0; margin:0; vertical-align:top;">
\t\t\t\t\t\t\t\t\t${comment}
\t\t\t\t\t\t\t\t\t${inner}
\t\t\t\t\t\t\t\t</td>`
  }).join('\n')

  return `\t\t\t\t<tr>
\t\t\t\t\t<td align="center" style="padding:0; margin:0;">
\t\t\t\t\t\t<table width="600" cellpadding="0" cellspacing="0" border="0" role="presentation" style="width:100%; max-width:600px; border-collapse:collapse;">
\t\t\t\t\t\t\t<tr>
${colsHtml}
\t\t\t\t\t\t\t</tr>
\t\t\t\t\t\t</table>
\t\t\t\t\t</td>
\t\t\t\t</tr>`
}

export function generateEmailHtml(
  slices: Slice[],
  links: Record<string, SliceLink>
): string {
  const rowMap = new Map<number, Slice[]>()
  for (const slice of slices) {
    if (!rowMap.has(slice.row)) rowMap.set(slice.row, [])
    rowMap.get(slice.row)!.push(slice)
  }

  const sortedRows = [...rowMap.entries()].sort(([a], [b]) => a - b)
  let imgCounter = 0

  const rowsHtml = sortedRows.map(([, cells], rowIdx) => {
    const sorted = [...cells].sort((a, b) => a.col - b.col)

    if (sorted.length === 1) {
      imgCounter++
      return buildFullWidthRow(sorted[0], links[sorted[0].id], imgCounter, rowIdx === 0)
    } else {
      const start = imgCounter + 1
      imgCounter += sorted.length
      return buildMultiColRow(sorted, links, start)
    }
  }).join('\n')

  return `<!doctype html>
<html lang="pt-BR" xmlns="http://www.w3.org/1999/xhtml">

<head>
\t<meta charset="utf-8">
\t<meta http-equiv="x-ua-compatible" content="ie=edge">
\t<meta name="viewport" content="width=device-width, initial-scale=1">
\t<meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">
\t<meta name="x-apple-disable-message-reformatting">
\t<title>Email</title>
\t<style type="text/css">
${HEAD_CSS}
\t</style>
</head>

<body style="margin:0; padding:0; background-color:#ffffff;" bgcolor="#ffffff">
\t<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" role="presentation" style="width:100%; margin:0; padding:0; border-collapse:collapse;">
\t\t<tr>
\t\t\t<td align="center" style="padding:0; margin:0;">
\t\t\t\t<table width="600" cellpadding="0" cellspacing="0" border="0" role="presentation" class="email-container" style="max-width:600px; width:100%; margin:0 auto; border-collapse:collapse;">

${rowsHtml}

\t\t\t\t</table>
\t\t\t</td>
\t\t</tr>
\t</table>

</body>

</html>`
}
