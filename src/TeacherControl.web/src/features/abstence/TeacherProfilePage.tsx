import { Alert, Button, Loader, Stack } from '@mantine/core'
import { Link, useParams } from 'react-router'
import { RequireAuth } from '@/shared/auth'
import { useTeacher } from './api'
import { TeacherDetail } from './components/TeacherDetail'

/** ID z routy bere jen kladné celé číslo — jinak by se ptalo na neexistujícího učitele. */
function parseTeacherId(value: string | undefined): number | null {
  if (value === undefined || !/^\d+$/.test(value)) {
    return null
  }

  const teacherId = Number(value)
  return Number.isSafeInteger(teacherId) && teacherId > 0 ? teacherId : null
}

/**
 * Profil učitele na `/ucitel/<id>` — nálada a historie pozdních příchodů z reálného API.
 * Nepřihlášeného uživatele zastaví RequireAuth ještě před načtením dat o učiteli.
 */
export function TeacherProfilePage() {
  return (
    <RequireAuth>
      <TeacherProfileContent />
    </RequireAuth>
  )
}

function TeacherProfileContent() {
  const { teacherId: teacherIdParam } = useParams()
  const teacherId = parseTeacherId(teacherIdParam)
  const { data: teacher, isPending, isError } = useTeacher(teacherId)

  return (
    <Stack gap="md">
      <Button component={Link} to="/abstence" variant="subtle" w="fit-content">
        Zpět na seznam učitelů
      </Button>

      {teacherId === null ? (
        <Alert color="red" title="Neplatný odkaz">
          Profil učitele nemá platné ID.
        </Alert>
      ) : null}

      {teacherId !== null && isPending ? <Loader size="sm" /> : null}

      {teacherId !== null && isError ? (
        <Alert color="red" title="Chyba">
          Profil učitele se nepodařilo načíst.
        </Alert>
      ) : null}

      {teacher ? <TeacherDetail key={teacher.teacherId} teacher={teacher} /> : null}
    </Stack>
  )
}
