import { Alert, Loader, Paper, ScrollArea, Stack, Table, Text, Title } from '@mantine/core'
import { useLateArrivals } from '../api'
import type { LateArrivalRecord } from '../types'

interface LateArrivalHistoryProps {
  teacherId: number
}

/** Datum ze serveru je `YYYY-MM-DD`; formátuje se jako české datum bez posunu časového pásma. */
function formatRecordDate(date: string): string {
  return new Intl.DateTimeFormat('cs-CZ', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).format(new Date(`${date}T00:00:00`))
}

/**
 * Historie pozdních příchodů z GET /api/abstence/{teacherId}/late-arrivals.
 * Záznamy jsou anonymizované (bez identity žáka) — backend víc neposílá.
 */
export function LateArrivalHistory({ teacherId }: LateArrivalHistoryProps) {
  const { data, isPending, isError } = useLateArrivals(teacherId)

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="sm">
        <Title order={3} size="h4">
          Historie pozdních příchodů
        </Title>

        {isPending ? <Loader size="sm" /> : null}

        {isError ? (
          <Alert color="red" title="Chyba">
            Historie pozdních příchodů se nepodařilo načíst.
          </Alert>
        ) : null}

        {data?.length === 0 ? (
          <Text size="sm" c="dimmed">
            Zatím žádné záznamy.
          </Text>
        ) : null}

        {data && data.length > 0 ? (
          <ScrollArea.Autosize mah={240}>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Datum</Table.Th>
                  <Table.Th>Zpoždění</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data.map((record: LateArrivalRecord, index) => (
                  <Table.Tr key={`${record.date}-${record.minutes}-${index}`}>
                    <Table.Td>{formatRecordDate(record.date)}</Table.Td>
                    <Table.Td>{record.minutes} min</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </ScrollArea.Autosize>
        ) : null}
      </Stack>
    </Paper>
  )
}
