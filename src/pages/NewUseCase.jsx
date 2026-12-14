import { useNavigate } from 'react-router-dom'
import UseCaseForm from '../components/UseCaseForm'
import { PageHeader } from '../components/ui'
import { categorizeUseCase } from '../lib/categorize'
import { supabase } from '../lib/supabase'

export default function NewUseCase() {
  const navigate = useNavigate()

  async function handleCreate(values) {
    // user_id and status 'Idea' are set by the database.
    const { data, error } = await supabase.from('use_cases').insert(values).select('id').single()
    if (error) return error.message
    await categorizeUseCase(data.id, values)
    navigate('/')
  }

  return (
    <div className="animate-rise mx-auto max-w-2xl space-y-6">
      <PageHeader title="New use case" subtitle="It starts as an Idea. Your manager reviews it." />
      <UseCaseForm onSubmit={handleCreate} onCancel={() => navigate('/')} submitLabel="Create use case" />
    </div>
  )
}
