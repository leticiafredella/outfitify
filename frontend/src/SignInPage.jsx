import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { supabase } from './supabaseClient'
import './AuthPage.css'
import outfitImage from './assets/cloth_signup.png'
import logo from './assets/logoblack_outfitify.png'
import googleLogo from './assets/logo_google.png'
import appleLogo from './assets/logo_apple.png'

function SignInPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const [showResend, setShowResend] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    setError('')
    setNotice('')
    setShowResend(false)

    if (!email.trim() || !password) {
      setError('Please enter your email address and password.')
      return
    }

    setLoading(true)

    try {
      const normalizedEmail = email.trim().toLowerCase()

      const { error: signInError } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        })

      if (signInError) {
        if (signInError.message.toLowerCase().includes('email not confirmed')) {
          setError('Your email has not been confirmed yet.')
          setShowResend(true)
          return
        }

        throw signInError
      }

      window.location.href = '/'
    } catch (err) {
      console.error('Sign in error:', err)
      setError(
        err.message || 'Unable to sign in. Please check your credentials.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleResendConfirmation = async () => {
    setError('')
    setNotice('')

    const normalizedEmail = email.trim().toLowerCase()

    if (!normalizedEmail) {
      setError('Please enter your email address first.')
      return
    }

    setResendLoading(true)

    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: normalizedEmail,
        options: {
          emailRedirectTo: 'https://outfitify.vercel.app/signin',
        },
      })

      if (resendError) {
        throw resendError
      }

      setNotice(
        'A new confirmation email has been sent. Please check your inbox and spam folder.'
      )
      setShowResend(false)
    } catch (err) {
      console.error('Resend confirmation error:', err)
      setError(
        err.message || 'Unable to resend confirmation email. Please try again later.'
      )
    } finally {
      setResendLoading(false)
    }
  }

  const handleSocialSignIn = (provider) => {
    setNotice(
      `${provider} sign-in will be available after OAuth authentication is connected.`
    )
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-label="Sign in to Outfitify">
        <div className="auth-form-panel">
          <div className="auth-form-inner">
            <a className="auth-logo" href="/signin" aria-label="Outfitify sign in">
              <img src={logo} alt="Outfitify" />
            </a>

            <header className="auth-heading">
              <h1>Welcome back!</h1>
              <p>Enter your details to sign in</p>
            </header>

            <form className="auth-form" onSubmit={handleSubmit}>
              <label className="auth-field">
                <span>Email Address</span>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setShowResend(false)
                    setError('')
                    setNotice('')
                  }}
                  placeholder="Enter your email address"
                  required
                />
              </label>

              <label className="auth-field auth-password-field">
                <span>Password</span>
                <div className="auth-password-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    required
                  />

                  <button
                    type="button"
                    className="auth-eye-button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <Eye size={21} /> : <EyeOff size={21} />}
                  </button>
                </div>
              </label>

              <div className="auth-form-options">
                <label className="auth-remember">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                  />
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  className="auth-text-button"
                  onClick={() =>
                    setNotice('Password recovery will be configured next.')
                  }
                >
                  Forgot password?
                </button>
              </div>

              {error && (
                <p className="auth-message auth-error" role="alert">
                  {error}
                </p>
              )}

              {showResend && (
                <button
                  type="button"
                  className="auth-text-button"
                  onClick={handleResendConfirmation}
                  disabled={resendLoading}
                  style={{
                    marginTop: '8px',
                    marginBottom: '12px',
                    fontWeight: 600,
                  }}
                >
                  {resendLoading
                    ? 'Sending confirmation email...'
                    : 'Resend Confirmation Email'}
                </button>
              )}

              {notice && (
                <p className="auth-message" role="status">
                  {notice}
                </p>
              )}

              <button
                className="auth-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            <div className="auth-divider">
              <span />
              <p>Or</p>
              <span />
            </div>

            <div className="auth-social-buttons">
              <button
                type="button"
                onClick={() => handleSocialSignIn('Google')}
              >
                <img src={googleLogo} alt="" />
                Sign in with Google
              </button>

              <button
                type="button"
                onClick={() => handleSocialSignIn('Apple')}
              >
                <img src={appleLogo} alt="" />
                Sign in with Apple
              </button>
            </div>

            <p className="auth-switch">
              Don’t have an account? <a href="/signup">Sign up</a>
            </p>
          </div>
        </div>

        <div className="auth-image-panel">
          <img
            src={outfitImage}
            alt="Neutral outfit with cardigan, trousers, handbag and accessories"
          />
        </div>
      </section>
    </main>
  )
}

export default SignInPage
