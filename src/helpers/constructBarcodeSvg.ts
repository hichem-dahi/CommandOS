import JsBarcode from 'jsbarcode'
import type { TablesInsert } from '@/types/database.types'

export function constructBarcodeRefSvg(
  barcodeRef: SVGSVGElement,
  model: string,
  product: TablesInsert<'products'>
) {
  // Clear existing content
  barcodeRef.innerHTML = ''

  if (!model || !product) {
    return barcodeRef
  }

  try {
    // Step 1: Measure barcode dimensions using temporary SVG
    const tempSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    tempSvg.style.position = 'absolute'
    tempSvg.style.visibility = 'hidden'
    tempSvg.style.width = '0'
    tempSvg.style.height = '0'
    document.body.appendChild(tempSvg)

    const tempGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    tempSvg.appendChild(tempGroup)

    JsBarcode(tempGroup, model.toString(), {
      width: 2,
      height: 40,
      margin: 0, // No margin - we'll center it ourselves
      displayValue: false,
      format: 'CODE128'
    })

    const barcodeBBox = tempGroup.getBBox()
    const actualBarcodeWidth = barcodeBBox.width || 200
    const barcodeHeight = barcodeBBox.height || 40
    // Add padding on sides for better appearance and to ensure centering
    const sidePadding = 10
    const svgWidth = actualBarcodeWidth + sidePadding * 2
    // Center the barcode horizontally by offsetting it by the side padding
    const barcodeXOffset = sidePadding

    // Clean up temporary SVG
    document.body.removeChild(tempSvg)

    // Step 2: Calculate layout dimensions
    const codeY = 18 // Code position
    const nameY = 36 // Name position (18px below code)
    const barcodeStartY = 52 // Barcode starts here (16px below name)
    const priceY = barcodeStartY + barcodeHeight + 18 // Price below barcode
    const totalHeight = priceY + 20 // Total height with bottom padding
    const centerX = svgWidth / 2

    // Step 3: Set SVG dimensions
    barcodeRef.setAttribute('width', svgWidth.toString())
    barcodeRef.setAttribute('height', totalHeight.toString())
    barcodeRef.setAttribute('viewBox', `0 0 ${svgWidth} ${totalHeight}`)
    barcodeRef.setAttribute('preserveAspectRatio', 'xMidYMid meet')

    // Step 4: Create text element for product code (top)
    const codeText = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    codeText.setAttribute('x', centerX.toString())
    codeText.setAttribute('y', codeY.toString())
    codeText.setAttribute('text-anchor', 'middle')
    codeText.setAttribute('font-size', '14')
    codeText.setAttribute('font-weight', 'bold')
    codeText.setAttribute('fill', '#000000')
    codeText.textContent = product.code || ''

    // Step 5: Create text element for product name (below code)
    const nameText = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    nameText.setAttribute('x', centerX.toString())
    nameText.setAttribute('y', nameY.toString())
    nameText.setAttribute('text-anchor', 'middle')
    nameText.setAttribute('font-size', '14')
    nameText.setAttribute('font-weight', 'bold')
    nameText.setAttribute('fill', '#000000')
    const name = (product.name || '').trim()
    nameText.textContent = name.length > 40 ? name.substring(0, 40) + '...' : name

    // Step 6: Create barcode group positioned below name and centered horizontally
    const barcodeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    JsBarcode(barcodeGroup, model.toString(), {
      width: 2,
      height: 40,
      margin: 0, // No margin - we handle spacing ourselves
      displayValue: false,
      format: 'CODE128'
    })
    // Position the barcode element (JsBarcode creates it as the second child)
    if (barcodeGroup.children.length > 1) {
      barcodeGroup.children[1].setAttribute(
        'transform',
        `translate(${barcodeXOffset}, ${barcodeStartY})`
      )
    }

    // Step 7: Create text element for price (below barcode)
    const priceText = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    priceText.setAttribute('x', centerX.toString())
    priceText.setAttribute('y', priceY.toString())
    priceText.setAttribute('text-anchor', 'middle')
    priceText.setAttribute('font-size', '18')
    priceText.setAttribute('font-weight', 'bold')
    priceText.setAttribute('fill', '#000000')
    priceText.textContent = `${product.price || 0} DA`

    // Step 8: Append all elements in order
    // Append barcode first, then text elements (order matters for proper layering)
    barcodeRef.appendChild(barcodeGroup)
    barcodeRef.appendChild(codeText)
    barcodeRef.appendChild(nameText)
    barcodeRef.appendChild(priceText)

    return barcodeRef
  } catch (error) {
    console.error('Error constructing barcode SVG:', error)
    // Return empty SVG on error
    return barcodeRef
  }
}
