import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import UseCaseForm from '../components/UseCaseForm'
import { EmptyState, Loading, PageHeader } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { categorizeUseCase } from '../lib/categorize'
import { supabase } from '../lib/supabase'

export default function EditUseCase() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [useCase, setUseCase] = useState(undefined)

  useEffect(() => {
    supabase
      .from('use_cases')
      .select('id, title, problem, ai_tool, department_id, hours_saved_per_week')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => setUseCase(data))
  }, [id, user.id])

  async function handleSave(values) {
    const { error } = await supabase.from('use_cases').update(values).eq('id', id)
    if (error) return error.message
    // Re-categorize only when the text changed.
    if (values.title !== useCase.title || values.problem !== useCase.problem) {
      await categorizeUseCase(id, values)
    }
    navigate('/')
  }

  if (useCase === undefined) return <Loading />
  if (useCase === null) return <EmptyState>Use case not found.</EmptyState>

  return (
    <div className="animate-rise mx-auto max-w-2xl space-y-6">
      <PageHeader title="Edit use case" />
      <UseCaseForm initial={useCase} onSubmit={handleSave} onCancel={() => navigate('/')} submitLabel="Save changes" />
    </div>
  )
}
