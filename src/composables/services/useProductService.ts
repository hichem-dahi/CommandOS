import { computed, ref } from 'vue'
import type { Tables, TablesInsert } from '@/types/database.types'
import { useUpsertProductsDb } from '@/composables/db/products/useUpsertProductsDb'
import { useSoftDeleteProductsDB } from '@/composables/db/products/useSoftDeleteProductsDb'
import { useUpsertDataDb } from '@/composables/db/useUpsertDataDb'
import { useCategoryService } from './useCategoryService'
import self from '@/composables/localStore/useSelf'

export interface ProductFormData extends Omit<TablesInsert<'products'>, 'category_id'> {
  category_id: string | null
  category?: TablesInsert<'products_categories'> | null
}

/**
 * Unified service for all product CRUD operations
 * Handles product creation, updates, deletion, and category management
 */
export function useProductService() {
  const upsertProductsDb = useUpsertProductsDb()
  const softDeleteProductsDb = useSoftDeleteProductsDB()
  const categoryService = useCategoryService()

  /**
   * Create or update a product with automatic category handling
   * If category is new (no id), it will be created first
   */
  async function upsertProduct(
    productData: ProductFormData,
    categoryData?: TablesInsert<'products_categories'> | null
  ) {
    let categoryId = productData.category_id

    // Handle category creation if needed
    if (categoryData && categoryData.name && !categoryData.id) {
      const result = await categoryService.createCategory(categoryData)
      categoryId = result.category?.id || null
    } else if (categoryData?.id) {
      categoryId = categoryData.id
    }

    // Prepare product data
    const productPayload: TablesInsert<'products'> = {
      ...productData,
      category_id: categoryId,
      org_id: productData.org_id || self.value.current_org?.id || '',
      _synced: false
    }

    // Remove computed/display fields that shouldn't be saved
    const { category, qty, ...cleanProduct } = productPayload as any

    upsertProductsDb.form.value = [{ ...cleanProduct }]
    await upsertProductsDb.execute()

    return {
      product: upsertProductsDb.data.value?.[0],
      success: upsertProductsDb.isSuccess.value,
      error: upsertProductsDb.error.value
    }
  }

  /**
   * Soft delete a product by ID
   */
  async function deleteProduct(productId: string) {
    softDeleteProductsDb.ids.value = [productId]
    await softDeleteProductsDb.execute()

    return {
      success: softDeleteProductsDb.isSuccess.value,
      error: softDeleteProductsDb.error.value
    }
  }

  /**
   * Soft delete multiple products
   */
  async function deleteProducts(productIds: string[]) {
    softDeleteProductsDb.ids.value = productIds
    await softDeleteProductsDb.execute()

    return {
      success: softDeleteProductsDb.isSuccess.value,
      error: softDeleteProductsDb.error.value
    }
  }

  return {
    // State
    isLoading: computed(
      () => upsertProductsDb.isLoading.value || softDeleteProductsDb.isLoading.value
    ),
    isSuccess: computed(
      () => upsertProductsDb.isSuccess.value || softDeleteProductsDb.isSuccess.value
    ),
    error: computed(() => upsertProductsDb.error.value || softDeleteProductsDb.error.value),

    // Methods
    upsertProduct,
    deleteProduct,
    deleteProducts,

    // Direct access to underlying composables if needed
    upsertProductsDb,
    softDeleteProductsDb
  }
}
