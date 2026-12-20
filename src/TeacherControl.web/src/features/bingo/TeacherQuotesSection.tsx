import { Alert, Text } from '@mantine/core'
import type { TeacherSectionProps } from '@/shared/teachers'
import { useTeacherQuotes } from './api'

export function TeacherQuotesSection({ teacherId }: TeacherSectionProps) {
  const {
    data: quotes,
    isPending,
    isError,
  } = useTeacherQuotes({
    teacherId: String(teacherId),
  })

  if (isPending) return <Text c="dimmed">Načítám schválené hlášky…</Text>
  if (isError) {
    return (
      <Alert color="red" title="Hlášky se nepodařilo načíst">
        Obnovte stránku a zkuste to znovu.
      </Alert>
    )
  }
  if (quotes.length === 0) return <Text c="dimmed">Zatím žádné hlášky</Text>

  return quotes.map((quote) => <Text key={quote.id}>„{quote.quote}“</Text>)
}
