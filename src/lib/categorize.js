import { supabase } from './supabase'

// Asks the categorize-use-case Edge Function (Gemini) for a category and saves it.
// Never throws: if the function is not deployed or the LLM fails, the use case is
// simply saved without a category.
export async function categorizeUseCase(id, { title, problem }) {
  try {
    const { data, error } = await supabase.functions.invoke('categorize-use-case', {
      body: { title, problem },
    })
    if (error || !data?.category) {
      console.warn('Auto-categorization skipped:', error?.message ?? data)
      return null
    }
    await supabase.from('use_cases').update({ category: data.category }).eq('id', id)
    return data.category
  } catch (err) {
    console.warn('Auto-categorization skipped:', err)
    return null
  }
}
