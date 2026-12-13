import { Alert, Button, Checkbox, Group, Skeleton, Stack, Text } from '@mantine/core'
import { useState } from 'react'
import { useAuth } from '@/shared/auth'
import { useReports, useHideReport, useUnhideReport } from './api'
import classes from './Recenze.module.css'
import type { Report } from './types'

type ReportFilter = 'active' | 'hidden'

/**
 * Stránka pro správce (admin) - zobrazení nahlášených recenzí.
 * Pøístup mají jen uživatelé s rolí 'admin'.
 */
export function ReportsPage() {
  const { hasRole } = useAuth()
  const reportsQuery = useReports()
  const [filter, setFilter] = useState<ReportFilter>('active')

  // Kontrola oprávnìní
  if (!hasRole('admin')) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <Alert color="red" title="Pøístup zamítnut">
          Na tuto stránku nemáš oprávnìní. Stránka je urèena jen pro správce.
        </Alert>
      </div>
    )
  }

  const reports = reportsQuery.data ?? []
  const filtered = filter === 'active' ? reports.filter((r) => !r.isHidden) : reports.filter((r) => r.isHidden)

  return (
    <div style={{ padding: '2rem' }}>
      <Stack gap="lg">
        <div>
          <h1 className={classes.title}>Nahlášené recenze</h1>
          <p className={classes.subtitle}>
            Zde vidíš recenze nahlášené studenty. Mùžeš je skrýt, ponechat nebo zobrazit.
          </p>
        </div>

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
            Nahlášení se nepodaøilo naèíst. Zkus to prosím znovu.
          </Alert>
        ) : filtered.length === 0 ? (
          <Text className={classes.muted}>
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
    </div>
  )
}

function ReportItem({ report }: { report: Report }) {
  const hideReport = useHideReport(report.id)
  const unhideReport = useUnhideReport(report.id)

  const handleHide = async () => {
    await hideReport.mutateAsync()
  }

  const handleUnhide = async () => {
    await unhideReport.mutateAsync()
  }

  return (
    <div className={classes.panel}>
      <Stack gap="md">
        <Group justify="space-between" align="flex-start">
          <Stack gap={4} style={{ flex: 1 }}>
            <Text fw={600}>Recenze nahlášena {report.authorName}</Text>
            <Text size="sm" c="dimmed">
              Email: {report.authorEmail}
            </Text>
            <Text size="sm" fw={500} mt="sm">
              Dùvod hlášení:
            </Text>
            <Text size="sm">{report.reason}</Text>
          </Stack>
        </Group>

        <Stack gap={8} style={{ borderTop: '1px solid #D9E3F0', paddingTop: '1rem' }}>
          <Text size="sm" fw={600}>
            Nahlášená recenze:
          </Text>
          <div style={{ backgroundColor: '#F4F7FB', padding: '0.75rem', borderRadius: '8px' }}>
            <Text size="sm" fw={500}>
              {report.review.authorName || 'Anonymní žák'}
            </Text>
            <Text size="sm" c="dimmed">
              Hodnocení: {report.review.rating}/5
            </Text>
            <Text size="sm" mt="sm">
              {report.review.content}
            </Text>
          </div>
        </Stack>

        <Group gap="sm" justify="flex-end">
          {report.isHidden ? (
            <>
              <Button
                variant="default"
                onClick={handleUnhide}
                loading={unhideReport.isPending}
              >
                Zobrazit
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="default"
                onClick={handleHide}
                loading={hideReport.isPending}
              >
                Ponechat
              </Button>
              <Button
                color="red"
                onClick={handleHide}
                loading={hideReport.isPending}
              >
                Skrýt
              </Button>
            </>
          )}
        </Group>
      </Stack>
    </div>
  )
}
