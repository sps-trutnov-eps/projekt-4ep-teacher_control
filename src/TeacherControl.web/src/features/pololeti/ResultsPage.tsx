import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Loader,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/shared/auth'
import { PageHeader } from '@/shared/ui'
import { useCloseSemester, useSemesterResults, useSemesters } from './api'
import { ResultsRanking } from './components/ResultsRanking'
import { getPololetiErrorMessage } from './errors'

export function ResultsPage() {
  const { roles, isAuthenticated } = useAuth()
  const [selectedSemester, setSelectedSemester] = useState<number | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null)
  const [confirmSemester, setConfirmSemester] = useState<number | null>(null)
  const [success, setSuccess] = useState(false)
  const semesters = useSemesters()
  const current = semesters.data?.find((semester) => !semester.isClosed)
  const selected =
    semesters.data?.find((semester) => semester.pololeti === selectedSemester) ??
    current ??
    semesters.data?.[0]
  const results = useSemesterResults(selected?.pololeti)
  const closeSemester = useCloseSemester()
  const isAdmin = roles.some((role) => role.toLowerCase() === 'admin')
  const categories = results.data?.categories ?? []
  const activeCategory = categories.some((category) => category.teacherTitleId === selectedCategory)
    ? selectedCategory
    : null
  const visibleCategories =
    activeCategory === null
      ? categories
      : categories.filter((category) => category.teacherTitleId === activeCategory)

  function confirmClose() {
    if (confirmSemester === null || !isAdmin || closeSemester.isPending) return
    closeSemester.mutate(confirmSemester, {
      onSuccess: () => {
        setConfirmSemester(null)
        setSelectedSemester(null)
        setSelectedCategory(null)
        setSuccess(true)
      },
      onError: () => {
        void semesters.refetch()
      },
    })
  }

  if (!isAuthenticated) return null

  return (
    <Stack gap="lg">
      <PageHeader
        title="Výsledky pololetního hlasování"
        description="Prohlédni si pořadí učitelů podle kategorií a vítěze minulých pololetí."
        actions={
          <Group>
            <Button component={Link} to="/pololeti" variant="outline">
              Zpět na hlasování
            </Button>
          </Group>
        }
      />
      {success ? (
        <Alert color="green" title="Pololetí uzavřeno">
          Výsledky byly uloženy a nové pololetí je připravené.
        </Alert>
      ) : null}
      {semesters.isError ? (
        <Alert color="red" title="Chyba">
          {getPololetiErrorMessage(semesters.error, 'Pololetí se nepodařilo načíst.')}
          <Button size="xs" variant="light" mt="sm" onClick={() => void semesters.refetch()}>
            Zkusit znovu
          </Button>
        </Alert>
      ) : semesters.isPending ? (
        <Loader aria-label="Načítání pololetí" />
      ) : selected === undefined ? (
        <Text c="dimmed">Zatím nejsou dostupná žádná pololetí.</Text>
      ) : (
        <>
          <Card>
            <Stack gap="md">
              <Group justify="space-between" align="start">
                <Stack gap={4}>
                  <Title order={3}>{selected.pololetiText}</Title>
                  <Badge color={selected.isClosed ? 'green' : 'brand'} variant="light">
                    {selected.isClosed ? 'Uzavřené pololetí' : 'Aktuální pololetí'}
                  </Badge>
                </Stack>
                {isAdmin &&
                !selected.isClosed &&
                results.data &&
                !results.isError &&
                !results.data.isClosed ? (
                  <Button
                    color="red"
                    onClick={() => {
                      closeSemester.reset()
                      setSuccess(false)
                      setConfirmSemester(selected.pololeti)
                    }}
                  >
                    Uzavřít pololetí
                  </Button>
                ) : null}
              </Group>
              {!isAdmin ? (
                <Text size="sm" c="dimmed">
                  Pololetí může uzavřít pouze správce.
                </Text>
              ) : null}
              <Select
                label="Vyber pololetí"
                allowDeselect={false}
                value={String(selected.pololeti)}
                data={semesters.data.map((semester) => ({
                  value: String(semester.pololeti),
                  label: `${semester.pololetiText}${semester.isClosed ? ' – uzavřené' : ' – aktuální'}`,
                }))}
                onChange={(value) => {
                  if (value !== null) {
                    setSelectedSemester(Number(value))
                    setSelectedCategory(null)
                  }
                }}
              />
              <Text c="dimmed" size="sm">
                {selected.isClosed
                  ? '🏆 Konečné výsledky – vítězové jsou trvale zapsaní.'
                  : 'Průběžné pořadí se může do uzavření pololetí měnit.'}
              </Text>
            </Stack>
          </Card>
          {results.isError ? (
            <Alert color="red" title="Chyba">
              {getPololetiErrorMessage(results.error, 'Výsledky se nepodařilo načíst.')}
              <Button size="xs" variant="light" mt="sm" onClick={() => void results.refetch()}>
                Zkusit znovu
              </Button>
            </Alert>
          ) : results.isPending ? (
            <Loader aria-label="Načítání výsledků" />
          ) : categories.length === 0 ? (
            <Text c="dimmed">Zatím nejsou dostupné žádné kategorie.</Text>
          ) : (
            <Stack>
              <Card component="nav" aria-label="Kategorie výsledků">
                <Stack>
                  <Title order={3}>Kategorie</Title>
                  <Button
                    variant={activeCategory === null ? 'filled' : 'outline'}
                    aria-pressed={activeCategory === null}
                    onClick={() => setSelectedCategory(null)}
                  >
                    Všechny kategorie
                  </Button>
                  <SimpleGrid cols={{ base: 1, sm: 2 }}>
                    {categories.map((category) => (
                      <Button
                        key={category.teacherTitleId}
                        variant={activeCategory === category.teacherTitleId ? 'filled' : 'outline'}
                        aria-pressed={activeCategory === category.teacherTitleId}
                        onClick={() => setSelectedCategory(category.teacherTitleId)}
                        h="auto"
                        mih={40}
                        styles={{ label: { whiteSpace: 'normal' } }}
                      >
                        {category.title}
                      </Button>
                    ))}
                  </SimpleGrid>
                </Stack>
              </Card>
              {visibleCategories.map((category) => (
                <ResultsRanking
                  key={category.teacherTitleId}
                  category={category}
                  isClosed={results.data.isClosed}
                />
              ))}
            </Stack>
          )}
        </>
      )}
      <Modal
        opened={isAdmin && confirmSemester !== null}
        onClose={() => {
          if (!closeSemester.isPending) setConfirmSemester(null)
        }}
        title="Potvrzení uzavření pololetí"
        closeOnClickOutside={!closeSemester.isPending}
        closeOnEscape={!closeSemester.isPending}
        withCloseButton={!closeSemester.isPending}
      >
        <Stack>
          <Text>
            Uzavřením se uloží vítězové všech kategorií a začne nové pololetí s nulovými hlasy. Tuto
            akci nelze vrátit.
          </Text>
          {closeSemester.isError ? (
            <Alert color="red" title="Chyba">
              {getPololetiErrorMessage(
                closeSemester.error,
                'Pololetí se nepodařilo uzavřít.',
                'Toto pololetí již bylo uzavřeno.',
              )}
            </Alert>
          ) : null}
          <Group justify="end">
            <Button
              variant="default"
              disabled={closeSemester.isPending}
              onClick={() => setConfirmSemester(null)}
            >
              Zrušit
            </Button>
            <Button color="red" loading={closeSemester.isPending} onClick={confirmClose}>
              Potvrdit uzavření
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}
