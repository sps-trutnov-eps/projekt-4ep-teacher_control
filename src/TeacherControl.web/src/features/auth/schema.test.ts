import { describe, expect, it } from 'vitest'
import {
  confirmCodeSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  schoolEmailSchema,
} from './schema'

describe('auth schemas', () => {
  describe('schoolEmailSchema', () => {
    it('accepts valid @spstrutnov.cz school email', () => {
      const validEmails = [
        'jmeno.prijmeni@spstrutnov.cz',
        'jan.novak@spstrutnov.cz',
        'STUDENT@SPSTRUTNOV.CZ',
        ' ucitel.kral@spstrutnov.cz ',
      ]

      for (const email of validEmails) {
        const result = schoolEmailSchema.safeParse(email)
        expect(result.success).toBe(true)
      }
    })

    it('rejects non-@spstrutnov.cz domain emails', () => {
      const invalidEmails = [
        'jan.novak@gmail.com',
        'jan.novak@seznam.cz',
        'student@spstrutnov.com',
        'spstrutnov.cz',
        '@spstrutnov.cz',
        '',
      ]

      for (const email of invalidEmails) {
        const result = schoolEmailSchema.safeParse(email)
        expect(result.success).toBe(false)
      }
    })
  })

  describe('registerSchema', () => {
    it('accepts valid credentials with matching passwords', () => {
      const result = registerSchema.safeParse({
        email: 'novak.jan@spstrutnov.cz',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      })

      expect(result.success).toBe(true)
    })

    it('fails when password is shorter than 8 characters', () => {
      const result = registerSchema.safeParse({
        email: 'novak.jan@spstrutnov.cz',
        password: 'Pa1!',
        confirmPassword: 'Pa1!',
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('8')
      }
    })

    it('fails when password has no uppercase letter', () => {
      const result = registerSchema.safeParse({
        email: 'novak.jan@spstrutnov.cz',
        password: 'password123!',
        confirmPassword: 'password123!',
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message)
        expect(messages).toContain('Heslo musí obsahovat alespoň jedno velké písmeno')
      }
    })

    it('fails when password has no lowercase letter', () => {
      const result = registerSchema.safeParse({
        email: 'novak.jan@spstrutnov.cz',
        password: 'PASSWORD123!',
        confirmPassword: 'PASSWORD123!',
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message)
        expect(messages).toContain('Heslo musí obsahovat alespoň jedno malé písmeno')
      }
    })

    it('fails when password has no number', () => {
      const result = registerSchema.safeParse({
        email: 'novak.jan@spstrutnov.cz',
        password: 'Password!!',
        confirmPassword: 'Password!!',
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message)
        expect(messages).toContain('Heslo musí obsahovat alespoň jednu číslici')
      }
    })

    it('fails when password has no special character', () => {
      const result = registerSchema.safeParse({
        email: 'novak.jan@spstrutnov.cz',
        password: 'Password123',
        confirmPassword: 'Password123',
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message)
        expect(messages).toContain('Heslo musí obsahovat alespoň jeden speciální znak')
      }
    })

    it('fails when password and confirmPassword do not match', () => {
      const result = registerSchema.safeParse({
        email: 'novak.jan@spstrutnov.cz',
        password: 'Password123!',
        confirmPassword: 'DifferentPassword123!',
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe('Hesla se neshodují')
      }
    })
  })

  describe('confirmCodeSchema', () => {
    it('accepts valid 6-digit confirmation code', () => {
      const result = confirmCodeSchema.safeParse({ code: '123456' })
      expect(result.success).toBe(true)
    })

    it('fails when code is not 6 digits', () => {
      const invalidCodes = ['12345', '1234567', 'abcdef', '12a456', '']
      for (const code of invalidCodes) {
        const result = confirmCodeSchema.safeParse({ code })
        expect(result.success).toBe(false)
      }
    })
  })

  describe('loginSchema', () => {
    it('accepts valid email and password', () => {
      const result = loginSchema.safeParse({
        email: 'novak.jan@spstrutnov.cz',
        password: 'SecretPassword',
      })
      expect(result.success).toBe(true)
    })

    it('fails with missing password or invalid email', () => {
      const result1 = loginSchema.safeParse({
        email: 'novak.jan@spstrutnov.cz',
        password: '',
      })
      expect(result1.success).toBe(false)

      const result2 = loginSchema.safeParse({
        email: 'novak.jan@gmail.com',
        password: 'SecretPassword',
      })
      expect(result2.success).toBe(false)
    })
  })

  describe('forgotPasswordSchema', () => {
    it('accepts valid @spstrutnov.cz email', () => {
      const result = forgotPasswordSchema.safeParse({ email: 'martin.hoffmann@spstrutnov.cz' })
      expect(result.success).toBe(true)
    })

    it('rejects non-school email', () => {
      const result = forgotPasswordSchema.safeParse({ email: 'martin.hoffmann@gmail.com' })
      expect(result.success).toBe(false)
    })
  })

  describe('resetPasswordSchema', () => {
    it('accepts valid 6-digit code and matching strong passwords', () => {
      const result = resetPasswordSchema.safeParse({
        code: '123456',
        newPassword: 'NewPassword123!',
        confirmNewPassword: 'NewPassword123!',
      })
      expect(result.success).toBe(true)
    })

    it('rejects invalid code or weak/mismatched passwords', () => {
      expect(
        resetPasswordSchema.safeParse({
          code: '12345',
          newPassword: 'NewPassword123!',
          confirmNewPassword: 'NewPassword123!',
        }).success,
      ).toBe(false)

      expect(
        resetPasswordSchema.safeParse({
          code: '123456',
          newPassword: 'weak',
          confirmNewPassword: 'weak',
        }).success,
      ).toBe(false)

      expect(
        resetPasswordSchema.safeParse({
          code: '123456',
          newPassword: 'NewPassword123!',
          confirmNewPassword: 'DifferentPassword123!',
        }).success,
      ).toBe(false)
    })
  })
})
