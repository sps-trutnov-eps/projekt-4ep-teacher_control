import { Alert, Badge, Group, Loader, Stack, Text } from '@mantine/core'
import { useAuth } from '@/shared/auth'
import type { TeacherSectionProps } from '@/shared/teachers'
import { useTeacherAwards } from '../api'
import { getPololetiErrorMessage } from '../errors'

export function TeacherAwards({ teacherId }: TeacherSectionProps) {
  const { isAuthenticated } = useAuth()
  const awards = useTeacherAwards(teacherId)

  if (!isAuthenticated) return null
  if (awards.isError) {
    return (
      <Alert color="red" title="Chyba">
        {getPololetiErrorMessage(awards.error, 'Ocenění se nepodařilo načíst.')}
      </Alert>
    )
  }
  if (awards.isPending) return <Loader size="sm" aria-label="Načítání ocenění" />
  if (awards.data.length === 0) return <Text c="dimmed">Zatím bez ocenění</Text>

  return (
    <Stack gap="sm">
      {awards.data.map((award) => (
        <Group key={`${award.pololeti}-${award.teacherTitleId}`} wrap="nowrap">
          <Badge color="yellow" variant="light" size="lg">
            🏅
          </Badge>
          <Stack gap={2}>
            <Text fw={600}>{award.title}</Text>
            <Text size="sm" c="dimmed">
              {award.pololetiText}
            </Text>
          </Stack>
        </Group>
      ))}
    </Stack>
  )
}
