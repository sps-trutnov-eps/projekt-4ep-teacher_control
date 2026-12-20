import { Anchor, Badge, Card, Group, Stack, Text, Title } from '@mantine/core'
import { Link } from 'react-router'
import { TeacherAvatar, teacherProfilePath } from '@/shared/teachers'
import type { CategoryResult } from '../types'

interface ResultsRankingProps {
  category: CategoryResult
  isClosed: boolean
}

export function ResultsRanking({ category, isClosed }: ResultsRankingProps) {
  const hasVotes = category.ranking.some((entry) => entry.votes > 0)

  return (
    <Card component="section" aria-label={category.title}>
      <Stack gap="md">
        <Title order={3}>{category.title}</Title>
        {!hasVotes ? (
          <Text c="dimmed">{isClosed ? 'Bez vítěze – žádné hlasy.' : 'Zatím žádné hlasy.'}</Text>
        ) : null}
        {category.ranking.length === 0 ? (
          <Text c="dimmed">V této kategorii nejsou žádní učitelé.</Text>
        ) : (
          <Stack gap="xs">
            {category.ranking.map((entry) => {
              const winner = isClosed && category.winnerTeacherIds.includes(entry.teacherId)
              return (
                <Card key={entry.teacherId} padding="sm" bg={winner ? 'yellow.0' : undefined}>
                  <Group justify="space-between" gap="sm">
                    <Group gap="sm" wrap="nowrap" miw={0}>
                      <Badge variant="light" color={winner ? 'yellow' : 'brand'} size="lg">
                        {hasVotes ? `${entry.rank}.` : '–'}
                      </Badge>
                      <TeacherAvatar name={entry.name} photoUrl={entry.photoUrl} size="md" />
                      <Stack gap={2}>
                        <Anchor component={Link} to={teacherProfilePath(entry.teacherId)} fw={600}>
                          {entry.name}
                        </Anchor>
                        {winner ? (
                          <Text size="sm" fw={600} c="yellow.9">
                            🏆 Vítěz kategorie
                          </Text>
                        ) : null}
                      </Stack>
                    </Group>
                    <Text fw={600} size="sm">
                      Hlasů: {entry.votes}
                    </Text>
                  </Group>
                </Card>
              )
            })}
          </Stack>
        )}
      </Stack>
    </Card>
  )
}
