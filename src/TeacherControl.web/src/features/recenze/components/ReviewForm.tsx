import { Alert, Button, Group, Rating, Stack, Text, Textarea } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, Controller } from 'react-hook-form'
import { useCreateReview, useReviewTeacher, useUpdateReview, useDeleteReview } from '../api'
import classes from '../Recenze.module.css'
import { formatTeacherName } from '../format'
import {
  REVIEW_TEXT_MAX,
  reviewFormDefaults,
  reviewFormSchema,
  type ReviewFormValues,
} from '../schema'
import { BRAND } from '../theme'
import { BackButton } from './TeacherDetail'
import type { Review } from '../types'

interface ReviewFormProps {
  teacherId: number
  onBack: () => void
  onSubmitted: () => void
}

export function ReviewForm({ teacherId, onBack, onSubmitted }: ReviewFormProps) {
  const { data: teacher } = useReviewTeacher(teacherId)
  const createReview = useCreateReview(teacherId)

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: reviewFormDefaults,
  })

  const textLength = watch('content').length

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createReview.mutateAsync(values)
      notifications.show({ color: BRAND.success, message: 'Recenze byla odeslána. Díky!' })
      onSubmitted()
    } catch (error) {
      console.error(error)
    }
  })

  return (
    <Stack gap="md">
      <BackButton onClick={onBack} label="Zpìt na profil uèitele" />

      <div>
        <h2 className={classes.title}>Napsat recenzi</h2>
        {teacher ? <p className={classes.subtitle}>{formatTeacherName(teacher)}</p> : null}
      </div>

      <form onSubmit={onSubmit} noValidate className={classes.panel}>
        <Stack gap="lg">
          <Stack gap={6}>
            <Text fw={600}>Hodnocení</Text>
            <Controller
              name="rating"
              control={control}
              render={({ field }) => (
                <Group gap="sm">
                  <Rating
                    {...field}
                    size="xl"
                    color={BRAND.star}
                    onChange={(value) => field.onChange(value)}
                  />
                  {field.value > 0 ? (
                    <Text c="dimmed">{field.value}/5 hvìzdièek</Text>
                  ) : null}
                </Group>
              )}
            />
            {errors.rating ? (
              <Text c="red" size="sm">
                {errors.rating.message}
              </Text>
            ) : null}
          </Stack>

          <Stack gap={6}>
            <Controller
              name="content"
              control={control}
              render={({ field }) => (
                <>
                  <Textarea
                    label="Text recenze"
                    placeholder="Napište svùj názor na uèitele…"
                    size="md"
                    autosize
                    minRows={5}
                    maxRows={12}
                    classNames={{ input: classes.formInput, label: classes.formLabel }}
                    error={errors.content?.message}
                    {...field}
                  />
                  <Text
                    className={classes.counter}
                    data-over={textLength > REVIEW_TEXT_MAX || undefined}
                    aria-live="polite"
                  >
                    {textLength}/{REVIEW_TEXT_MAX}
                  </Text>
                </>
              )}
            />
          </Stack>

          {createReview.isError ? (
            <Alert color="red" title="Chyba">
              Recenzi se nepodaøilo odeslat. Zkus to prosím znovu.
            </Alert>
          ) : null}

          <Button
            type="submit"
            color={BRAND.primary}
            size="lg"
            radius="md"
            fullWidth
            loading={createReview.isPending}
          >
            Odeslat recenzi
          </Button>
        </Stack>
      </form>
    </Stack>
  )
}

interface ReviewEditProps {
  review: Review
  teacherId: number
  onBack: () => void
  onUpdated: () => void
}

export function ReviewEdit({ review, teacherId, onBack, onUpdated }: ReviewEditProps) {
  const { data: teacher } = useReviewTeacher(teacherId)
  const updateReview = useUpdateReview(review.id)
  const deleteReview = useDeleteReview(review.id)

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: { rating: review.rating, content: review.content },
  })

  const textLength = watch('content').length

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateReview.mutateAsync(values)
      notifications.show({ color: BRAND.success, message: 'Recenze byla upravena. Díky!' })
      onUpdated()
    } catch (error) {
      console.error(error)
    }
  })

  const handleDelete = async () => {
    if (!confirm('Opravdu smazat recenzi?')) return

    try {
      await deleteReview.mutateAsync()
      notifications.show({ color: BRAND.success, message: 'Recenze byla smazána.' })
      onUpdated()
    } catch (error) {
      console.error(error)
    }
  }

  return (
    <Stack gap="md">
      <BackButton onClick={onBack} label="Zpìt na profil uèitele" />

      <div>
        <h2 className={classes.title}>Upravit recenzi</h2>
        {teacher ? <p className={classes.subtitle}>{formatTeacherName(teacher)}</p> : null}
      </div>

      <form onSubmit={onSubmit} noValidate className={classes.panel}>
        <Stack gap="lg">
          <Stack gap={6}>
            <Text fw={600}>Hodnocení</Text>
            <Controller
              name="rating"
              control={control}
              render={({ field }) => (
                <Group gap="sm">
                  <Rating
                    {...field}
                    size="xl"
                    color={BRAND.star}
                    onChange={(value) => field.onChange(value)}
                  />
                  {field.value > 0 ? (
                    <Text c="dimmed">{field.value}/5 hvìzdièek</Text>
                  ) : null}
                </Group>
              )}
            />
            {errors.rating ? (
              <Text c="red" size="sm">
                {errors.rating.message}
              </Text>
            ) : null}
          </Stack>

          <Stack gap={6}>
            <Controller
              name="content"
              control={control}
              render={({ field }) => (
                <>
                  <Textarea
                    label="Text recenze"
                    placeholder="Napište svùj názor na uèitele…"
                    size="md"
                    autosize
                    minRows={5}
                    maxRows={12}
                    classNames={{ input: classes.formInput, label: classes.formLabel }}
                    error={errors.content?.message}
                    {...field}
                  />
                  <Text
                    className={classes.counter}
                    data-over={textLength > REVIEW_TEXT_MAX || undefined}
                    aria-live="polite"
                  >
                    {textLength}/{REVIEW_TEXT_MAX}
                  </Text>
                </>
              )}
            />
          </Stack>

          {updateReview.isError || deleteReview.isError ? (
            <Alert color="red" title="Chyba">
              Operaci se nepodaøilo provést. Zkus to prosím znovu.
            </Alert>
          ) : null}

          <Group gap="sm">
            <Button
              type="submit"
              color={BRAND.primary}
              size="lg"
              radius="md"
              flex={1}
              loading={updateReview.isPending}
            >
              Uložit úpravy
            </Button>
            <Button
              type="button"
              color="red"
              variant="light"
              size="lg"
              radius="md"
              onClick={handleDelete}
              loading={deleteReview.isPending}
            >
              Smazat
            </Button>
          </Group>
        </Stack>
      </form>
    </Stack>
  )
}
