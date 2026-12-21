import { Alert, Anchor, Box, Group, Loader, Rating, Stack, Text, Title } from '@mantine/core'
import { Link } from 'react-router'
import type { TeacherSectionProps } from '@/shared/teachers'
import { useTeacherDetails, useTeachers } from '../api'
import { formatAwardYear } from '../formatAwardYear'

/** Sekce Hodnocení v profilu učitele (`/ucitel/<id>`). */
export function TeacherRatingSection({ teacherId }: TeacherSectionProps) {
  const { data: details, isPending, isError } = useTeacherDetails(teacherId)
  const teachers = useTeachers()

  if (isPending || teachers.isPending) {
    return <Loader size="sm" />
  }

  const teacher = teachers.data?.find((item) => Number(item.id) === teacherId)
  if (isError || !details || teachers.isError || !teacher) {
    return (
      <Alert color="red" title="Chyba">
        Hodnocení učitele se nepodařilo načíst.
      </Alert>
    )
  }

  const reviewRating = Number(teacher.review)

  return (
    <Stack gap="md">
      {details.bio ? (
        <Text size="md" style={{ lineHeight: 1.6 }}>
          {details.bio}
        </Text>
      ) : null}

      <Box maw={320}>
        <Title order={3} mb="sm">
          Přehled hodnocení
        </Title>
        <Group justify="space-between" mb="xs">
          <Text size="sm" c="dimmed">
            Recenze:
          </Text>
          <Rating
            aria-label={`Recenze: ${reviewRating} z 5`}
            value={reviewRating}
            readOnly
            fractions={2}
          />
        </Group>
        <Group justify="space-between" mb="xs">
          <Text size="sm" c="dimmed">
            Abstence:
          </Text>
          <Rating value={Number(details.abstention) || 0} readOnly fractions={2} />
        </Group>
        <Group justify="space-between">
          <Text size="sm" c="dimmed">
            Bingovost:
          </Text>
          <Rating value={Number(details.binginess) || 0} readOnly fractions={2} />
        </Group>
      </Box>

      <Box maw={320}>
        <Title order={3} mb="sm">
          Ocenění z pololetí
        </Title>
        {details.awards.length > 0 ? (
          <Stack gap="xs">
            {details.awards.slice(0, 5).map((item, idx) => {
              const displayYear = formatAwardYear(item.year)
              return (
                <Anchor key={idx} component={Link} to="/pololeti" size="md">
                  {item.award}
                  {displayYear !== null ? ` (${displayYear})` : ''}
                </Anchor>
              )
            })}
          </Stack>
        ) : (
          <Text size="sm" c="dimmed">
            Žádná ocenění
          </Text>
        )}
      </Box>
    </Stack>
  )
}
