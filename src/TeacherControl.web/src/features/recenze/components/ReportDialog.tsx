import { Alert, Button, Modal, Stack, Textarea } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useReportReview } from '../api'
import { reportFormDefaults, reportFormSchema, type ReportFormValues } from '../schema'
import { BRAND } from '../theme'

interface ReportDialogProps {
  reviewId: number
  opened: boolean
  onClose: () => void
}

export function ReportDialog({ reviewId, opened, onClose }: ReportDialogProps) {
  const reportReview = useReportReview(reviewId)

  const {
    handleSubmit,
    register,
    reset,
    formState: { errors },
  } = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: reportFormDefaults,
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await reportReview.mutateAsync(values)
      notifications.show({ color: BRAND.success, message: 'Recenze byla nahlášena.' })
      reset()
      onClose()
    } catch (error) {
      console.error(error)
    }
  })

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Nahlásit recenzi"
      centered
      radius="md"
    >
      <form onSubmit={onSubmit} noValidate>
        <Stack gap="md">
          <Textarea
            label="Dùvod hlášení"
            placeholder="Vysvìtli, proè hlašuješ tuto recenzi…"
            size="md"
            autosize
            minRows={4}
            maxRows={8}
            error={errors.reason?.message}
            {...register('reason')}
          />

          {reportReview.isError ? (
            <Alert color="red" title="Chyba">
              Hlášení se nepodaøilo odeslat. Zkus to prosím znovu.
            </Alert>
          ) : null}

          <Button
            type="submit"
            color={BRAND.primary}
            fullWidth
            loading={reportReview.isPending}
          >
            Nahlásit
          </Button>
        </Stack>
      </form>
    </Modal>
  )
}
