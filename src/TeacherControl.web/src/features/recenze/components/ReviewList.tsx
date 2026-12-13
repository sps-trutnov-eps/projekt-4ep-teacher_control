import { Alert, Avatar, Button, Group, Skeleton, Stack, Text, ActionIcon, Menu } from '@mantine/core'
import { useState } from 'react'
import { useTeacherReviews, useDeleteReview } from '../api'
import classes from '../Recenze.module.css'
import { formatReviewDate } from '../format'
import { ReportDialog } from './ReportDialog'
import { StarRating } from './StarRating'
import { IconDots, IconTrash, IconFlag } from './icons'
import type { Review } from '../types'

const PAGE_SIZE = 5

interface ReviewListProps {
  teacherId: number
  total: number
  onEditReview?: (review: Review) => void
}

export function ReviewList({ teacherId, total, onEditReview }: ReviewListProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const reviewsQuery = useTeacherReviews(teacherId)

  return (
    <section className={classes.panel} aria-labelledby="recenze-list-title">
      <Group justify="space-between" mb="md" wrap="nowrap">
        <h2 id="recenze-list-title" className={classes.sectionTitle}>
          Recenze ({total})
        </h2>
      </Group>

      {reviewsQuery.isPending ? (
        <Stack gap="md">
          <Skeleton height={96} radius="md" />
          <Skeleton height={96} radius="md" />
        </Stack>
      ) : reviewsQuery.isError ? (
        <Alert color="red" title="Chyba">
          Recenze se nepodařilo načíst. Zkus to prosím znovu.
        </Alert>
      ) : reviewsQuery.data.length === 0 ? (
        <Text className={classes.muted}>Tenhle učitel zatím nemá žádnou recenzi. Buď první!</Text>
      ) : (
        <Stack gap={0}>
          {reviewsQuery.data.slice(0, visibleCount).map((review) => (
            <ReviewItem key={review.id} review={review} onEdit={onEditReview} />
          ))}

          {reviewsQuery.data.length > visibleCount ? (
            <Button
              variant="default"
              radius="md"
              mt="md"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            >
              Zobrazit další ({reviewsQuery.data.length - visibleCount})
            </Button>
          ) : null}
        </Stack>
      )}
    </section>
  )
}

function ReviewItem({ review, onEdit }: { review: Review; onEdit?: (review: Review) => void }) {
  const [reportDialogOpened, setReportDialogOpened] = useState(false)
  const deleteReview = useDeleteReview(review.id)

  const author = review.isMine ? 'Tvoje recenze' : review.authorName || 'Anonymní žák'

  const handleDelete = async () => {
    if (confirm('Opravdu smazat recenzi?')) {
      await deleteReview.mutateAsync()
    }
  }

  return (
    <>
      <article className={classes.reviewCard}>
        <Stack gap={10}>
          <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
            <Group gap="sm" wrap="nowrap" miw={0}>
              <Avatar radius="xl" size={40} classNames={{ placeholder: classes.avatar }} />
              <Stack gap={0} miw={0}>
                <Text className={classes.reviewAuthor} truncate>
                  {author}
                </Text>
                <Text className={classes.muted}>{formatReviewDate(review.createdAt)}</Text>
              </Stack>
            </Group>

            {review.isMine ? (
              <Menu position="bottom-end" shadow="md" radius="md">
                <Menu.Target>
                  <ActionIcon variant="subtle" color="gray">
                    <IconDots size={18} />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item onClick={() => onEdit?.(review)}>Upravit</Menu.Item>
                  <Menu.Item color="red" leftSection={<IconTrash size={14} />} onClick={handleDelete}>
                    Smazat
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            ) : (
              <ActionIcon
                variant="subtle"
                color="gray"
                onClick={() => setReportDialogOpened(true)}
                title="Nahlásit recenzi"
              >
                <IconFlag size={18} />
              </ActionIcon>
            )}
          </Group>

          <Group gap="sm">
            <StarRating value={review.rating} size="sm" />
          </Group>

          <p className={classes.reviewText}>{review.content}</p>
        </Stack>
      </article>

      <ReportDialog
        reviewId={review.id}
        opened={reportDialogOpened}
        onClose={() => setReportDialogOpened(false)}
      />
    </>
  )
}
