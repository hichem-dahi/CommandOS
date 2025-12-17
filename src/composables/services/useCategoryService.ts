import { computed } from 'vue'
import type { Tables, TablesInsert } from '@/types/database.types'
import { useUpsertDataDb } from '@/composables/db/useUpsertDataDb'
import { useGetProductsCategoriesDb } from '@/composables/db/products/useGetProductsCategoriesDb'
import self from '@/composables/localStore/useSelf'

/**
 * Unified service for all category CRUD operations
 * Handles category creation, updates, deletion, and retrieval
 */
export function useCategoryService() {
  const upsertCategoriesDb = useUpsertDataDb<Tables<'products_categories'>>('products_categories')
  const { q: categoriesQuery } = useGetProductsCategoriesDb()

  /**
   * Get all categories for the current organization
   */
  const categories = computed(
    () => (categoriesQuery.rows.value || []) as unknown as TablesInsert<'products_categories'>[]
  )

  /**
   * Create a new category
   */
  async function createCategory(categoryData: Omit<TablesInsert<'products_categories'>, 'org_id'>) {
    const categoryPayload: TablesInsert<'products_categories'> = {
      ...categoryData,
      org_id: self.value.current_org?.id || '',
      _synced: false
    }

    await upsertCategoriesDb.execute([categoryPayload])

    return {
      category: upsertCategoriesDb.data.value?.[0],
      success: upsertCategoriesDb.isSuccess.value,
      error: upsertCategoriesDb.error.value
    }
  }

  /**
   * Update an existing category
   */
  async function updateCategory(categoryData: TablesInsert<'products_categories'>) {
    if (!categoryData.id) {
      throw new Error('Category ID is required for update')
    }

    const categoryPayload: TablesInsert<'products_categories'> = {
      ...categoryData,
      org_id: categoryData.org_id || self.value.current_org?.id || '',
      _synced: false
    }

    await upsertCategoriesDb.execute([categoryPayload])

    return {
      category: upsertCategoriesDb.data.value?.[0],
      success: upsertCategoriesDb.isSuccess.value,
      error: upsertCategoriesDb.error.value
    }
  }

  /**
   * Create or update a category (upsert)
   */
  async function upsertCategory(categoryData: TablesInsert<'products_categories'>) {
    const categoryPayload: TablesInsert<'products_categories'> = {
      ...categoryData,
      org_id: categoryData.org_id || self.value.current_org?.id || '',
      _synced: false
    }

    await upsertCategoriesDb.execute([categoryPayload])

    return {
      category: upsertCategoriesDb.data.value?.[0],
      success: upsertCategoriesDb.isSuccess.value,
      error: upsertCategoriesDb.error.value
    }
  }

  /**
   * Find a category by name
   */
  function findCategoryByName(name: string) {
    return categories.value.find((c) => c.name === name)
  }

  /**
   * Find a category by ID
   */
  function findCategoryById(id: string) {
    return categories.value.find((c) => c.id === id)
  }

  return {
    // State
    categories,
    isLoading: computed(() => upsertCategoriesDb.isLoading.value),
    isSuccess: computed(() => upsertCategoriesDb.isSuccess.value),
    error: computed(() => upsertCategoriesDb.error.value),

    // Methods
    createCategory,
    updateCategory,
    upsertCategory,
    findCategoryByName,
    findCategoryById,

    // Direct access to underlying composables if needed
    upsertCategoriesDb,
    categoriesQuery
  }
}
