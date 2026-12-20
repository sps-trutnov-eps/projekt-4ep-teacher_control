import { Alert, Paper, Stack, Text, Title } from '@mantine/core'
import { useDailyBingoWinner } from './api'
import { HEADING_COLOR, MUTED_TEXT_COLOR } from './constants'

interface DailyBingoWinnerCardProps {
  claimPending?: boolean
}

export function DailyBingoWinnerCard({ claimPending = false }: DailyBingoWinnerCardProps) {
  const dailyWinnerQuery = useDailyBingoWinner()

  return (
    <Paper withBorder p="md" radius={12} style={{ width: 'fit-content', maxWidth: '100%' }}>
      <Stack gap="xs">
        <Title order={2} c={HEADING_COLOR}>
          Král/královna dne
        </Title>
        {dailyWinnerQuery.isError ? (
          <Alert color="red" title="Denního vítěze se nepodařilo načíst">
            Obnovte stránku a zkuste to znovu.
          </Alert>
        ) : dailyWinnerQuery.isLoading ? (
          <Text c={MUTED_TEXT_COLOR}>Načítám dnešního vítěze…</Text>
        ) : dailyWinnerQuery.data ? (
          <Text>
            Dnešní bingo jako první splnil(a) <strong>{dailyWinnerQuery.data.displayName}</strong>.
          </Text>
        ) : (
          <Text c={MUTED_TEXT_COLOR}>Dnes zatím nikdo bingo nesplnil.</Text>
        )}
        {claimPending ? (
          <Text size="sm" c={MUTED_TEXT_COLOR}>
            Ověřujeme, kdo byl dnes první…
          </Text>
        ) : null}
      </Stack>
    </Paper>
  )
}
