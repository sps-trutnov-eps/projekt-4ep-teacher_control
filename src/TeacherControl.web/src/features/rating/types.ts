import type { components } from '@/shared/api'

export const DEFAULT_TEACHER_IMAGE = 'https://images.unsplash.com/photo-1591880765528-4f5630af786c'

export type TeacherAward = components['schemas']['TeacherAwardResponse']

// Sdílené OpenAPI zatím obsahuje staré názvy polí pro jméno a fotku.
export function readTeacher(teacher: components['schemas']['TeacherListItemResponse']) {
  if (
    !('fullName' in teacher) ||
    typeof teacher.fullName !== 'string' ||
    !('imageUrl' in teacher) ||
    typeof teacher.imageUrl !== 'string'
  ) {
    throw new Error('Neplatný formát údajů učitele')
  }
  const { id, review, fullName, imageUrl } = teacher
  return { id, review, fullName, imageUrl }
}

export type TeacherListItem = ReturnType<typeof readTeacher>
export type TeacherDetails = components['schemas']['TeacherProfileResponse']

export interface TeacherProfile extends TeacherListItem, TeacherDetails {}
