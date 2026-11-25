import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import './AuthPage.css'
import outfitImage from './assets/cloth_signup.png'
import logo from './assets/logoblack_outfitify.png'
import googleLogo from './assets/logo_google.png'
import appleLogo from './assets/logo_apple.png'
import { supabase } from './supabaseClient'

function SignUpPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    setError('')
    setNotice('')

    if (password.length < 6) {
      setError('Password must contain at least 6 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    const normalizedEmail = email.trim().toLowerCase()

    try {
      setLoading(true)

      // Clear any previous authenticated session
      const { data: sessionData } = await supabase.auth.getSession()

      if (sessionData.session) {
        const { error: signOutError } = await supabase.auth.signOut()

        if (signOutError) {
          throw signOutError
        }
      }

      // Register a new account using Supabase
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: 'https://outfitify.vercel.app/signin',
          data: {
            full_name: fullName.trim(),
          },
        },
      })

      if (signUpError) {
        throw signUpError
      }

      if (!data.user) {
        throw new Error('Account registration failed. Please try again.')
      }

      if (data.session) {
        setNotice('Your account has been created successfully!')
        window.location.href = '/'
      } else {
        setNotice(
          'Registration successful! Please check your email to confirm your account before signing in.'
        )
      }

    } catch (err) {
      console.error('Sign up error:', err)
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-label="Create an Outfitify account">
        <div className="auth-form-panel">
          <div className="auth-form-inner auth-signup-inner">

            <a
              className="auth-logo"
              href="/signin"
              aria-label="Outfitify sign in"
            >
              <img src={logo} alt="Outfitify" />
            </a>

            <header className="auth-heading">
              <h1>Create an account</h1>
              <p>Join Outfitify and organize your style</p>
            </header>

            <form className="auth-form" onSubmit={handleSubmit}>
              <label className="auth-field">
                <span>Full Name</span>
                <input
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </label>

              <label className="auth-field">
                <span>Email Address</span>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email address"
                  required
                />
              </label>

              <label className="auth-field">
                <span>Password</span>
                <div className="auth-password-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Create a password"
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

              <label className="auth-field">
                <span>Confirm Password</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter your password"
                  required
                />
              </label>

              {error && (
                <p className="auth-message auth-error" role="alert">
                  {error}
                </p>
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
                {loading ? 'Creating Account...' : 'Create Account'}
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
                onClick={() =>
                  setNotice('Google sign-up will be available after OAuth authentication is connected.')
                }
              >
                <img src={googleLogo} alt="" />
                Sign up with Google
              </button>

              <button
                type="button"
                onClick={() =>
                  setNotice('Apple sign-up will be available after OAuth authentication is connected.')
                }
              >
                <img src={appleLogo} alt="" />
                Sign up with Apple
              </button>
            </div>

            <p className="auth-switch">
              Already have an account? <a href="/signin">Sign in</a>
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

export default SignUpPage
