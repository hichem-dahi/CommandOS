/**
 * Export utilities for PDF and Excel
 */

import html2pdf from 'html2pdf.js'

/**
 * Export data to Excel format
 */
export function exportToExcel(
  data: any[],
  columns: { key: string; label: string }[],
  filename: string = 'export.xlsx'
) {
  // Create CSV content (simple Excel-compatible format)
  const headers = columns.map((col) => col.label).join(',')
  const rows = data.map((row) =>
    columns
      .map((col) => {
        const value = row[col.key]
        // Escape commas and quotes in CSV
        if (value === null || value === undefined) return ''
        const stringValue = String(value)
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
          return `"${stringValue.replace(/"/g, '""')}"`
        }
        return stringValue
      })
      .join(',')
  )

  const csvContent = [headers, ...rows].join('\n')
  
  // Add BOM for UTF-8 Excel compatibility
  const BOM = '\uFEFF'
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
  
  // Create download link
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', filename.replace('.xlsx', '.csv'))
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Export data to PDF format
 */
export async function exportToPDF(
  data: any[],
  columns: { key: string; label: string }[],
  title: string = 'Export',
  filename: string = 'export.pdf'
) {
  // Create a temporary table element
  const table = document.createElement('table')
  table.style.borderCollapse = 'collapse'
  table.style.width = '100%'
  table.style.fontSize = '10px'
  table.style.fontFamily = 'Arial, sans-serif'

  // Create header row
  const thead = document.createElement('thead')
  const headerRow = document.createElement('tr')
  headerRow.style.backgroundColor = '#f0f0f0'
  headerRow.style.borderBottom = '2px solid #333'

  columns.forEach((col) => {
    const th = document.createElement('th')
    th.textContent = col.label
    th.style.padding = '8px'
    th.style.border = '1px solid #ddd'
    th.style.textAlign = 'left'
    th.style.fontWeight = 'bold'
    headerRow.appendChild(th)
  })
  thead.appendChild(headerRow)
  table.appendChild(thead)

  // Create body rows
  const tbody = document.createElement('tbody')
  data.forEach((row, index) => {
    const tr = document.createElement('tr')
    tr.style.backgroundColor = index % 2 === 0 ? '#fff' : '#f9f9f9'

    columns.forEach((col) => {
      const td = document.createElement('td')
      const value = row[col.key]
      td.textContent = value !== null && value !== undefined ? String(value) : ''
      td.style.padding = '6px'
      td.style.border = '1px solid #ddd'
      tr.appendChild(td)
    })
    tbody.appendChild(tr)
  })
  table.appendChild(tbody)

  // Create container
  const container = document.createElement('div')
  container.style.padding = '20px'
  container.style.fontFamily = 'Arial, sans-serif'

  // Add title
  const titleEl = document.createElement('h2')
  titleEl.textContent = title
  titleEl.style.marginBottom = '20px'
  titleEl.style.fontSize = '18px'
  container.appendChild(titleEl)

  // Add date
  const dateEl = document.createElement('p')
  dateEl.textContent = `Generated: ${new Date().toLocaleString()}`
  dateEl.style.marginBottom = '20px'
  dateEl.style.fontSize = '12px'
  dateEl.style.color = '#666'
  container.appendChild(dateEl)

  container.appendChild(table)

  // Temporarily add to DOM
  container.style.position = 'absolute'
  container.style.left = '-9999px'
  document.body.appendChild(container)

  try {
    // Generate PDF
    const opt = {
      margin: [10, 10, 10, 10],
      filename: filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
    }

    await html2pdf().set(opt).from(container).save()
  } finally {
    // Clean up
    document.body.removeChild(container)
  }
}

