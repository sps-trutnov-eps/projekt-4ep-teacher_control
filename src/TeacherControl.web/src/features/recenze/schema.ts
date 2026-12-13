import { z } from 'zod'

export const REVIEW_TEXT_MAX = 500

export const reviewFormSchema = z.object({
  rating: z.number()
    .int('Vyber počet hvězdiček.')
    .min(1, 'Vyber alespoň 1 hvězdičku.')
    .max(5, 'Maximálně 5 hvězdiček.'),
  content: z
    .string()
    .trim()
    .min(1, 'Napiš text recenze.')
    .max(REVIEW_TEXT_MAX, `Recenze má maximálně ${REVIEW_TEXT_MAX} znaků.`),
})

export type ReviewFormValues = z.infer<typeof reviewFormSchema>

export const reviewFormDefaults: ReviewFormValues = {
  rating: 0,
  content: '',
}

export const reportFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Vysvětli důvod hlášení.')
    .max(500, 'Důvod má maximálně 500 znaků.'),
})

export type ReportFormValues = z.infer<typeof reportFormSchema>

export const reportFormDefaults: ReportFormValues = {
  reason: '',
}
