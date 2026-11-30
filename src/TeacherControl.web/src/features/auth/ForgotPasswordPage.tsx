import {
  Alert,
  Anchor,
  Button,
  Card,
  Center,
  Group,
  PasswordInput,
  PinInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { zodResolver } from '@hookform/resolvers/zod'
import { notifications } from '@mantine/notifications'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { useForgotPassword, useResetPassword } from './api'
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordFormValues,
  type ResetPasswordFormValues,
} from './schema'

const COOLDOWN_SECONDS = 30

/**
 * Stránka pro obnovení zapomenutého hesla:
 * 1) Zadání školního e-mailu -> odeslání 6místného kódu
 * 2) Zadání kódu z e-mailu + nového hesla (splňujícího pravidla hesla)
 * 3) Potvrzení změny hesla a přechod na přihlášení
 */
export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(0)

  const forgotPasswordMutation = useForgotPassword()
  const resetPasswordMutation = useResetPassword()

  useEffect(() => {
    if (countdown <= 0) return

    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [countdown])

  const emailForm = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onChange',
    defaultValues: { email: '' },
  })

  const resetForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onChange',
    defaultValues: { code: '', newPassword: '', confirmNewPassword: '' },
  })

  const handleEmailSubmit = async (values: ForgotPasswordFormValues) => {
    setError(null)
    try {
      await forgotPasswordMutation.mutateAsync({ email: values.email })
      setEmail(values.email)
      setCountdown(COOLDOWN_SECONDS)
      setStep(2)
      notifications.show({
        title: 'Kód odeslán',
        message: `Pokud účet existuje, kód pro obnovení hesla byl odeslán na ${values.email}.`,
        color: 'blue',
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Odeslání kódu se nezdařilo.')
    }
  }

  const handleResend = async () => {
    if (countdown > 0 || forgotPasswordMutation.isPending) return
    setError(null)
    try {
      await forgotPasswordMutation.mutateAsync({ email })
      setCountdown(COOLDOWN_SECONDS)
      notifications.show({
        title: 'Kód odeslán znovu',
        message: 'Nový kód pro obnovení hesla byl odeslán na tvůj e-mail.',
        color: 'blue',
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Odeslání kódu se nezdařilo.')
    }
  }

  const handleResetSubmit = async (values: ResetPasswordFormValues) => {
    setError(null)
    try {
      await resetPasswordMutation.mutateAsync({
        email,
        code: values.code,
        newPassword: values.newPassword,
      })
      setStep(3)
      notifications.show({
        title: 'Heslo změněno',
        message: 'Tvoje heslo bylo úspěšně změněno.',
        color: 'green',
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Obnovení hesla se nezdařilo.')
    }
  }

  return (
    <Center mih="60vh">
      <Card shadow="sm" padding="xl" radius="md" withBorder maw={420} w="100%">
        {step === 1 && (
          <form onSubmit={emailForm.handleSubmit(handleEmailSubmit)}>
            <Stack gap="md">
              <Stack gap={4} align="center">
                <Title order={2} ta="center">
                  Zapomenuté heslo
                </Title>
                <Text size="sm" c="dimmed" ta="center">
                  Zadej svůj školní e-mail a pošleme ti kód pro obnovení hesla.
                </Text>
              </Stack>

              <TextInput
                label="Školní e-mail"
                placeholder="jmeno.prijmeni@spstrutnov.cz"
                autoComplete="email"
                error={emailForm.formState.errors.email?.message}
                {...emailForm.register('email')}
              />

              {error ? (
                <Alert color="red" title="Chyba">
                  {error}
                </Alert>
              ) : null}

              <Button type="submit" fullWidth loading={forgotPasswordMutation.isPending}>
                Poslat kód
              </Button>

              <Text size="sm" ta="center">
                <Anchor component={Link} to="/login" fw={500}>
                  Zpět na přihlášení
                </Anchor>
              </Text>
            </Stack>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={resetForm.handleSubmit(handleResetSubmit)}>
            <Stack gap="md">
              <Stack gap={4} align="center">
                <Title order={2} ta="center">
                  Obnovení hesla
                </Title>
                <Text size="sm" c="dimmed" ta="center">
                  Kód byl odeslán na adresu:
                </Text>
                <Text size="sm" fw={600} ta="center">
                  {email}
                </Text>
              </Stack>

              <Stack gap="xs" align="center">
                <Text size="sm" fw={500}>
                  Potvrzovací kód (6 číslic)
                </Text>
                <Controller
                  control={resetForm.control}
                  name="code"
                  render={({ field }) => (
                    <Center>
                      <PinInput
                        length={6}
                        type="number"
                        placeholder="○"
                        value={field.value}
                        onChange={field.onChange}
                        error={Boolean(resetForm.formState.errors.code)}
                        autoFocus
                      />
                    </Center>
                  )}
                />
                {resetForm.formState.errors.code ? (
                  <Text size="xs" c="red">
                    {resetForm.formState.errors.code.message}
                  </Text>
                ) : null}
              </Stack>

              <PasswordInput
                label="Nové heslo"
                description="Min. 8 znaků, malé a velké písmeno, číslice a speciální znak"
                placeholder="Zadej nové heslo"
                autoComplete="new-password"
                error={resetForm.formState.errors.newPassword?.message}
                {...resetForm.register('newPassword')}
              />

              <PasswordInput
                label="Potvrzení nového hesla"
                placeholder="Zopakuj nové heslo"
                autoComplete="new-password"
                error={resetForm.formState.errors.confirmNewPassword?.message}
                {...resetForm.register('confirmNewPassword')}
              />

              {error ? (
                <Alert color="red" title="Chyba">
                  {error}
                </Alert>
              ) : null}

              <Button type="submit" fullWidth loading={resetPasswordMutation.isPending}>
                Nastavit nové heslo
              </Button>

              <Group justify="center">
                <Button
                  variant="subtle"
                  size="sm"
                  onClick={handleResend}
                  disabled={countdown > 0 || forgotPasswordMutation.isPending}
                  loading={forgotPasswordMutation.isPending}
                >
                  {countdown > 0 ? `Znovu odeslat kód za ${countdown} s` : 'Znovu odeslat kód'}
                </Button>
              </Group>

              <Text size="sm" ta="center">
                <Anchor
                  component="button"
                  type="button"
                  size="sm"
                  onClick={() => {
                    setStep(1)
                    setError(null)
                  }}
                >
                  Změnit e-mail
                </Anchor>
              </Text>
            </Stack>
          </form>
        )}

        {step === 3 && (
          <Stack gap="md" align="center">
            <Title order={2} ta="center">
              Heslo bylo změněno
            </Title>
            <Text size="sm" c="dimmed" ta="center">
              Tvoje heslo bylo úspěšně změněno. Nyní se můžeš přihlásit novým heslem.
            </Text>
            <Button fullWidth onClick={() => navigate('/login')}>
              Přejít na přihlášení
            </Button>
          </Stack>
        )}
      </Card>
    </Center>
  )
}
