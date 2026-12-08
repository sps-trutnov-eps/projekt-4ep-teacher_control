import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { Link } from 'react-router'
import { formatDateTime } from '@/shared/lib'
import type {
  UserActivityResponse,
  UserBingoQuoteActivity,
  UserPololetiVoteActivity,
  UserReviewActivity,
} from '../types'

interface ActivitySectionsProps {
  activity: UserActivityResponse | undefined
  isPending: boolean
  isError: boolean
}

const QUOTE_STATUS_METADATA: Record<string, { label: string; color: string }> = {
  approved: { label: 'Schváleno', color: 'green' },
  pending: { label: 'Čeká na schválení', color: 'yellow' },
  rejected: { label: 'Zamítnuto', color: 'red' },
}

export function ActivitySections({ activity, isPending, isError }: ActivitySectionsProps) {
  if (isPending) {
    return (
      <Stack gap="lg">
        <Card withBorder shadow="sm" radius="lg" p="xl">
          <Stack gap="sm">
            <Skeleton height={24} width="35%" />
            <Skeleton height={64} />
            <Skeleton height={64} />
          </Stack>
        </Card>
      </Stack>
    )
  }

  if (isError || !activity) {
    return (
      <Alert color="red" title="Aktivitu se nepodařilo načíst">
        Nepodařilo se načíst vaši aktivitu v systému. Zkuste stránku prosím obnovit.
      </Alert>
    )
  }

  return (
    <Stack gap="lg">
      <ReviewsCard reviews={activity.reviews} />
      <PololetiVotesCard votes={activity.pololetiVotes} />
      <BingoQuotesCard quotes={activity.bingoQuotes} />
    </Stack>
  )
}

function SectionHeader({
  title,
  count,
  actionTo,
  actionLabel,
}: {
  title: string
  count: number
  actionTo: string
  actionLabel: string
}) {
  return (
    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
      <Group gap="xs" align="center">
        <Title order={4}>{title}</Title>
        <Badge variant="light" color="brand" size="sm">
          {count}
        </Badge>
      </Group>
      <Button variant="subtle" size="xs" component={Link} to={actionTo}>
        {actionLabel}
      </Button>
    </Group>
  )
}

function ReviewsCard({ reviews }: { reviews: UserReviewActivity[] }) {
  return (
    <Card withBorder shadow="sm" radius="lg" p="xl">
      <Stack gap="md">
        <SectionHeader
          title="Moje recenze"
          count={reviews.length}
          actionTo="/recenze"
          actionLabel="Přejít na recenze"
        />

        {reviews.length === 0 ? (
          <Text size="sm" c="dimmed">
            Zatím jste nenapsal(a) žádnou recenzi.
          </Text>
        ) : (
          <Stack gap="sm">
            {reviews.map((review) => (
              <Paper key={review.id} withBorder p="md" radius="md">
                <Stack gap={6}>
                  <Group justify="space-between" align="baseline" wrap="wrap" gap="xs">
                    <Text fw={600} size="sm">
                      {review.teacherName}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {formatDateTime(review.createdAt)}
                      {review.updatedAt ? ' • upraveno' : ''}
                    </Text>
                  </Group>
                  <Text size="sm" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {review.content}
                  </Text>
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  )
}

function PololetiVotesCard({ votes }: { votes: UserPololetiVoteActivity[] }) {
  return (
    <Card withBorder shadow="sm" radius="lg" p="xl">
      <Stack gap="md">
        <SectionHeader
          title="Moje hlasy v pololetním hlasování"
          count={votes.length}
          actionTo="/pololeti"
          actionLabel="Přejít na pololetí"
        />

        {votes.length === 0 ? (
          <Text size="sm" c="dimmed">
            Zatím jste v pololetním hlasování nehlasoval(a).
          </Text>
        ) : (
          <Stack gap="sm">
            {votes.map((vote) => (
              <Paper key={`${vote.pololeti}-${vote.teacherTitleId}`} withBorder p="md" radius="md">
                <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                  <Stack gap={2}>
                    <Text fw={600} size="sm">
                      {vote.title}
                    </Text>
                    <Text size="sm" c="dimmed">
                      Učitel: {vote.teacherName}
                    </Text>
                  </Stack>
                  <Stack gap={4} align="flex-end">
                    <Badge variant="light" color="brand" size="sm">
                      {vote.pololetiText}
                    </Badge>
                    <Text size="xs" c="dimmed">
                      {formatDateTime(vote.votedOn)}
                    </Text>
                  </Stack>
                </Group>
              </Paper>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  )
}

function BingoQuotesCard({ quotes }: { quotes: UserBingoQuoteActivity[] }) {
  return (
    <Card withBorder shadow="sm" radius="lg" p="xl">
      <Stack gap="md">
        <SectionHeader
          title="Moje hlášky z binga"
          count={quotes.length}
          actionTo="/bingo"
          actionLabel="Přejít na bingo"
        />

        {quotes.length === 0 ? (
          <Text size="sm" c="dimmed">
            Zatím nemáte žádné přidané hlášky z binga.
          </Text>
        ) : (
          <Stack gap="sm">
            {quotes.map((quote) => {
              const statusMeta = QUOTE_STATUS_METADATA[quote.approvalStatus] ?? {
                label: quote.approvalStatus,
                color: 'gray',
              }

              return (
                <Paper key={quote.id} withBorder p="md" radius="md">
                  <Stack gap={6}>
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Text fw={600} size="sm">
                        {quote.teacherName}
                      </Text>
                      <Badge color={statusMeta.color} variant="light" size="sm">
                        {statusMeta.label}
                      </Badge>
                    </Group>
                    <Text size="sm" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      „{quote.quote}“
                    </Text>
                  </Stack>
                </Paper>
              )
            })}
          </Stack>
        )}
      </Stack>
    </Card>
  )
}
