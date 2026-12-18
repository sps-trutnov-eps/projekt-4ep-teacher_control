import { Alert, Card, Group, Loader, Stack, Text, Title } from '@mantine/core'
import { usePololetiOverview } from '../api'
import { getPololetiErrorMessage } from '../errors'

export function CategoryOverview() {
  const { data, isPending, isError, error } = usePololetiOverview()

  if (isPending) {
    return <Loader size="sm" />
  }

  if (isError) {
    return (
      <Alert color="red" title="Chyba">
        {getPololetiErrorMessage(error, 'Kategorie se nepodařilo načíst. Zkus to prosím znovu.')}
      </Alert>
    )
  }

  return (
    <Card withBorder padding="lg" component="section" aria-label="Moje hlasy">
      <Stack gap="xs">
        <Group justify="space-between">
          <Title order={3}>Kde jsem hlasoval</Title>
          <Text size="sm" c="dimmed">
            {data.pololetiText}
          </Text>
        </Group>

        {data.categories.length === 0 ? (
          <Text c="dimmed">Zatím tu nejsou žádné kategorie.</Text>
        ) : (
          data.categories.map((category) => (
            <Group key={category.teacherTitleId} justify="space-between" wrap="nowrap">
              <Text fw={500}>{category.title}</Text>
              {category.myVote === null ? (
                <Text c="dimmed">Ještě jsi nehlasoval</Text>
              ) : (
                <Text c="green.8">Hlasoval jsi pro: {category.myVote.teacherName}</Text>
              )}
            </Group>
          ))
        )}
      </Stack>
    </Card>
  )
}
