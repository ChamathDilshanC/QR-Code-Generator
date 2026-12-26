/** Parses CSV text, including quoted fields that contain commas or newlines. */
export function parseCsv(text: string) {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let quoted = false

  const endField = () => {
    row.push(field.trim())
    field = ""
  }
  const endRow = () => {
    endField()
    if (row.some(Boolean)) rows.push(row)
    row = []
  }

  const source = text.replace(/^\uFEFF/, "")
  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (quoted) {
      if (char !== '"') field += char
      else if (source[i + 1] === '"') field += source[++i]
      else quoted = false
    } else if (char === '"' && !field.trim()) {
      field = ""
      quoted = true
    } else if (char === ",") endField()
    else if (char === "\n") endRow()
    else if (char !== "\r") field += char
  }
  endRow()
  return rows
}

/** Reads label/data pairs, or returns null when there is no data column. */
export function readQrRows(text: string) {
  const [headers = [], ...rows] = parseCsv(text)
  const find = (names: string[]) =>
    headers.findIndex((header) =>
      names.some((name) => header.toLowerCase().includes(name))
    )
  const dataIndex = find(["data", "text", "url"])
  const labelIndex = find(["label", "name", "title"])
  if (dataIndex === -1) return null
  return rows
    .filter((row) => row[dataIndex])
    .map((row, index) => ({
      data: row[dataIndex],
      label: row[labelIndex] || `QR Code ${index + 1}`,
    }))
}

export const SAMPLE_CSV = `Label,Data,Description
GitHub,https://github.com,Code repository
LinkedIn,https://linkedin.com/company/example,Professional profile
Email Contact,mailto:contact@example.com,Business email
Phone Support,tel:+1234567890,Customer support
Office Location,"geo:37.7749,-122.4194",San Francisco office
Welcome Message,Welcome to our service!,Greeting text
Special Offer,https://example.com/promo,Promotional link
Social Media,https://twitter.com/example,Twitter profile`
