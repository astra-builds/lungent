import { describe, it, expect, beforeEach } from 'vitest'
import { register, login } from '@/modules/authentication/service'
import { ACTIVE_ACCESS_ROLES } from '@/modules/authentication/validation'
import { evaluateRouteAccess, canAccessDocs } from '@/lib/auth-roles'

describe('Strict Role-Based Authentication & Manual Sign-In Verification', () => {
  it('exposes exactly 3 active access roles', () => {
    expect(ACTIVE_ACCESS_ROLES).toHaveLength(3)
    expect(ACTIVE_ACCESS_ROLES).toEqual(['General User', 'AI Builders Congress', 'Admin'])
    expect(ACTIVE_ACCESS_ROLES).not.toContain('Clinician')
    expect(ACTIVE_ACCESS_ROLES).not.toContain('Health Worker')
    expect(ACTIVE_ACCESS_ROLES).not.toContain('Governance')
  })

  describe('Task 4: Role-specific registration flow', () => {
    it('successfully registers a General User with immediate auto-login', async () => {
      const email = `newpatient-${Date.now()}@example.com`
      const res = await register({
        fullName: 'Jane Doe',
        email,
        password: 'Password123!',
        confirmPassword: 'Password123!',
        role: 'General User',
        preferredLanguage: 'en',
        acceptTerms: true,
      })

      expect(res.success).toBe(true)
      if (res.success) {
        expect(res.data.role).toBe('General User')
        expect(res.data.autoLogin).toBe(true)
      }
    })

    it('requires administrator verification when registering as an Admin', async () => {
      const email = `newadmin-${Date.now()}@example.com`
      const res = await register({
        fullName: 'Pending Admin',
        email,
        password: 'Password123!',
        confirmPassword: 'Password123!',
        role: 'Admin',
        preferredLanguage: 'en',
        acceptTerms: true,
      })

      expect(res.success).toBe(true)
      if (res.success) {
        expect(res.message).toBe('Registration successful. An administrator must verify your account before you can log in.')
        expect(res.data.role).toBe('Admin')
        expect(res.data.autoLogin).toBe(false)
        expect(res.data.requiresApproval).toBe(true)
      }
    })
  })

  describe('Task 4 & 5: Role mismatch prevention and enforcement', () => {
    it('allows login when selected role matches registered account role', async () => {
      const email = `matched-user-${Date.now()}@example.com`
      // 1. Register as General User
      const regRes = await register({
        fullName: 'John Match',
        email,
        password: 'Password123!',
        confirmPassword: 'Password123!',
        role: 'General User',
        preferredLanguage: 'en',
        acceptTerms: true,
      })
      expect(regRes.success).toBe(true)

      // 2. Login selecting General User
      const loginRes = await login({
        email,
        password: 'Password123!',
        role: 'General User',
      })

      expect(loginRes.success).toBe(true)
      if (loginRes.success) {
        expect(loginRes.data.role).toBe('General User')
        expect(loginRes.data.defaultWorkspace).toBe('/ai-assessment')
      }
    })

    it('rejects login when user selects Admin but account is General User', async () => {
      const email = `mismatch-user-${Date.now()}@example.com`
      // 1. Register as General User
      await register({
        fullName: 'Alice Patient',
        email,
        password: 'Password123!',
        confirmPassword: 'Password123!',
        role: 'General User',
        preferredLanguage: 'en',
        acceptTerms: true,
      })

      // 2. Attempt login selecting Admin
      const loginRes = await login({
        email,
        password: 'Password123!',
        role: 'Admin',
      })

      expect(loginRes.success).toBe(false)
      if (!loginRes.success) {
        expect(loginRes.error).toBe('Selected role does not match account permissions.')
        expect(loginRes.code).toBe('ROLE_MISMATCH')
      }
    })

    it('rejects login when user selects General User for an Admin account', async () => {
      const loginRes = await login({
        email: 'admin@lungent.org',
        password: 'AdminPassword123!',
        role: 'General User',
      })

      expect(loginRes.success).toBe(false)
      if (!loginRes.success) {
        expect(loginRes.error).toBe('Selected role does not match account permissions.')
        expect(loginRes.code).toBe('ROLE_MISMATCH')
      }
    })

    it('allows Admin login when Admin role is selected', async () => {
      const loginRes = await login({
        email: 'admin@lungent.org',
        password: 'AdminPassword123!',
        role: 'Admin',
      })

      expect(loginRes.success).toBe(true)
      if (loginRes.success) {
        expect(loginRes.data.role).toBe('Admin')
        expect(loginRes.data.defaultWorkspace).toBe('/portal/admin')
      }
    })

    it('allows AI Builders Congress login when correct role is selected', async () => {
      const loginRes = await login({
        email: 'congress@lungent.org',
        password: 'CongressPassword123!',
        role: 'AI Builders Congress',
      })

      expect(loginRes.success).toBe(true)
      if (loginRes.success) {
        expect(loginRes.data.role).toBe('AI Builders Congress')
        expect(loginRes.data.defaultWorkspace).toBe('/portal/admin')
      }
    })
    it('authenticates pre-seeded hackathon judge account aibuilderscongress@aibc.com', async () => {
      const loginRes = await login({
        email: 'aibuilderscongress@aibc.com',
        password: '!A1i9n7k1',
        role: 'AI Builders Congress',
      })

      expect(loginRes.success).toBe(true)
      if (loginRes.success) {
        expect(loginRes.data.role).toBe('AI Builders Congress')
        expect(loginRes.data.defaultWorkspace).toBe('/portal/admin')
      }
    })
  })

  describe('Task 5 & Security Audit: Route Access & Broken Access Control Mitigation', () => {
    it('enforces strict access control on /docs (only Admin and AI Builders Congress)', () => {
      expect(canAccessDocs('General User')).toBe(false)
      expect(canAccessDocs('Clinician')).toBe(false)
      expect(canAccessDocs('Health Worker')).toBe(false)
      expect(canAccessDocs('Governance')).toBe(false)
      expect(canAccessDocs(null)).toBe(false)
      expect(canAccessDocs('Admin')).toBe(true)
      expect(canAccessDocs('AI Builders Congress')).toBe(true)

      // Unauthenticated access to /docs redirects to /login
      expect(evaluateRouteAccess('/docs', false, null)).toEqual({
        allowed: false,
        redirectPath: '/login',
      })

      // General User access to /docs redirects to /unauthorized
      expect(evaluateRouteAccess('/docs', true, 'General User')).toEqual({
        allowed: false,
        redirectPath: '/unauthorized',
      })

      // Admin access to /docs is allowed
      expect(evaluateRouteAccess('/docs', true, 'Admin')).toEqual({
        allowed: true,
      })

      // AI Builders Congress access to /docs is allowed
      expect(evaluateRouteAccess('/docs', true, 'AI Builders Congress')).toEqual({
        allowed: true,
      })
    })

    it('enforces RBAC boundaries on administrative and clinical portals', () => {
      // Unauthenticated access to /portal/admin redirects to /login
      expect(evaluateRouteAccess('/portal/admin', false, null)).toEqual({
        allowed: false,
        redirectPath: '/login',
      })

      // General User access to /portal/admin redirects to /unauthorized
      expect(evaluateRouteAccess('/portal/admin', true, 'General User')).toEqual({
        allowed: false,
        redirectPath: '/unauthorized',
      })

      // Clinician access to /portal/admin redirects to /unauthorized
      expect(evaluateRouteAccess('/portal/admin', true, 'Clinician')).toEqual({
        allowed: false,
        redirectPath: '/unauthorized',
      })

      // Clinician access to /portal/clinician is allowed
      expect(evaluateRouteAccess('/portal/clinician', true, 'Clinician')).toEqual({
        allowed: true,
      })

      // Admin has access to /portal/admin
      expect(evaluateRouteAccess('/portal/admin', true, 'Admin')).toEqual({
        allowed: true,
      })
    })
  })
})

