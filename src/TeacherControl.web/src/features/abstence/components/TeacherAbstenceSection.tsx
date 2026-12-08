import { Alert, Group, Loader, Stack, Text, Title } from '@mantine/core'
import type { TeacherSectionProps } from '@/shared/teachers'
import { useTeacher } from '../api'
import { MOOD_LABELS, getMoodLevel } from '../mood'
import { LateArrivalHistory } from './LateArrivalHistory'
import { MoodMeter } from './MoodMeter'

/**
 * Sekce Abstence v profilu učitele. Profil kreslí kartu i nadpis, sekce dodá jen
 * náladu a historii pozdních příchodů. Data se načítají přes vlastní API featury.
 */
export function TeacherAbstenceSection({ teacherId }: TeacherSectionProps) {
  const { data: teacher, isPending, isError } = useTeacher(teacherId)

  if (isPending) {
    return <Loader size="sm" />
  }

  if (isError || !teacher) {
    return (
      <Alert color="red" title="Chyba">
        Náladu a pozdní příchody se nepodařilo načíst.
      </Alert>
    )
  }

  return (
    <Stack gap="md">
      <Group align="flex-start" gap="md" wrap="nowrap">
        <MoodMeter mood={teacher.mood} editable={false} />
        <Stack gap={4}>
          <Title order={3} size="h4">
            Nálada
          </Title>
          <Text size="sm">{MOOD_LABELS[getMoodLevel(teacher.mood)]}</Text>
          <Text size="sm" c="dimmed">
            Dnes nahlášeno {teacher.lateArrivalMinutesToday} min zpoždění.
          </Text>
        </Stack>
      </Group>

      <LateArrivalHistory teacherId={teacherId} />
    </Stack>
  )
}
