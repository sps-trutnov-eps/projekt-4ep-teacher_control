import {
  Alert,
  Button,
  Card,
  Checkbox,
  Divider,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
} from '@mantine/core'
import { useState } from 'react'
import { PageHeader } from '@/shared/ui'
import { useReports, useHideReport, useKeepReport, useUnhideReport } from './api'
import type { Report } from './types'

type ReportFilter = 'active' | 'hidden'

/**
 * Stránka pro správce (admin) - zobrazení nahlášených recenzí.
 * Přístup hlídá RequireRole v routes/index.tsx.
 */
export function ReportsPage() {
  const reportsQuery = useReports()
  const [filter, setFilter] = useState<ReportFilter>('active')

  const reports = reportsQuery.data ?? []
  const filtered =
    filter === 'active' ? reports.filter((r) => !r.isHidden) : reports.filter((r) => r.isHidden)

  return (
    <>
      <PageHeader
        title="Nahlášené recenze"
        description="Zde vidíš recenze nahlášené studenty. Můžeš je skrýt, ponechat nebo zobrazit."
      />
      <Stack gap="lg">
        <Group>
          <Checkbox
            label="Skryté"
            checked={filter === 'hidden'}
            onChange={() => setFilter(filter === 'hidden' ? 'active' : 'hidden')}
          />
        </Group>

        {reportsQuery.isPending ? (
          <Stack gap="md">
            <Skeleton height={96} radius="md" />
            <Skeleton height={96} radius="md" />
          </Stack>
        ) : reportsQuery.isError ? (
          <Alert color="red" title="Chyba">
            Nahlášení se nepodařilo načíst. Zkus to prosím znovu.
          </Alert>
        ) : filtered.length === 0 ? (
          <Text c="dimmed" size="sm">
            {filter === 'active' ? 'Zatím žádné nahlášení.' : 'Zatím žádné skryté nahlášení.'}
          </Text>
        ) : (
          <Stack gap="md">
            {filtered.map((report) => (
              <ReportItem key={report.id} report={report} />
            ))}
          </Stack>
        )}
      </Stack>
    </>
  )
}

function ReportItem({ report }: { report: Report }) {
  const hideReport = useHideReport(report.id)
  const unhideReport = useUnhideReport(report.id)
  const keepReport = useKeepReport(report.id)

  const handleHide = async () => {
    await hideReport.mutateAsync()
  }

  const handleKeep = async () => {
    await keepReport.mutateAsync()
  }

  const handleUnhide = async () => {
    await unhideReport.mutateAsync()
  }

  return (
    <Card>
      <Stack gap="md">
        <Stack gap={4}>
          <Text fw={600}>Recenze nahlášena {report.authorName}</Text>
          <Text size="sm" c="dimmed">
            Email: {report.authorEmail}
          </Text>
          <Text size="sm" fw={500} mt="sm">
            Důvod hlášení:
          </Text>
          <Text size="sm">{report.reason}</Text>
        </Stack>

        <Divider />

        <Stack gap="xs">
          <Text size="sm" fw={600}>
            Nahlášená recenze:
          </Text>
          <Paper bg="brand.0" p="sm">
            <Text size="sm">{report.review.content}</Text>
          </Paper>
        </Stack>

        <Group gap="sm" justify="flex-end">
          {report.isHidden ? (
            <>
              <Button variant="default" onClick={handleUnhide} loading={unhideReport.isPending}>
                Zobrazit
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="default"
                onClick={handleKeep}
                loading={keepReport.isPending}
                disabled={hideReport.isPending}
              >
                Ponechat
              </Button>
              <Button
                color="red"
                onClick={handleHide}
                loading={hideReport.isPending}
                disabled={keepReport.isPending}
              >
                Skrýt
              </Button>
            </>
          )}
        </Group>
      </Stack>
    </Card>
  )
}
