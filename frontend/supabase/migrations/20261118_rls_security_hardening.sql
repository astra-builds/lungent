-- ==============================================================================
-- Migration: 20261118_rls_security_hardening.sql
-- Security Audit & Hardening: Row Level Security (RLS) Policies
-- Enforces least-privilege access, patient data isolation, and append-only audits.
-- ==============================================================================

-- 1. Helper function: check if the current user has an administrative role
CREATE OR REPLACE FUNCTION public.is_admin_or_governance()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles up
    JOIN public.user_roles ur ON ur.user_id = up.id
    WHERE up.auth_user_id = auth.uid()
      AND ur.role_id IN ('administrator', 'governance', 'ai_builders_congress')
  );
$$;

-- 2. Helper function: check if the current user has clinician credentials
CREATE OR REPLACE FUNCTION public.is_clinician()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles up
    JOIN public.user_roles ur ON ur.user_id = up.id
    WHERE up.auth_user_id = auth.uid()
      AND ur.role_id IN ('clinician', 'administrator')
  );
$$;

-- 3. Helper function: get patient id associated with the current user account
CREATE OR REPLACE FUNCTION public.get_current_patient_id()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT id FROM public.patients
  WHERE user_account_id = auth.uid()
  LIMIT 1;
$$;


-- ==============================================================================
-- Table: user_profiles
-- ==============================================================================
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own profile" ON public.user_profiles;
CREATE POLICY "Users can view their own profile"
  ON public.user_profiles
  FOR SELECT
  USING (
    auth_user_id = auth.uid()
    OR public.is_admin_or_governance()
  );

DROP POLICY IF EXISTS "Users can update their own profile" ON public.user_profiles;
CREATE POLICY "Users can update their own profile"
  ON public.user_profiles
  FOR UPDATE
  USING (auth_user_id = auth.uid())
  WITH CHECK (auth_user_id = auth.uid());


-- ==============================================================================
-- Table: patients
-- ==============================================================================
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Patients can view their own record" ON public.patients;
CREATE POLICY "Patients can view their own record"
  ON public.patients
  FOR SELECT
  USING (
    user_account_id = auth.uid()
    OR public.is_clinician()
    OR public.is_admin_or_governance()
  );

DROP POLICY IF EXISTS "Patients can update their own record" ON public.patients;
CREATE POLICY "Patients can update their own record"
  ON public.patients
  FOR UPDATE
  USING (user_account_id = auth.uid())
  WITH CHECK (user_account_id = auth.uid());


-- ==============================================================================
-- Table: patient_assessments
-- ==============================================================================
ALTER TABLE public.patient_assessments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Patients can view their own assessments" ON public.patient_assessments;
CREATE POLICY "Patients can view their own assessments"
  ON public.patient_assessments
  FOR SELECT
  USING (
    patient_id = public.get_current_patient_id()
    OR public.is_clinician()
    OR public.is_admin_or_governance()
  );

DROP POLICY IF EXISTS "Patients can create assessments" ON public.patient_assessments;
CREATE POLICY "Patients can create assessments"
  ON public.patient_assessments
  FOR INSERT
  WITH CHECK (
    patient_id = public.get_current_patient_id()
    OR public.is_clinician()
    OR auth.role() = 'service_role'
  );


-- ==============================================================================
-- Table: patient_medical_history
-- ==============================================================================
ALTER TABLE public.patient_medical_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Patients can view their own medical history" ON public.patient_medical_history;
CREATE POLICY "Patients can view their own medical history"
  ON public.patient_medical_history
  FOR SELECT
  USING (
    patient_id = public.get_current_patient_id()
    OR public.is_clinician()
    OR public.is_admin_or_governance()
  );

DROP POLICY IF EXISTS "Patients or clinicians can update medical history" ON public.patient_medical_history;
CREATE POLICY "Patients or clinicians can update medical history"
  ON public.patient_medical_history
  FOR ALL
  USING (
    patient_id = public.get_current_patient_id()
    OR public.is_clinician()
  )
  WITH CHECK (
    patient_id = public.get_current_patient_id()
    OR public.is_clinician()
  );


-- ==============================================================================
-- Table: generated_reports
-- ==============================================================================
ALTER TABLE public.generated_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own generated reports" ON public.generated_reports;
CREATE POLICY "Users can view their own generated reports"
  ON public.generated_reports
  FOR SELECT
  USING (
    patient_id = public.get_current_patient_id()
    OR public.is_clinician()
    OR public.is_admin_or_governance()
  );


-- ==============================================================================
-- Table: audit_logs (Append-Only)
-- ==============================================================================
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view audit logs" ON public.audit_logs;
CREATE POLICY "Admins can view audit logs"
  ON public.audit_logs
  FOR SELECT
  USING (public.is_admin_or_governance());

DROP POLICY IF EXISTS "Authenticated users can insert audit logs" ON public.audit_logs;
CREATE POLICY "Authenticated users can insert audit logs"
  ON public.audit_logs
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' OR auth.role() = 'service_role');


-- ==============================================================================
-- Table: security_audit_logs (Strict Append-Only)
-- ==============================================================================
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view security audit logs" ON public.security_audit_logs;
CREATE POLICY "Admins can view security audit logs"
  ON public.security_audit_logs
  FOR SELECT
  USING (public.is_admin_or_governance());

DROP POLICY IF EXISTS "System can append security audit logs" ON public.security_audit_logs;
CREATE POLICY "System can append security audit logs"
  ON public.security_audit_logs
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' OR auth.role() = 'service_role');

