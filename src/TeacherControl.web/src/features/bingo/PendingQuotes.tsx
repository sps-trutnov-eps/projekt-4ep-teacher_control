import { Alert, Button, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { useApproveTeacherQuote, usePendingTeacherQuotes, useRejectTeacherQuote } from './api'
import { HEADING_COLOR, MUTED_TEXT_COLOR } from './constants'

export function PendingQuotes() {
  const pendingQuery = usePendingTeacherQuotes()
  const approveQuote = useApproveTeacherQuote()
  const rejectQuote = useRejectTeacherQuote()

  return (
    <Paper withBorder p="md" radius={12}>
      <Stack gap="md">
        <Title order={2} c={HEADING_COLOR}>
          Čekající hlášky
        </Title>
        {pendingQuery.isLoading ? (
          <Text c={MUTED_TEXT_COLOR}>Načítám čekající hlášky…</Text>
        ) : pendingQuery.isError ? (
          <Alert color="red" title="Čekající hlášky se nepodařilo načíst">
            Obnovte stránku a zkuste to znovu.
          </Alert>
        ) : pendingQuery.data && pendingQuery.data.length > 0 ? (
          pendingQuery.data.map((quote) => (
            <Paper key={quote.id} withBorder p="sm" radius={12}>
              <Stack gap="xs">
                <Text fw={600}>{quote.teacherName}</Text>
                <Text>{quote.quote}</Text>
                <Group gap="xs">
                  <Button
                    color="teal"
                    radius={12}
                    loading={approveQuote.isPending && approveQuote.variables === quote.id}
                    onClick={() => approveQuote.mutate(quote.id)}
                  >
                    👍 Schválit
                  </Button>
                  <Button
                    color="red"
                    variant="light"
                    radius={12}
                    loading={rejectQuote.isPending && rejectQuote.variables === quote.id}
                    onClick={() => rejectQuote.mutate(quote.id)}
                  >
                    👎 Zamítnout
                  </Button>
                </Group>
                {approveQuote.isError || rejectQuote.isError ? (
                  <Text size="sm" c="red">
                    Hlášku se nepodařilo upravit. Zkuste to znovu.
                  </Text>
                ) : null}
              </Stack>
            </Paper>
          ))
        ) : (
          <Text c={MUTED_TEXT_COLOR}>Nejsou žádné čekající hlášky.</Text>
        )}
      </Stack>
    </Paper>
  )
}
