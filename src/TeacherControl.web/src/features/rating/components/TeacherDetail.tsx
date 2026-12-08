import { Box, Title, Text, Stack, Group, Rating, Button, Image, Card, Anchor } from '@mantine/core'
import { Link } from 'react-router'
import { teacherProfilePath } from '@/shared/teachers'
import { DEFAULT_TEACHER_IMAGE, type TeacherDetails, type TeacherListItem } from '../types'

interface TeacherDetailProps {
  teacher: TeacherListItem
  details: TeacherDetails
  onBack: () => void
}

export function TeacherDetail({ teacher, details, onBack }: TeacherDetailProps) {
  const imageUrl = teacher.image_url || DEFAULT_TEACHER_IMAGE

  return (
    <Card h="100%" p={0} style={{ overflow: 'hidden' }}>
      {/* Fotografie učitele nebo náhradní obrázek při null */}
      <Box h={{ base: 140, sm: 200 }} bg="gray.1" pos="relative" style={{ overflow: 'hidden' }}>
        <Button
          variant="outline"
          size="xs"
          pos="absolute"
          top={10}
          left={10}
          style={{ zIndex: 2 }}
          onClick={onBack}
          display={{ base: 'block', sm: 'none' }}
        >
          ← Zpět
        </Button>
        <Image
          src={imageUrl}
          fallbackSrc={DEFAULT_TEACHER_IMAGE}
          alt={teacher.full_name}
          h="100%"
          w="100%"
          fit="cover"
        />
      </Box>

      <Box p="lg">
        <Stack gap="lg">
          <Group justify="space-between" align="center">
            <Title order={2}>{teacher.full_name}</Title>
            <Button
              component={Link}
              to={teacherProfilePath(Number(teacher.id))}
              variant="outline"
              size="xs"
            >
              Otevřít profil
            </Button>
          </Group>

          <Text size="md" ta="justify" style={{ lineHeight: 1.6 }}>
            {details.bio}
          </Text>

          <Box maw={320}>
            <Title order={3} mb="sm">
              Hodnocení:
            </Title>
            <Group justify="space-between" mb="xs">
              <Text size="sm" c="dimmed">
                Recenze:
              </Text>
              <Rating value={Number(teacher.review) || 0} readOnly fractions={2} />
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
              Ocenění:
            </Title>
            {details.awards.length > 0 ? (
              details.awards.map((item, idx) => {
                const yearNum = Number(item.year)
                const displayYear = !isNaN(yearNum)
                  ? yearNum < 1000
                    ? 2026 + yearNum
                    : yearNum
                  : null
                return (
                  <Anchor
                    key={idx}
                    component={Link}
                    to="/pololeti"
                    size="md"
                    display="block"
                    mb="xs"
                  >
                    {item.award}
                    {displayYear !== null ? ` (${displayYear})` : ''}
                  </Anchor>
                )
              })
            ) : (
              <Text size="sm" c="dimmed">
                Žádná ocenění
              </Text>
            )}
          </Box>
        </Stack>
      </Box>
    </Card>
  )
}
