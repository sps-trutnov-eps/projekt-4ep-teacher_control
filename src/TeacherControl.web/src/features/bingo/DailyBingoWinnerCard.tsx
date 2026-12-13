import { Alert, Paper, Stack, Text, Title } from '@mantine/core'
import { useDailyBingoWinner } from './api'

interface DailyBingoWinnerCardProps {
  claimPending?: boolean
}

export function DailyBingoWinnerCard({ claimPending = false }: DailyBingoWinnerCardProps) {
  const dailyWinnerQuery = useDailyBingoWinner()

  return (
    <Paper withBorder p="md" radius={12} style={{ width: 'fit-content', maxWidth: '100%' }}>
      <Stack gap="xs">
        <Title order={2} c="#173B70">
          Král/královna dne
        </Title>
        {dailyWinnerQuery.isError ? (
          <Alert color="red" title="Denního vítěze se nepodařilo načíst">
            Obnovte stránku a zkuste to znovu.
          </Alert>
        ) : dailyWinnerQuery.isLoading ? (
          <Text c="#64748B">Načítám dnešního vítěze…</Text>
        ) : dailyWinnerQuery.data ? (
          <Text>
            Dnešní bingo jako první splnil(a) <strong>{dailyWinnerQuery.data.displayName}</strong>.
          </Text>
        ) : (
          <Text c="#64748B">Dnes zatím nikdo bingo nesplnil.</Text>
        )}
        {claimPending ? (
          <Text size="sm" c="#64748B">
            Ověřujeme, kdo byl dnes první…
          </Text>
        ) : null}
      </Stack>
    </Paper>
  )
}
