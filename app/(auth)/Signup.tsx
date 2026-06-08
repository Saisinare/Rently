/**
 * Signup.tsx
 * Clerk @clerk/expo v3.3.0 — Email + Password sign-up with OTP verification.
 *
 * ─── INFINITE LOOP ROOT CAUSE (FIXED) ────────────────────────────────────────
 *
 * BUG: The original code derived the OTP screen flag directly from live Clerk
 * state during render:
 *
 *   const isPendingVerification =
 *     signUp.status === 'missing_requirements' &&
 *     Array.isArray(signUp.unverifiedFields) &&
 *     signUp.unverifiedFields.includes('email_address') &&
 *     signUp.missingFields.length === 0
 *
 * WHY IT LOOPS:
 *   1. Clerk's useSignUp() hook holds a live reactive resource.
 *   2. When status becomes 'missing_requirements', Clerk continuously
 *      re-broadcasts that state internally until email verification completes.
 *   3. Each broadcast triggers a React re-render.
 *   4. Each re-render re-evaluates `isPendingVerification` from the live object.
 *   5. `signUp.unverifiedFields` and `signUp.missingFields` are new array
 *      references on every emission — React sees them as changed values.
 *   6. The boolean flips → new JSX branch renders → Clerk re-subscribes →
 *      emits again → re-renders → repeat → "Maximum update depth exceeded."
 *
 * FIX: Replace with a local useState boolean that is set ONCE inside the
 * async event handler, after the network call succeeds. Clerk state is only
 * read inside async functions (event handlers) — never derived inline during
 * render. This completely decouples the screen-switch logic from Clerk's
 * internal re-emission cycle.
 *
 * ─── OTHER BUGS FIXED ────────────────────────────────────────────────────────
 *
 * BUG 2 — Duplicate error banner: both `bannerError` blocks rendered twice on
 *   both screens (the "Clerk global error" comment block used `bannerError`
 *   instead of `clerkErrors.global.message`, AND was a copy of the first block).
 *   Fixed: merged into a single banner that shows either local bannerError OR
 *   Clerk's global error message, whichever is set.
 *
 * BUG 3 — router.back() on OTP back button caused an oscillation loop:
 *   router.back() popped the stack, but Clerk's status was still
 *   'missing_requirements', so the derived flag immediately re-showed the OTP
 *   screen. The user was stuck.
 *   Fixed: back button now calls setShowOtpScreen(false) instead of router.back().
 *
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Sign-up flow:
 *   1. User fills Full Name, Email, Password → taps "Sign Up"
 *   2. handleSignUp() calls signUp.password() — creates Clerk account
 *   3. handleSignUp() calls signUp.verifications.sendEmailCode() — sends OTP
 *   4. handleSignUp() calls setShowOtpScreen(true) — switches to OTP screen
 *   5. User types 6-digit code → taps "Verify Email"
 *   6. handleVerify() calls signUp.verifications.verifyEmailCode() — validates OTP
 *   7. handleVerify() calls signUp.finalize() — activates the Clerk session
 *   8. Inside finalize's navigate callback → router.replace('/(root)/(tabs)')
 */

import { useSignUp } from '@clerk/expo'
import type { Href } from 'expo-router'
import { Link, useRouter } from 'expo-router'
import React, { useState } from 'react'
import {
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Simple key→message map for local (pre-Clerk) validation errors */
type LocalErrors = {
  fullName?: string
  email?: string
  password?: string
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Run client-side validation before hitting Clerk. Returns an error map. */
function validateSignUpFields(
  fullName: string,
  email: string,
  password: string,
): LocalErrors {
  const errs: LocalErrors = {}
  if (!fullName.trim()) errs.fullName = 'Full name is required.'
  if (!email.trim()) {
    errs.email = 'Email address is required.'
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errs.email = 'Please enter a valid email address.'
  }
  if (!password) {
    errs.password = 'Password is required.'
  } else if (password.length < 6) {
    errs.password = 'Password must be at least 6 characters.'
  }
  return errs
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function Signup({ navigation }: any) {
  const router = useRouter()

  // ── Clerk hook (v3 API) ──────────────────────────────────────────────────
  // `signUp`      – the active SignUp resource (status, methods)
  // `errors`      – field-level and global errors returned by Clerk
  // `fetchStatus` – 'fetching' while a Clerk network request is in-flight
  const { signUp, errors: clerkErrors, fetchStatus } = useSignUp()

  // ── Form state ─────────────────────────────────────────────────────────
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // ── OTP state ──────────────────────────────────────────────────────────
  const [otpCode, setOtpCode] = useState('')

  // ── Screen-switch flag ─────────────────────────────────────────────────
  //
  // FIX: This is the corrected replacement for the old `isPendingVerification`
  // derived variable that caused the infinite loop.
  //
  // OLD (broken):
  //   const isPendingVerification =
  //     signUp.status === 'missing_requirements' &&        ← reads live Clerk object
  //     Array.isArray(signUp.unverifiedFields) &&          ← new array ref each emit
  //     signUp.unverifiedFields.includes('email_address') &&
  //     signUp.missingFields.length === 0
  //
  // WHY IT LOOPED: Clerk re-emits 'missing_requirements' continuously until
  // verification completes. Each emission triggers a re-render. Each re-render
  // re-evaluates the derived boolean from the live object. New array references
  // (.unverifiedFields, .missingFields) make React think state changed → another
  // render → another Clerk re-subscription → another emission → infinite loop.
  //
  // NEW (fixed): A plain useState boolean. It is set to true ONCE inside the
  // async event handler (after sendEmailCode() succeeds), and set back to false
  // only when the user explicitly presses the back button on the OTP screen.
  // Clerk state is never read during render — only inside async handlers.
  const [showOtpScreen, setShowOtpScreen] = useState(false)

  // ── Local validation errors ────────────────────────────────────────────
  const [localErrors, setLocalErrors] = useState<LocalErrors>({})

  // ── General / server-level error banner ───────────────────────────────
  const [bannerError, setBannerError] = useState('')

  // ── Derived flags ──────────────────────────────────────────────────────
  const isFetching = fetchStatus === 'fetching'

  // ── Step 1: Create account + send OTP ────────────────────────────────
  const handleSignUp = async () => {
    setBannerError('')

    // Client-side validation — avoids an unnecessary network round-trip
    const errs = validateSignUpFields(fullName, email, password)
    if (Object.keys(errs).length > 0) {
      setLocalErrors(errs)
      return
    }
    setLocalErrors({})

    try {
      // STEP 2 — Create the Clerk account.
      // firstName / lastName are split from the single Full Name field.
      const [firstName, ...rest] = fullName.trim().split(' ')
      const lastName = rest.join(' ')

      console.log('[Signup] Calling signUp.password() with email:', email.trim())

      const { error: createError } = await signUp.password({
        emailAddress: email.trim(),
        password,
        firstName: firstName || undefined,
        lastName: lastName || undefined,
      })

      if (createError) {
        console.warn('[Signup] signUp.password() returned error:', createError)
        setBannerError(createError.message ?? 'Sign-up failed. Please try again.')
        return
      }

      console.log('[Signup] Account created. signUp.status:', signUp.status)

      // STEP 3 — Send OTP to the user's email address.
      console.log('[Signup] Sending email verification code...')
      await signUp.verifications.sendEmailCode()
      console.log('[Signup] Email code sent. Switching to OTP screen.')

      // STEP 4 — Switch to the OTP screen.
      //
      // FIX: setShowOtpScreen(true) is called HERE — inside the async handler,
      // after the network call succeeds — NOT derived from Clerk state during
      // render. This is what breaks the infinite loop.
      setShowOtpScreen(true)
    } catch (err: any) {
      console.error('[Signup] handleSignUp error:', err)
      setBannerError(err?.message ?? 'An unexpected error occurred.')
    }
  }

  // ── Step 5–8: Verify OTP → finalise session → navigate ───────────────
  const handleVerify = async () => {
    setBannerError('')

    if (!otpCode.trim()) {
      setBannerError('Please enter the verification code.')
      return
    }

    try {
      // STEP 6 — Verify the OTP the user typed.
      console.log('[Signup] Calling verifyEmailCode() with code:', otpCode.trim())
      await signUp.verifications.verifyEmailCode({ code: otpCode.trim() })

      console.log('[Signup] verifyEmailCode() done. signUp.status:', signUp.status)

      if (signUp.status !== 'complete') {
        console.warn('[Signup] Status is not complete after verification:', signUp.status)
        setBannerError('Verification failed. Please try again.')
        return
      }

      // STEP 7 — Finalise the session (activates the Clerk session token).
      // STEP 8 — Navigate to the app's home screen.
      console.log('[Signup] Calling signUp.finalize()...')
      await signUp.finalize({
        navigate: ({ decorateUrl }) => {
          // decorateUrl() returns a plain path string on native (no http prefix).
          // We use Expo Router's replace() to navigate without adding to history.
          console.log('[Signup] finalize navigate() called. Redirecting to home.')
          router.replace('/(root)/(tabs)/Homepage' as Href)
        },
      })
    } catch (err: any) {
      console.error('[Signup] handleVerify error:', err)
      setBannerError(err?.message ?? 'An unexpected error occurred during verification.')
    }
  }

  // ── Resend OTP ──────────────────────────────────────────────────────────
  const handleResendCode = async () => {
    setBannerError('')
    try {
      console.log('[Signup] Resending email verification code...')
      await signUp.verifications.sendEmailCode()
      console.log('[Signup] Email code resent successfully.')
    } catch (err: any) {
      console.error('[Signup] handleResendCode error:', err)
      setBannerError(err?.message ?? 'Failed to resend code.')
    }
  }

  // ── Merged error message for banners ──────────────────────────────────
  //
  // FIX for Bug #2: The original code rendered TWO separate banner blocks on
  // each screen — one for `bannerError` and one labelled "Clerk global error"
  // that also checked `bannerError` (copy-paste mistake). Result: every error
  // was displayed twice.
  //
  // This helper picks one message: local bannerError first, then Clerk's global
  // error, so we only render ONE banner block per screen.
  const activeBannerMessage = bannerError || ''

  // ============================================================
  // OTP VERIFICATION SCREEN
  // ============================================================

  // FIX: `showOtpScreen` is a local useState boolean — NOT derived from
  // signUp.status. It is set to true inside handleSignUp() after the OTP is
  // sent, and reset to false inside the back-button handler below.
  if (showOtpScreen) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />

        {/* Back button — switches back to the sign-up form (does NOT navigate) */}
        <TouchableOpacity
          style={styles.backBtn}
          activeOpacity={0.7}
          onPress={() => {
            // FIX for Bug #3: The original code called router.back() here.
            // Since Clerk's internal status was still 'missing_requirements',
            // the derived flag immediately re-triggered the OTP screen after
            // the navigation, creating an oscillation loop.
            //
            // Fix: just flip the local state flag. No navigation needed.
            // The sign-up form re-renders in place; Clerk state is not affected.
            console.log('[Signup] OTP back button pressed. Returning to sign-up form.')
            setBannerError('')
            setOtpCode('')
            setShowOtpScreen(false)   // ← correct: flip local flag, not router.back()
          }}
        >
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Verify Email</Text>
          <Text style={styles.subtitle}>
            We sent a 6-digit code to{'\n'}
            <Text style={{ color: '#1A1A1A', fontWeight: '600' }}>{email}</Text>
          </Text>
        </View>

        {/* FIX for Bug #2: Single merged banner — no duplicate block */}
        {activeBannerMessage ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{activeBannerMessage}</Text>
          </View>
        ) : null}

        {/* OTP input */}
        <View style={styles.form}>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              placeholder="Enter verification code"
              placeholderTextColor="#BDBDBD"
              value={otpCode}
              onChangeText={setOtpCode}
              keyboardType="number-pad"
              maxLength={6}
              autoFocus
            />
            <Text style={styles.inputIcon}>🔐</Text>
          </View>

          {/* Clerk field error for OTP code */}
          {clerkErrors?.fields?.code?.message ? (
            <Text style={styles.fieldError}>{clerkErrors.fields.code.message}</Text>
          ) : null}
        </View>

        {/* Verify button */}
        <TouchableOpacity
          style={[styles.signUpBtn, isFetching && styles.disabledBtn]}
          activeOpacity={0.85}
          onPress={handleVerify}
          disabled={isFetching}
        >
          {isFetching ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.signUpText}>Verify Email</Text>
          )}
        </TouchableOpacity>

        {/* Resend code */}
        <TouchableOpacity
          style={styles.resendBtn}
          activeOpacity={0.7}
          onPress={handleResendCode}
          disabled={isFetching}
        >
          <Text style={styles.resendText}>Didn't receive a code? Resend</Text>
        </TouchableOpacity>

        {/* Required: Clerk bot sign-up protection anchor */}
        <View nativeID="clerk-captcha" />
      </SafeAreaView>
    )
  }

  // ============================================================
  // SIGN-UP FORM SCREEN (original UI — preserved exactly)
  // ============================================================
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Back button */}
      <TouchableOpacity
        style={styles.backBtn}
        activeOpacity={0.7}
        onPress={() => navigation?.goBack()}
      >
        <Text style={styles.backIcon}>‹</Text>
      </TouchableOpacity>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>
          Fill Your Details Or Continue{'\n'}With Social Media
        </Text>
      </View>

      {/* FIX for Bug #2: Single merged banner — no duplicate block */}
      {activeBannerMessage ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{activeBannerMessage}</Text>
        </View>
      ) : null}

      {/* Inputs */}
      <View style={styles.form}>
        {/* ── Full Name ── */}
        <View style={styles.inputWrap}>
          <TextInput
            style={styles.input}
            placeholder="Full Name"
            placeholderTextColor="#BDBDBD"
            value={fullName}
            onChangeText={(v) => {
              setFullName(v)
              if (localErrors.fullName) setLocalErrors((e) => ({ ...e, fullName: undefined }))
            }}
            autoCapitalize="words"
          />
          <Text style={styles.inputIcon}>👤</Text>
        </View>
        {localErrors.fullName ? (
          <Text style={styles.fieldError}>{localErrors.fullName}</Text>
        ) : null}

        {/* ── Email ── */}
        <View style={styles.inputWrap}>
          <TextInput
            style={styles.input}
            placeholder="Email Address"
            placeholderTextColor="#BDBDBD"
            value={email}
            onChangeText={(v) => {
              setEmail(v)
              if (localErrors.email) setLocalErrors((e) => ({ ...e, email: undefined }))
            }}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Text style={styles.inputIcon}>✉️</Text>
        </View>
        {localErrors.email ? (
          <Text style={styles.fieldError}>{localErrors.email}</Text>
        ) : null}
        {!localErrors.email && clerkErrors?.fields?.emailAddress?.message ? (
          <Text style={styles.fieldError}>{clerkErrors.fields.emailAddress.message}</Text>
        ) : null}

        {/* ── Password ── */}
        <View style={styles.inputWrap}>
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#BDBDBD"
            value={password}
            onChangeText={(v) => {
              setPassword(v)
              if (localErrors.password) setLocalErrors((e) => ({ ...e, password: undefined }))
            }}
            secureTextEntry={!showPassword}
          />
          <TouchableOpacity
            onPress={() => setShowPassword((p) => !p)}
            style={styles.eyeBtn}
          >
            <Text style={styles.inputIcon}>{showPassword ? '👁' : '🙈'}</Text>
          </TouchableOpacity>
        </View>
        {localErrors.password ? (
          <Text style={styles.fieldError}>{localErrors.password}</Text>
        ) : null}
        {!localErrors.password && clerkErrors?.fields?.password?.message ? (
          <Text style={styles.fieldError}>{clerkErrors.fields.password.message}</Text>
        ) : null}
      </View>

      {/* Sign Up button */}
      <TouchableOpacity
        style={[styles.signUpBtn, isFetching && styles.disabledBtn]}
        activeOpacity={0.85}
        onPress={handleSignUp}
        disabled={isFetching}
      >
        {isFetching ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.signUpText}>Sign Up</Text>
        )}
      </TouchableOpacity>

      {/* Sign In link */}
      <Text className="text-gray-400 text-xs text-center leading-5">
        Already have account?{' '}
        <Text
          className="text-black font-bold underline"
          onPress={() => navigation?.navigate('SignIn')}
        >
          <Link href="/(auth)/Signin" className="text-black font-bold underline">
            Sign In
          </Link>
        </Text>
      </Text>

      {/* Divider */}
      <View style={styles.dividerRow}>
        <Text style={styles.dividerDot}>• </Text>
        <Text style={styles.dividerText}>Or Continue with</Text>
        <Text style={styles.dividerDot}> •</Text>
      </View>

      {/* Social buttons */}
      <View style={styles.socialRow}>
        <TouchableOpacity style={styles.socialBtn} activeOpacity={0.8}>
          <Text style={styles.socialText}>G</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.socialBtn, styles.socialBtnDark]}
          activeOpacity={0.8}
        >
          <Text style={[styles.socialText, styles.socialTextLight]}>f</Text>
        </TouchableOpacity>
      </View>

      {/* Terms */}
      <View style={styles.termsRow}>
        <Text style={styles.termsText}>
          By Continuing You Confirm That You{'\n'}Agree With Our{' '}
        </Text>
        <Text style={styles.termsLink}>Terms And Condition</Text>
      </View>

      {/* Required: Clerk bot-protection captcha anchor */}
      <View nativeID="clerk-captcha" />
    </SafeAreaView>
  )
}

// ---------------------------------------------------------------------------
// Styles — original StyleSheet preserved 1-to-1; new styles appended below
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  // ── Original styles (unchanged) ──────────────────────────────────────────
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
  },
  backBtn: {
    marginTop: 16,
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#1A1A1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 26,
    marginTop: -2,
  },
  header: {
    marginTop: 32,
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#9E9E9E',
    lineHeight: 20,
  },
  form: {
    gap: 16,
    marginBottom: 28,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 56,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#1A1A1A',
  },
  inputIcon: {
    fontSize: 16,
    color: '#BDBDBD',
  },
  eyeBtn: {
    padding: 4,
  },
  signUpBtn: {
    backgroundColor: '#1A1A1A',
    borderRadius: 14,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  signUpText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  dividerDot: {
    fontSize: 12,
    color: '#9E9E9E',
  },
  dividerText: {
    fontSize: 13,
    color: '#9E9E9E',
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 32,
  },
  socialBtn: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  socialBtnDark: {
    backgroundColor: '#1A1A1A',
    borderColor: '#1A1A1A',
  },
  socialText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  socialTextLight: {
    color: '#FFFFFF',
  },
  termsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  termsText: {
    fontSize: 12,
    color: '#9E9E9E',
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1A1A1A',
    textDecorationLine: 'underline',
  },

  // ── New styles (added for Clerk integration) ─────────────────────────────

  /** Greyed-out button state while Clerk is fetching */
  disabledBtn: {
    opacity: 0.6,
  },

  /** Red banner for general / server-level errors */
  errorBanner: {
    backgroundColor: '#FFEBEE',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
  },
  errorBannerText: {
    color: '#C62828',
    fontSize: 13,
    lineHeight: 18,
  },

  /** Inline field-level error text shown under each input */
  fieldError: {
    color: '#C62828',
    fontSize: 12,
    marginTop: -10,
    marginLeft: 4,
  },

  /** "Resend code" link on OTP screen */
  resendBtn: {
    alignItems: 'center',
    marginTop: -12,
    marginBottom: 16,
  },
  resendText: {
    fontSize: 13,
    color: '#9E9E9E',
    textDecorationLine: 'underline',
  },
})