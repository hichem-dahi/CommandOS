import self from '@/composables/localStore/useSelf'
import { DocumentType } from '@/models/models'
import { getDoc } from '@/pouchdb/queries'

export interface PrintDocumentData {
  lines: Array<{
    name: string
    qte: number
    unit_price: number
    total_price: number
  }>
  total: number
  paid: number
  orderId?: string
  orderDate?: string
  documentType?: DocumentType
  paymentMethod?: string
  customerName?: string
  customerPhone?: string
  notes?: string
}

const formatMoney = (amount: number): string => {
  return amount.toFixed(2)
}

const getDocumentTypeName = (docType?: DocumentType): string => {
  switch (docType) {
    case DocumentType.Invoice:
      return 'Invoice'
    case DocumentType.Voucher:
      return 'Receipt'
    case DocumentType.Proforma:
      return 'Proforma Invoice'
    case DocumentType.DeliveryNote:
      return 'Delivery Note'
    default:
      return 'Document'
  }
}

export async function printDocument(data: PrintDocumentData) {
  const store = self.value.current_store
  const warehouse = self.value.current_warehouse
  const currentUser = self.value.current_user

  // Fetch customer info if individual_id is available (we'll need to pass it)
  // For now, use provided customerName and customerPhone

  const documentDate = data.orderDate
    ? new Date(data.orderDate).toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    : new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })

  const documentNumber = data.orderId
    ? `#${data.orderId.substring(0, 8).toUpperCase()}`
    : `#${Date.now().toString().substring(5)}`

  const storeName = store?.name || warehouse?.name || 'Store'
  const storeAddress = store?.address || warehouse?.address || ''
  const storePhone = store?.phone || warehouse?.phone || ''
  const cashierName = currentUser?.name || 'Cashier'

  const documentTypeName = getDocumentTypeName(data.documentType)
  const remaining = data.total - data.paid
  const paymentMethod = data.paymentMethod || 'Cash'

  let documentHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${documentTypeName}</title>
      <style>
        @media print {
          @page {
            size: A4;
            margin: 15mm;
          }
          body {
            margin: 0;
            padding: 0;
          }
        }
        body {
          font-family: 'Arial', sans-serif;
          font-size: 12px;
          max-width: 210mm;
          margin: 0 auto;
          padding: 20px;
          background: white;
        }
        .document-header {
          text-align: center;
          border-bottom: 2px solid #000;
          padding-bottom: 15px;
          margin-bottom: 20px;
        }
        .document-title {
          font-size: 24px;
          font-weight: bold;
          margin-bottom: 10px;
        }
        .document-info {
          font-size: 11px;
          margin: 3px 0;
        }
        .document-section {
          margin: 15px 0;
          padding: 10px 0;
        }
        .document-items {
          margin: 15px 0;
        }
        .document-item {
          margin: 10px 0;
          padding: 8px 0;
          border-bottom: 1px dotted #ccc;
        }
        .item-name {
          font-weight: bold;
          margin-bottom: 3px;
        }
        .item-details {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: #666;
        }
        .document-total {
          text-align: right;
          margin-top: 20px;
          padding-top: 15px;
          border-top: 2px solid #000;
        }
        .total-line {
          margin: 8px 0;
          font-size: 13px;
        }
        .total-amount {
          font-size: 18px;
          font-weight: bold;
          margin-top: 10px;
        }
        .document-footer {
          text-align: center;
          margin-top: 30px;
          padding-top: 15px;
          border-top: 1px dashed #000;
          font-size: 11px;
        }
        .divider {
          border-top: 1px dashed #000;
          margin: 15px 0;
        }
        .customer-info {
          margin: 10px 0;
          padding: 10px;
          background: #f5f5f5;
          border-radius: 5px;
        }
        .payment-info {
          margin-top: 10px;
          padding: 10px;
          background: #f9f9f9;
          border-radius: 5px;
        }
        .notes-section {
          margin-top: 15px;
          padding: 10px;
          font-style: italic;
          color: #666;
        }
      </style>
    </head>
    <body>
      <div class="document-header">
        <div class="document-title">${storeName}</div>
        ${storeAddress ? `<div class="document-info">${storeAddress}</div>` : ''}
        ${storePhone ? `<div class="document-info">Tel: ${storePhone}</div>` : ''}
      </div>

      <div class="document-section">
        <div class="document-info"><strong>${documentTypeName}:</strong> ${documentNumber}</div>
        <div class="document-info"><strong>Date:</strong> ${documentDate}</div>
        <div class="document-info"><strong>Cashier:</strong> ${cashierName}</div>
      </div>

      ${data.customerName ? `
        <div class="customer-info">
          <div><strong>Customer:</strong> ${data.customerName}</div>
          ${data.customerPhone ? `<div><strong>Phone:</strong> ${data.customerPhone}</div>` : ''}
        </div>
      ` : ''}

      <div class="document-items">
        <div class="divider"></div>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="border-bottom: 2px solid #000;">
              <th style="text-align: left; padding: 8px 0;">Item</th>
              <th style="text-align: center; padding: 8px 0;">Qty</th>
              <th style="text-align: right; padding: 8px 0;">Unit Price</th>
              <th style="text-align: right; padding: 8px 0;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${data.lines.map(line => `
              <tr class="document-item">
                <td style="padding: 8px 0;">
                  <div class="item-name">${line.name}</div>
                </td>
                <td style="text-align: center; padding: 8px 0;">${line.qte}</td>
                <td style="text-align: right; padding: 8px 0;">${formatMoney(line.unit_price)} DA</td>
                <td style="text-align: right; padding: 8px 0;">${formatMoney(line.total_price)} DA</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="divider"></div>
      </div>

      <div class="document-total">
        <div class="total-line">
          <strong>Total: ${formatMoney(data.total)} DA</strong>
        </div>
        <div class="payment-info">
          <div class="total-line">
            <strong>Payment Method:</strong> ${paymentMethod}
          </div>
          <div class="total-line">
            <strong>Amount Paid:</strong> ${formatMoney(data.paid)} DA
          </div>
          ${remaining > 0 ? `
            <div class="total-line" style="color: #d32f2f;">
              <strong>Remaining:</strong> ${formatMoney(remaining)} DA
            </div>
          ` : ''}
        </div>
      </div>

      ${data.notes ? `
        <div class="notes-section">
          <strong>Notes:</strong> ${data.notes}
        </div>
      ` : ''}

      <div class="document-footer">
        <div>Thank you for your business!</div>
        ${documentTypeName === 'Proforma Invoice' ? `
          <div style="margin-top: 5px; font-style: italic;">
            This is a proforma invoice and does not constitute a tax invoice.
          </div>
        ` : ''}
      </div>
    </body>
    </html>
  `

  // Create a hidden iframe for printing
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  // Write HTML to iframe
  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document
  if (!iframeDoc) {
    alert('Unable to print document. Please check your browser settings.')
    document.body.removeChild(iframe)
    return
  }

  iframeDoc.open()
  iframeDoc.write(documentHTML)
  iframeDoc.close()

  // Wait for content to load, then print
  iframe.onload = () => {
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus()
        iframe.contentWindow?.print()
      } catch (error) {
        console.error('Print error:', error)
        alert('Unable to print document. Please check your browser settings.')
      }

      // Clean up iframe after printing
      setTimeout(() => {
        if (iframe.parentNode) {
          document.body.removeChild(iframe)
        }
      }, 1000)
    }, 100)
  }

  // Fallback: if onload doesn't fire, try printing after a delay
  setTimeout(() => {
    if (iframe.parentNode) {
      try {
        iframe.contentWindow?.focus()
        iframe.contentWindow?.print()
      } catch (error) {
        console.error('Print error:', error)
      }

      setTimeout(() => {
        if (iframe.parentNode) {
          document.body.removeChild(iframe)
        }
      }, 1000)
    }
  }, 500)
}

