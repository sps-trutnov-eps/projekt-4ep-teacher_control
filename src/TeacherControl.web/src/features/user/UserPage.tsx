import {
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useQueryClient } from '@tanstack/react-query'
import { Link, Navigate, useNavigate } from 'react-router'
import { useAuth, type Role } from '@/shared/auth'
import { PageHeader } from '@/shared/ui'
import { userKeys, useUserActivity } from './api'
import { ActivitySections } from './components/ActivitySections'

const ROLE_METADATA: Record<Role, { label: string; color: string }> = {
  student: { label: 'Student', color: 'blue' },
  teacher: { label: 'Učitel', color: 'teal' },
  admin: { label: 'Správce', color: 'grape' },
}

/**
 * Uživatelská stránka (Můj profil).
 * Zobrazuje informace o přihlášeném uživateli a přehled jeho vlastní aktivity.
 */
export function UserPage() {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const activityQuery = useUserActivity(user?.id, isAuthenticated && Boolean(user))

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />
  }

  const displayEmail =
    user.email || `${user.displayName.trim().toLowerCase().replace(/\s+/g, '.')}@spstrutnov.cz`

  const handleLogout = async () => {
    await logout()
    queryClient.removeQueries({ queryKey: userKeys.all })
    navigate('/login')
  }

  return (
    <Stack gap="lg" maw={860}>
      <PageHeader
        title="Můj profil"
        description="Přehled vašeho účtu, kontaktního e-mailu a vlastní aktivity v systému."
      />

      <Card withBorder shadow="sm" radius="lg" p="xl">
        <Group gap="lg" align="center" wrap="nowrap">
          <Avatar
            color="blue"
            radius="xl"
            size={76}
            style={{ fontSize: '1.8rem', fontWeight: 600 }}
          >
            {user.displayName.charAt(0).toUpperCase()}
          </Avatar>

          <Stack gap={4} style={{ minWidth: 0, flex: 1 }}>
            <Group gap="xs" wrap="wrap">
              <Title order={3} style={{ wordBreak: 'break-word' }}>
                {user.displayName}
              </Title>
              <Badge color="green" variant="light" size="sm">
                Aktivní účet
              </Badge>
            </Group>

            <Text size="sm" c="dimmed" style={{ wordBreak: 'break-word' }}>
              {displayEmail}
            </Text>

            <Group gap={6} mt={4} wrap="wrap">
              {user.roles.map((role) => {
                const meta = ROLE_METADATA[role] ?? { label: role, color: 'gray' }
                return (
                  <Badge key={role} color={meta.color} variant="light" size="sm">
                    {meta.label}
                  </Badge>
                )
              })}
            </Group>
          </Stack>
        </Group>

        <Divider my="xl" />

        <Stack gap="md">
          <Title order={5}>Údaje o účtu</Title>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <Paper withBorder p="md" radius="sm">
              <Text size="xs" c="dimmed" fw={600} tt="uppercase">
                Celé jméno
              </Text>
              <Text size="sm" fw={500} mt={4}>
                {user.displayName}
              </Text>
            </Paper>

            <Paper withBorder p="md" radius="sm">
              <Text size="xs" c="dimmed" fw={600} tt="uppercase">
                Školní e-mail
              </Text>
              <Text size="sm" fw={500} mt={4} style={{ wordBreak: 'break-word' }}>
                {displayEmail}
              </Text>
            </Paper>

            <Paper withBorder p="md" radius="sm">
              <Text size="xs" c="dimmed" fw={600} tt="uppercase">
                Identifikátor uživatele
              </Text>
              <Text size="sm" fw={500} mt={4} c="dimmed">
                {user.id}
              </Text>
            </Paper>

            <Paper withBorder p="md" radius="sm">
              <Text size="xs" c="dimmed" fw={600} tt="uppercase">
                Stav ověření
              </Text>
              <Box mt={4}>
                <Badge color="green" variant="outline" size="sm">
                  Ověřený školní e-mail
                </Badge>
              </Box>
            </Paper>
          </SimpleGrid>
        </Stack>

        <Divider my="xl" />

        <Group justify="space-between" wrap="wrap">
          <Button variant="default" component={Link} to="/">
            Zpět na přehled
          </Button>
          <Button color="red" variant="light" onClick={handleLogout}>
            Odhlásit se
          </Button>
        </Group>
      </Card>

      <ActivitySections
        activity={activityQuery.data}
        isPending={activityQuery.isPending}
        isError={activityQuery.isError}
      />
    </Stack>
  )
}
