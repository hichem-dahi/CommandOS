/**
 * Utility function to populate products with fake data
 * Run this from the browser console:
 * 
 * import { populateProducts } from '@/utils/populateProducts'
 * await populateProducts()
 */

import { upsertProductsDB } from '@/pouchdb/queries/products/upsertProductsDB'
import { upsertDocs, queryDocs } from '@/pouchdb/queries'
import self from '@/composables/localStore/useSelf'

// Electronics products
const electronicsProducts = [
  { name: 'iPhone 15 Pro', price: 999, cost_price: 750, code: 'ELEC-001' },
  { name: 'Samsung Galaxy S24', price: 899, cost_price: 680, code: 'ELEC-002' },
  { name: 'MacBook Pro 16"', price: 2499, cost_price: 2000, code: 'ELEC-003' },
  { name: 'Dell XPS 15', price: 1599, cost_price: 1200, code: 'ELEC-004' },
  { name: 'iPad Air', price: 599, cost_price: 450, code: 'ELEC-005' },
  { name: 'Sony WH-1000XM5 Headphones', price: 399, cost_price: 280, code: 'ELEC-006' },
  { name: 'AirPods Pro', price: 249, cost_price: 180, code: 'ELEC-007' },
  { name: 'Samsung 55" 4K TV', price: 799, cost_price: 600, code: 'ELEC-008' },
  { name: 'LG OLED 65" TV', price: 1499, cost_price: 1100, code: 'ELEC-009' },
  { name: 'PlayStation 5', price: 499, cost_price: 380, code: 'ELEC-010' },
  { name: 'Xbox Series X', price: 499, cost_price: 380, code: 'ELEC-011' },
  { name: 'Nintendo Switch', price: 299, cost_price: 220, code: 'ELEC-012' },
  { name: 'Canon EOS R6 Camera', price: 2499, cost_price: 2000, code: 'ELEC-013' },
  { name: 'GoPro Hero 12', price: 399, cost_price: 300, code: 'ELEC-014' },
  { name: 'DJI Mini 4 Pro Drone', price: 759, cost_price: 600, code: 'ELEC-015' },
  { name: 'Apple Watch Series 9', price: 399, cost_price: 300, code: 'ELEC-016' },
  { name: 'Fitbit Charge 6', price: 159, cost_price: 120, code: 'ELEC-017' },
  { name: 'Kindle Paperwhite', price: 139, cost_price: 100, code: 'ELEC-018' },
  { name: 'Bose SoundLink Speaker', price: 329, cost_price: 250, code: 'ELEC-019' },
  { name: 'JBL Flip 6 Speaker', price: 129, cost_price: 95, code: 'ELEC-020' },
  { name: 'Logitech MX Master 3S Mouse', price: 99, cost_price: 70, code: 'ELEC-021' },
  { name: 'Mechanical Keyboard RGB', price: 149, cost_price: 110, code: 'ELEC-022' },
  { name: 'Webcam 4K Pro', price: 199, cost_price: 150, code: 'ELEC-023' },
  { name: 'External SSD 1TB', price: 129, cost_price: 95, code: 'ELEC-024' },
  { name: 'USB-C Hub Multiport', price: 79, cost_price: 55, code: 'ELEC-025' }
]

// Food products
const foodProducts = [
  { name: 'Organic Rice 5kg', price: 12.99, cost_price: 8.50, code: 'FOOD-001' },
  { name: 'Pasta Spaghetti 1kg', price: 3.49, cost_price: 2.20, code: 'FOOD-002' },
  { name: 'Olive Oil Extra Virgin 1L', price: 15.99, cost_price: 10.50, code: 'FOOD-003' },
  { name: 'Honey Pure 500g', price: 8.99, cost_price: 6.00, code: 'FOOD-004' },
  { name: 'Coffee Beans Arabica 1kg', price: 24.99, cost_price: 18.00, code: 'FOOD-005' },
  { name: 'Tea Green 100 bags', price: 6.99, cost_price: 4.50, code: 'FOOD-006' },
  { name: 'Sugar White 2kg', price: 4.99, cost_price: 3.20, code: 'FOOD-007' },
  { name: 'Flour All Purpose 2kg', price: 5.49, cost_price: 3.50, code: 'FOOD-008' },
  { name: 'Milk Fresh 1L', price: 2.99, cost_price: 2.00, code: 'FOOD-009' },
  { name: 'Eggs Free Range 12pcs', price: 4.99, cost_price: 3.50, code: 'FOOD-010' },
  { name: 'Butter Unsalted 250g', price: 4.49, cost_price: 3.00, code: 'FOOD-011' },
  { name: 'Cheese Cheddar 500g', price: 7.99, cost_price: 5.50, code: 'FOOD-012' },
  { name: 'Yogurt Greek 500g', price: 5.99, cost_price: 4.00, code: 'FOOD-013' },
  { name: 'Bread Whole Wheat', price: 3.49, cost_price: 2.20, code: 'FOOD-014' },
  { name: 'Chicken Breast 1kg', price: 12.99, cost_price: 9.00, code: 'FOOD-015' },
  { name: 'Beef Ground 500g', price: 8.99, cost_price: 6.50, code: 'FOOD-016' },
  { name: 'Salmon Fillet 500g', price: 15.99, cost_price: 12.00, code: 'FOOD-017' },
  { name: 'Tomatoes Fresh 1kg', price: 4.99, cost_price: 3.20, code: 'FOOD-018' },
  { name: 'Potatoes 2kg', price: 3.99, cost_price: 2.50, code: 'FOOD-019' },
  { name: 'Onions 1kg', price: 2.99, cost_price: 1.80, code: 'FOOD-020' },
  { name: 'Bananas 1kg', price: 3.49, cost_price: 2.20, code: 'FOOD-021' },
  { name: 'Apples Red 1kg', price: 4.99, cost_price: 3.50, code: 'FOOD-022' },
  { name: 'Oranges 1kg', price: 3.99, cost_price: 2.80, code: 'FOOD-023' },
  { name: 'Cereal Cornflakes 500g', price: 5.99, cost_price: 4.00, code: 'FOOD-024' },
  { name: 'Chocolate Dark 200g', price: 4.99, cost_price: 3.20, code: 'FOOD-025' }
]

export async function populateProducts() {
  const userId = self.value.current_user?.id
  
  if (!userId) {
    throw new Error('No user logged in. Please log in first.')
  }

  console.log('🛒 Starting to populate products...')
  console.log(`👤 User ID: ${userId}`)

  // First, check if categories exist or create them
  console.log('📁 Checking/creating product categories...')
  
  let electronicsCategoryId: string
  let foodCategoryId: string

  try {
    // Query existing categories (no org_id filter since we removed organizations)
    const existingCategories = await queryDocs('products_categories', {
      selector: {
        deleted: { $ne: true }
      } as any
    })

    // Find or create Electronics category
    let electronicsCategory = existingCategories.find(cat => 
      cat.name.toLowerCase() === 'electronics'
    )
    
    if (!electronicsCategory) {
      electronicsCategory = {
        id: crypto.randomUUID(),
        name: 'Electronics',
        org_id: '', // Placeholder - will be removed in future migration
        synced: false,
        deleted: false
      } as any
      await upsertDocs('products_categories', [electronicsCategory as Record<string, any>])
      console.log('✅ Created Electronics category')
    } else {
      console.log('✅ Found existing Electronics category')
    }
    if (!electronicsCategory) {
      throw new Error('Failed to create or find Electronics category')
    }
    electronicsCategoryId = electronicsCategory.id

    // Find or create Food category
    let foodCategory = existingCategories.find(cat => 
      cat.name.toLowerCase().includes('food') || cat.name.toLowerCase().includes('grocery')
    )
    
    if (!foodCategory) {
      foodCategory = {
        id: crypto.randomUUID(),
        name: 'Food & Groceries',
        org_id: '', // Placeholder - will be removed in future migration
        synced: false,
        deleted: false
      } as any
      await upsertDocs('products_categories', [foodCategory as Record<string, any>])
      console.log('✅ Created Food & Groceries category')
    } else {
      console.log('✅ Found existing Food category')
    }
    if (!foodCategory) {
      throw new Error('Failed to create or find Food category')
    }
    foodCategoryId = foodCategory.id
  } catch (error) {
    console.error('❌ Error with categories:', error)
    throw error
  }

  // Generate products
  const allProducts: Record<string, any>[] = []

  // Electronics products
  console.log('📱 Creating electronics products...')
  electronicsProducts.forEach((product, index) => {
    allProducts.push({
      id: crypto.randomUUID(),
      code: product.code,
      name: product.name,
      org_id: '', // Placeholder - will be removed in future migration
      category_id: electronicsCategoryId,
      price: product.price,
      cost_price: product.cost_price,
      init_qty: Math.floor(Math.random() * 100) + 10, // Random quantity between 10-110
      bar_code: `1234567890${String(index + 1).padStart(3, '0')}`,
      synced: false,
      deleted: false
    })
  })

  // Food products
  console.log('🍎 Creating food products...')
  foodProducts.forEach((product, index) => {
    allProducts.push({
      id: crypto.randomUUID(),
      code: product.code,
      name: product.name,
      org_id: '', // Placeholder - will be removed in future migration
      category_id: foodCategoryId,
      price: product.price,
      cost_price: product.cost_price,
      init_qty: Math.floor(Math.random() * 200) + 50, // Random quantity between 50-250
      bar_code: `9876543210${String(index + 1).padStart(3, '0')}`,
      synced: false,
      deleted: false
    })
  })

  // Insert all products
  console.log(`💾 Inserting ${allProducts.length} products...`)
  
  try {
    const result = await upsertProductsDB(allProducts)
    console.log(`✅ Successfully created ${result.rows.length} products!`)
    console.log(`📊 Breakdown:`)
    console.log(`   - Electronics: ${electronicsProducts.length} products`)
    console.log(`   - Food: ${foodProducts.length} products`)
    
    // Trigger sync after populating products
    console.log('🔄 Syncing with remote database...')
    try {
      const { syncOnce } = await import('@/pouchdb/sync')
      await syncOnce({ silent: false }) // Not silent so user sees sync progress
      console.log('✅ Sync completed!')
    } catch (syncError) {
      console.warn('⚠️ Sync failed (app will continue in offline mode):', syncError)
    }
    
    return {
      success: true,
      count: result.rows.length,
      categories: {
        electronics: electronicsCategoryId,
        food: foodCategoryId
      }
    }
  } catch (error) {
    console.error('❌ Error creating products:', error)
    throw error
  }
}

