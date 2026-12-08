import { Group, Stack, Text } from '@mantine/core'
import { useState } from 'react'
import { PageHeader } from '@/shared/ui'
import { useAuth } from '@/shared/auth'
import { TeacherAvatar } from '@/shared/teachers'
import { MOOD_COLORS, MOOD_LABELS, getMoodLevel } from '../mood'
import type { Teacher } from '../types'
import { DelayForm } from './DelayForm'
import { LateArrivalHistory } from './LateArrivalHistory'
import { ModeMenu, type DetailTab } from './ModeMenu'
import { MoodMeter } from './MoodMeter'
import { TeacherStars } from './TeacherStars'

interface TeacherDetailProps {
  teacher: Teacher
}

/**
 * Detail učitele podle designu. Metr nálady sedí podle návrhu vpravo nahoře profilu.
 * Záložka Zobrazit: dnešní zpoždění a metr jen pro čtení. Záložka Hodnotit: metr jde vybrat
 * kliknutím, ale na backend se hodnota odešle až tlačítkem "Uložit" ve formuláři.
 */
export function TeacherDetail({ teacher }: TeacherDetailProps) {
  const { isAuthenticated } = useAuth()
  const [tab, setTab] = useState<DetailTab>('view')
  // Klik na úroveň v metru je zatím jen lokální výběr, aby šlo chybu opravit před uložením.
  const [selectedMood, setSelectedMood] = useState<number | null>(null)

  const canRate = isAuthenticated && tab === 'rate'
  const shownMood = selectedMood ?? teacher.mood
  const moodLevel = getMoodLevel(shownMood)
  // Posílá se jen hodnota, která se proti backendu opravdu změnila (sdílený cooldown).
  const moodToSave = selectedMood !== null && selectedMood !== teacher.mood ? selectedMood : null

  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-start" gap="sm" wrap="nowrap">
        <PageHeader title={teacher.name} description="Profil učitele — zpoždění a nálada" />
        {isAuthenticated ? <ModeMenu value={tab} onChange={setTab} /> : null}
      </Group>

      {/* wrap="nowrap" drží metr vpravo i na mobilu — jinak by spadl na vlastní řádek vlevo. */}
      <Group align="flex-start" justify="space-between" gap="md" wrap="nowrap">
        <Group gap="md" wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
          <TeacherAvatar
            name={teacher.name}
            photoUrl={teacher.photoUrl}
            size={96}
            radius="xl"
            color={MOOD_COLORS[moodLevel]}
            aria-label={`Nálada učitele: ${MOOD_LABELS[moodLevel]}`}
          />
          <Stack gap={4} style={{ minWidth: 0 }}>
            {teacher.rating !== null ? <TeacherStars rating={teacher.rating} /> : null}
            <Text size="sm" c="dimmed">
              Nálada podle zpětné vazby studentů
            </Text>
          </Stack>
        </Group>

        <MoodMeter mood={shownMood} editable={canRate} onSelect={setSelectedMood} />
      </Group>

      {canRate ? (
        <DelayForm teacherId={teacher.id} mood={moodToSave} />
      ) : (
        <Stack gap="xs">
          <Text size="sm">
            Dnes nahlášeno{' '}
            <Text span fw={700}>
              {teacher.lateArrivalMinutesToday} min
            </Text>{' '}
            zpoždění.
          </Text>
          <Text size="sm" c="dimmed">
            Zelené kolečko znamená dobrou náladu, červené špatnou.
          </Text>
        </Stack>
      )}

      <LateArrivalHistory teacherId={teacher.id} />
    </Stack>
  )
}
