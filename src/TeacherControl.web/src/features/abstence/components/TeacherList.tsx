import { Alert, Loader, Stack, Text } from '@mantine/core'
import { useState } from 'react'
import { useMediaQuery } from '@mantine/hooks'
import { useTeacher, useTeachers } from '../api'
import { TeacherDetail } from './TeacherDetail'
import { TeacherListItem } from './TeacherListItem'

interface TeacherListProps {
  /** Filtr jména — backend ho nepodporuje, filtruje se ze staženého seznamu. */
  nameFilter: string
  onSelect: (teacherId: number) => void
}

/** Seznam učitelů s vyhledáváním podle jména. Na mobilu se řádek rozklikne, na desktopu vybere detail. */
export function TeacherList({ nameFilter, onSelect }: TeacherListProps) {
  const teachersQuery = useTeachers()
  const [expandedId, setExpandedId] = useState<number | null>(null)
  // Rozklik řádku je varianta pro malé displeje; detail vedle se zobrazuje až od `md` (62em).
  // Mez 61.99em proto musí sedět s `visibleFrom="md"` v AbstencePage, jinak na tabletu
  // nefunguje ani rozklik, ani detail vedle.
  const isMobile = useMediaQuery('(max-width: 61.99em)')

  if (teachersQuery.isPending) {
    return <Loader size="sm" />
  }

  if (teachersQuery.isError) {
    return (
      <Alert color="red" title="Chyba">
        Seznam učitelů se nepodařilo načíst. Zkus to prosím znovu.
      </Alert>
    )
  }

  const normalizedFilter = nameFilter.trim().toLowerCase()
  const allTeachers = teachersQuery.data ?? []
  const teachers = normalizedFilter
    ? allTeachers.filter((teacher) => teacher.name.toLowerCase().includes(normalizedFilter))
    : allTeachers

  if (teachers.length === 0) {
    return <Text c="dimmed">Nikoho jsem nenašel.</Text>
  }

  return (
    <Stack gap="sm">
      {teachers.map((teacher) => (
        <TeacherListItem
          key={teacher.id}
          teacher={teacher}
          isExpanded={isMobile && expandedId === teacher.id}
          onToggle={() => {
            onSelect(teacher.id)
            if (isMobile) {
              setExpandedId((current) => (current === teacher.id ? null : teacher.id))
            }
          }}
        >
          {isMobile && expandedId === teacher.id ? (
            <ExpandedTeacherDetail teacherId={teacher.id} />
          ) : null}
        </TeacherListItem>
      ))}
    </Stack>
  )
}

function ExpandedTeacherDetail({ teacherId }: { teacherId: number }) {
  const { data: teacher, isPending, isError } = useTeacher(teacherId)

  if (isPending) {
    return <Loader size="sm" />
  }

  if (isError || !teacher) {
    return (
      <Alert color="red" title="Chyba">
        Detail učitele se nepodařilo načíst.
      </Alert>
    )
  }

  return <TeacherDetail key={teacher.id} teacher={teacher} />
}
