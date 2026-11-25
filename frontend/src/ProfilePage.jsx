import { useEffect, useMemo, useState } from 'react'
import {
  UserRound, Settings, Bell, ShieldCheck, LogOut, Pencil, Save, X,
  Shirt, Check, Camera, LockKeyhole, Heart,
} from 'lucide-react'
import { supabase } from './supabaseClient'

import './ProfilePage.css'
import blackLogo from './assets/logoblack_outfitify.png'
import goldprofileImage from './assets/profilegold_image.png'
import footerLogo from './assets/footer_logo.png'

const defaultProfile = {
  fullName: 'Your Name',
  email: '',
  dateOfBirth: '',
  gender: 'Prefer not to say',
  bio: 'A fashion enthusiast who loves organizing outfits and discovering new styles!',
  avatar: '',
}

const defaultPreferences = {
  styles: ['Casual', 'Minimalist', 'Cozy'],
  colors: ['#f5e8d9', '#c7b5f4', '#79518c', '#242424', '#dfe0e5'],
}

const defaultNotifications = {
  planReminders: true,
  outfitSuggestions: true,
  productUpdates: false,
}

const styleOptions = [
  'Casual', 'Minimalist', 'Cozy', 'Preppy',
  'Soft Girl', 'Streetwear', 'Classic', 'Sporty',
]

const colorOptions = [
  '#f5e8d9', '#c7b5f4', '#79518c', '#242424',
  '#dfe0e5', '#d8a3a3', '#9dbb9b', '#8fa9df',
]

const readObject = (key, fallback) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || 'null')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed
      : fallback
  } catch {
    return fallback
  }
}

// Save a user's settings without requiring a specific unique constraint
// on the user_id column.
const saveUserSettings = async (table, userId, values) => {
  const { data: existing, error: selectError } = await supabase
    .from(table)
    .select('id')
    .eq('user_id', userId)
    .maybeSingle()

  if (selectError) throw selectError

  if (existing) {
    const { error } = await supabase
      .from(table)
      .update({
        ...values,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)

    if (error) throw error
  } else {
    const { error } = await supabase
      .from(table)
      .insert({
        user_id: userId,
        ...values,
      })

    if (error) throw error
  }
}

function ProfilePage() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(defaultProfile)
  const [preferences, setPreferences] = useState(defaultPreferences)
  const [notifications, setNotifications] = useState(defaultNotifications)

  const [preferenceExtras, setPreferenceExtras] = useState({})

  const [activeTab, setActiveTab] = useState('personal')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(defaultProfile)
  const [savedMessage, setSavedMessage] = useState('')
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [saving, setSaving] = useState(false)

  // Change password states
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)

  // Load all profile information and settings from Supabase.
  useEffect(() => {
    let isMounted = true

    const loadProfile = async () => {
      try {
        setLoadingProfile(true)

        const { data: userData, error: userError } =
          await supabase.auth.getUser()

        if (userError) throw userError

        const currentUser = userData.user

        if (!currentUser) {
          window.location.href = '/signin'
          return
        }

        const userId = currentUser.id

        const [
          profileResult,
          preferencesResult,
          notificationsResult,
        ] = await Promise.all([
          supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .maybeSingle(),

          supabase
            .from('user_preferences')
            .select('*')
            .eq('user_id', userId)
            .maybeSingle(),

          supabase
            .from('notification_settings')
            .select('*')
            .eq('user_id', userId)
            .maybeSingle(),
        ])

        if (profileResult.error) throw profileResult.error
        if (preferencesResult.error) throw preferencesResult.error
        if (notificationsResult.error) throw notificationsResult.error

        const profileData = profileResult.data
        const preferencesData = preferencesResult.data
        const notificationsData = notificationsResult.data

        const profileKey = `outfitifyProfile_${userId}`
        const savedLocalProfile = readObject(profileKey, {})

        const storedExtras =
          preferencesData?.other_preferences &&
          typeof preferencesData.other_preferences === 'object' &&
          !Array.isArray(preferencesData.other_preferences)
            ? preferencesData.other_preferences
            : {}

        const savedStyles = Array.isArray(storedExtras.styles)
          ? storedExtras.styles
          : typeof preferencesData?.preferred_style === 'string' &&
              preferencesData.preferred_style.trim()
            ? preferencesData.preferred_style
                .split(',')
                .map((style) => style.trim())
                .filter(Boolean)
            : defaultPreferences.styles

        const savedColors = Array.isArray(
          preferencesData?.preferred_colors
        )
          ? preferencesData.preferred_colors
          : defaultPreferences.colors

        const nextProfile = {
          ...defaultProfile,
          fullName:
            profileData?.full_name ||
            currentUser.user_metadata?.full_name ||
            'Your Name',
          email: currentUser.email || '',
          dateOfBirth: profileData?.date_of_birth || '',
          gender: profileData?.gender || 'Prefer not to say',
          bio: profileData?.bio || defaultProfile.bio,
          avatar: savedLocalProfile.avatar || '',
        }

        const nextPreferences = {
          styles: savedStyles,
          colors: savedColors,
        }

        const nextNotifications = {
          planReminders:
            notificationsData?.plan_reminder ??
            defaultNotifications.planReminders,
          outfitSuggestions:
            notificationsData?.outfit_reminder ??
            defaultNotifications.outfitSuggestions,
          productUpdates:
            notificationsData?.product_updates ??
            defaultNotifications.productUpdates,
        }

        if (!isMounted) return

        setUser(currentUser)
        setProfile(nextProfile)
        setDraft(nextProfile)
        setPreferences(nextPreferences)
        setPreferenceExtras(storedExtras)
        setNotifications(nextNotifications)
      } catch (error) {
        console.error('Error loading profile:', error)

        if (isMounted) {
          setSavedMessage(
            error.message || 'Unable to load profile information.'
          )
        }
      } finally {
        if (isMounted) setLoadingProfile(false)
      }
    }

    loadProfile()

    return () => {
      isMounted = false
    }
  }, [])

  const initials = useMemo(
    () =>
      profile.fullName
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase() || 'U',
    [profile.fullName]
  )

  const showMessage = (message) => {
    setSavedMessage(message)
    window.setTimeout(() => setSavedMessage(''), 3500)
  }

  const handleLogout = async (event) => {
    event.preventDefault()

    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error('Logout error:', error)
      showMessage('Unable to log out. Please try again.')
      return
    }

    window.location.href = '/signin'
  }

  const saveProfile = async (event) => {
    event.preventDefault()

    if (!user) return

    try {
      setSaving(true)
      setSavedMessage('')

      const next = {
        ...draft,
        fullName: draft.fullName.trim() || 'Your Name',
        email: user.email || '',
      }

      const { error } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            full_name: next.fullName,
            email: user.email,
            date_of_birth: next.dateOfBirth || null,
            gender: next.gender,
            bio: next.bio,
          },
          { onConflict: 'id' }
        )

      if (error) throw error

      setProfile(next)
      setDraft(next)
      setEditing(false)
      showMessage('Profile information saved successfully.')
    } catch (error) {
      console.error('Error saving profile:', error)
      showMessage(error.message || 'Unable to save profile.')
    } finally {
      setSaving(false)
    }
  }

  // Save selected styles and colors to user_preferences.
  const persistPreferences = async (next) => {
    if (!user) return

    try {
      const nextExtras = {
        ...preferenceExtras,
        styles: next.styles,
      }

      await saveUserSettings('user_preferences', user.id, {
        preferred_style: next.styles.join(', '),
        preferred_colors: next.colors,
        other_preferences: nextExtras,
      })

      setPreferenceExtras(nextExtras)
      showMessage('Style preferences saved successfully.')
    } catch (error) {
      console.error('Error saving preferences:', error)
      showMessage(error.message || 'Unable to save preferences.')
      throw error
    }
  }

  const toggleStyle = async (style) => {
    if (!user) return

    const previous = preferences

    const next = {
      ...preferences,
      styles: preferences.styles.includes(style)
        ? preferences.styles.filter((value) => value !== style)
        : [...preferences.styles, style],
    }

    setPreferences(next)

    try {
      await persistPreferences(next)
    } catch {
      setPreferences(previous)
    }
  }

  const toggleColor = async (color) => {
    if (!user) return

    const previous = preferences

    const next = {
      ...preferences,
      colors: preferences.colors.includes(color)
        ? preferences.colors.filter((value) => value !== color)
        : [...preferences.colors, color],
    }

    setPreferences(next)

    try {
      await persistPreferences(next)
    } catch {
      setPreferences(previous)
    }
  }

  // Save notification settings to notification_settings.
  const toggleNotification = async (key) => {
    if (!user) return

    const previous = notifications

    const next = {
      ...notifications,
      [key]: !notifications[key],
    }

    setNotifications(next)

    const databaseValues = {
      plan_reminder: next.planReminders,
      outfit_reminder: next.outfitSuggestions,
      product_updates: next.productUpdates,
    }

    try {
      await saveUserSettings(
        'notification_settings',
        user.id,
        databaseValues
      )

      showMessage('Notification settings saved successfully.')
    } catch (error) {
      console.error('Error saving notifications:', error)
      setNotifications(previous)
      showMessage(error.message || 'Unable to save notification settings.')
    }
  }

  // Verify the current password, then update it through Supabase Auth.
  const handleChangePassword = async (event) => {
    event.preventDefault()

    if (!user?.email) {
      showMessage('Unable to identify your account. Please sign in again.')
      return
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      showMessage('Please complete all password fields.')
      return
    }

    if (newPassword.length < 8) {
      showMessage('New password must contain at least 8 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      showMessage('New password and confirmation do not match.')
      return
    }

    if (currentPassword === newPassword) {
      showMessage('Your new password must be different from the current password.')
      return
    }

    try {
      setPasswordSaving(true)
      setSavedMessage('')

      // Verify the existing password.
      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: user.email,
          password: currentPassword,
        })

      if (signInError) {
        throw new Error('Current password is incorrect.')
      }

      if (signInData.user?.id !== user.id) {
        throw new Error('Account verification failed. Please sign in again.')
      }

      // Update the password for the authenticated account.
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (updateError) throw updateError

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')

      showMessage('Your password has been changed successfully.')
    } catch (error) {
      console.error('Error changing password:', error)
      showMessage(error.message || 'Unable to change password. Please try again.')
    } finally {
      setPasswordSaving(false)
    }
  }

  const handleAvatar = (event) => {
    const file = event.target.files?.[0]

    if (!file || !user) return

    if (!file.type.startsWith('image/')) {
      showMessage('Please choose a valid image file.')
      event.target.value = ''
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      showMessage('Please choose an image smaller than 2 MB.')
      event.target.value = ''
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      const next = {
        ...profile,
        avatar: String(reader.result),
      }

      setProfile(next)
      setDraft(next)

      localStorage.setItem(
        `outfitifyProfile_${user.id}`,
        JSON.stringify({ avatar: next.avatar })
      )

      showMessage('Profile photo updated.')
    }

    reader.onerror = () => {
      showMessage('Unable to read the selected image.')
    }

    reader.readAsDataURL(file)
    event.target.value = ''
  }

  const tabs = [
    { id: 'personal', label: 'Personal Information', icon: UserRound },
    { id: 'preferences', label: 'Preferences', icon: Settings },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: ShieldCheck },
  ]

  if (loadingProfile) {
    return (
      <main className="profile-page">
        <div className="profile-container">
          <p>Loading your profile...</p>
        </div>
      </main>
    )
  }

  return (
    <div className="profile-page">
      <header className="outfit-navbar">
        <a href="/" className="outfit-brand">
          <img src={blackLogo} alt="Outfitify" />
        </a>

        <nav className="outfit-nav-links">
          <a href="/wardrobe">WARDROBE</a>
          <a href="/outfits">OUTFITS</a>
          <a href="/plans">PLANS</a>
          <a href="/insights">INSIGHT</a>
        </nav>

        <a
          className="outfit-profile-button profile-nav-active"
          href="/profile"
          aria-label="Profile"
        >
          <img src={goldprofileImage} alt="Profile" />
        </a>
      </header>

      <main className="profile-main">
        <div className="profile-decoration profile-decoration-one" />
        <div className="profile-decoration profile-decoration-two" />

        <div className="profile-container">
          <section className="profile-heading">
            <h1>
              My <span>Profile</span>
              <span className="profile-spark">✳</span>
            </h1>
            <p>Manage your account information and preferences.</p>
          </section>

          {savedMessage && (
            <div className="profile-toast" role="status">
              <Check size={15} />
              {savedMessage}
            </div>
          )}

          <div className="profile-layout">
            <aside className="profile-sidebar">
              <div className="profile-avatar-wrap">
                <div className="profile-avatar">
                  {profile.avatar ? (
                    <img src={profile.avatar} alt="Profile" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>

                <label
                  className="profile-avatar-edit"
                  title="Change profile photo"
                >
                  <Camera size={16} />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatar}
                  />
                </label>
              </div>

              <h2>{profile.fullName || 'Your Name'}</h2>

              <p className="profile-sidebar-email">
                {profile.email || 'Add your email address'}
              </p>

              <nav className="profile-side-nav" aria-label="Profile settings">
                {tabs.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    className={activeTab === id ? 'active' : ''}
                    onClick={() => {
                      setActiveTab(id)
                      setEditing(false)
                    }}
                  >
                    <Icon size={18} />
                    {label}
                  </button>
                ))}
              </nav>

              <div className="profile-sidebar-bottom">
                <a href="/signin" onClick={handleLogout}>
                  <LogOut size={18} />
                  Log Out
                </a>
              </div>
            </aside>

            <section className="profile-content">
              {activeTab === 'personal' && (
                <>
                  <article className="profile-panel personal-panel">
                    <div className="profile-panel-heading">
                      <div>
                        <span className="profile-panel-icon">
                          <UserRound size={20} />
                        </span>
                        <h2>Personal Information</h2>
                      </div>

                      <button
                        className="profile-edit-button"
                        type="button"
                        onClick={() => {
                          setDraft(profile)
                          setEditing(true)
                        }}
                      >
                        <Pencil size={14} />
                        Edit Profile
                      </button>
                    </div>

                    {editing ? (
                      <form
                        className="profile-edit-form"
                        onSubmit={saveProfile}
                      >
                        <label>
                          Full Name
                          <input
                            value={draft.fullName}
                            onChange={(event) =>
                              setDraft({
                                ...draft,
                                fullName: event.target.value,
                              })
                            }
                            placeholder="Enter your name"
                          />
                        </label>

                        <label>
                          Email Address
                          <input
                            type="email"
                            value={user?.email || ''}
                            disabled
                          />
                        </label>

                        <label>
                          Date of Birth
                          <input
                            type="date"
                            value={draft.dateOfBirth}
                            onChange={(event) =>
                              setDraft({
                                ...draft,
                                dateOfBirth: event.target.value,
                              })
                            }
                          />
                        </label>

                        <label>
                          Gender
                          <select
                            value={draft.gender}
                            onChange={(event) =>
                              setDraft({
                                ...draft,
                                gender: event.target.value,
                              })
                            }
                          >
                            <option>Prefer not to say</option>
                            <option>Female</option>
                            <option>Male</option>
                          </select>
                        </label>

                        <label className="profile-bio-field">
                          Bio
                          <textarea
                            rows="2"
                            value={draft.bio}
                            onChange={(event) =>
                              setDraft({
                                ...draft,
                                bio: event.target.value,
                              })
                            }
                            placeholder="Write a short bio..."
                          />
                        </label>

                        <div className="profile-form-actions">
                          <button
                            type="button"
                            className="profile-cancel-button"
                            onClick={() => setEditing(false)}
                          >
                            <X size={15} />
                            Cancel
                          </button>

                          <button
                            type="submit"
                            className="profile-save-button"
                            disabled={saving}
                          >
                            <Save size={15} />
                            {saving ? 'Saving...' : 'Save Changes'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="profile-info-grid">
                          <div>
                            <small>Full Name</small>
                            <strong>{profile.fullName || '—'}</strong>
                          </div>

                          <div>
                            <small>Email Address</small>
                            <strong>{profile.email || '—'}</strong>
                          </div>

                          <div>
                            <small>Date of Birth</small>
                            <strong>
                              {profile.dateOfBirth
                                ? new Date(
                                    `${profile.dateOfBirth}T00:00:00`
                                  ).toLocaleDateString('en-US', {
                                    month: 'long',
                                    day: 'numeric',
                                    year: 'numeric',
                                  })
                                : '—'}
                            </strong>
                          </div>

                          <div>
                            <small>Gender</small>
                            <strong>{profile.gender || '—'}</strong>
                          </div>
                        </div>

                        <div className="profile-bio">
                          <small>Bio</small>
                          <p>
                            {profile.bio || 'Tell us a little about yourself.'}
                            {' '}
                            <Heart size={14} />
                          </p>
                        </div>
                      </>
                    )}
                  </article>

                  <article className="profile-panel preference-summary">
                    <div className="profile-panel-heading">
                      <div>
                        <span className="profile-panel-icon hanger-icon">
                          <Shirt size={22} />
                        </span>
                        <h2>Your Style Preferences</h2>
                      </div>

                      <button
                        className="profile-text-link"
                        type="button"
                        onClick={() => setActiveTab('preferences')}
                      >
                        Edit Preferences
                      </button>
                    </div>

                    <div className="profile-preference-preview">
                      <div>
                        <small>Favorite Styles</small>
                        <div className="profile-chips">
                          {preferences.styles.length
                            ? preferences.styles.map((style) => (
                                <span key={style}>{style}</span>
                              ))
                            : <em>No styles selected</em>}
                        </div>
                      </div>

                      <div className="profile-color-preview">
                        <small>Favorite Colors</small>
                        <div className="profile-color-dots">
                          {preferences.colors.map((color) => (
                            <span
                              key={color}
                              style={{ background: color }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </article>

                  <article className="profile-panel notification-summary">
                    <div className="profile-panel-heading">
                      <div>
                        <span className="profile-panel-icon">
                          <Bell size={21} />
                        </span>
                        <h2>Notification Settings</h2>
                      </div>
                    </div>

                    <p className="profile-panel-description">
                      Choose what kind of updates you’d like to receive.
                    </p>

                    <NotificationRow
                      icon={Bell}
                      title="Plan Reminders"
                      description="Get notified about your upcoming outfits"
                      checked={notifications.planReminders}
                      onChange={() => toggleNotification('planReminders')}
                    />

                    <NotificationRow
                      icon={Shirt}
                      title="New Outfit Suggestions"
                      description="Discover outfit ideas based on your wardrobe"
                      checked={notifications.outfitSuggestions}
                      onChange={() => toggleNotification('outfitSuggestions')}
                    />
                  </article>
                </>
              )}

              {activeTab === 'preferences' && (
                <article className="profile-panel settings-panel">
                  <div className="profile-panel-heading">
                    <div>
                      <span className="profile-panel-icon">
                        <Settings size={20} />
                      </span>
                      <h2>Your Style Preferences</h2>
                    </div>
                  </div>

                  <p className="profile-panel-description">
                    Choose the styles and colors that best describe your taste.
                  </p>

                  <h3>Favorite Styles</h3>
                  <div className="profile-choice-chips">
                    {styleOptions.map((style) => (
                      <button
                        type="button"
                        key={style}
                        className={
                          preferences.styles.includes(style) ? 'selected' : ''
                        }
                        onClick={() => toggleStyle(style)}
                      >
                        {preferences.styles.includes(style) && (
                          <Check size={12} />
                        )}
                        {style}
                      </button>
                    ))}
                  </div>

                  <h3>Favorite Colors</h3>
                  <div className="profile-choice-colors">
                    {colorOptions.map((color) => (
                      <button
                        type="button"
                        key={color}
                        aria-label={`Select color ${color}`}
                        aria-pressed={preferences.colors.includes(color)}
                        className={
                          preferences.colors.includes(color) ? 'selected' : ''
                        }
                        style={{ background: color }}
                        onClick={() => toggleColor(color)}
                      >
                        {preferences.colors.includes(color) && (
                          <Check size={17} />
                        )}
                      </button>
                    ))}
                  </div>
                </article>
              )}

              {activeTab === 'notifications' && (
                <article className="profile-panel settings-panel">
                  <div className="profile-panel-heading">
                    <div>
                      <span className="profile-panel-icon">
                        <Bell size={20} />
                      </span>
                      <h2>Notification Settings</h2>
                    </div>
                  </div>

                  <p className="profile-panel-description">
                    Manage the updates you want to see in Outfitify.
                  </p>

                  <NotificationRow
                    icon={Bell}
                    title="Plan Reminders"
                    description="Get notified about your upcoming outfit plans."
                    checked={notifications.planReminders}
                    onChange={() => toggleNotification('planReminders')}
                  />

                  <NotificationRow
                    icon={Shirt}
                    title="New Outfit Suggestions"
                    description="Discover outfit ideas based on your wardrobe."
                    checked={notifications.outfitSuggestions}
                    onChange={() => toggleNotification('outfitSuggestions')}
                  />

                  <NotificationRow
                    icon={Heart}
                    title="Product and Feature Updates"
                    description="Receive occasional news about Outfitify."
                    checked={notifications.productUpdates}
                    onChange={() => toggleNotification('productUpdates')}
                  />

                  <p className="profile-footnote">
                    Your notification preferences are saved to your Outfitify
                    account. Actual email or push delivery requires a
                    notification service.
                  </p>
                </article>
              )}

              {activeTab === 'security' && (
                <article className="profile-panel settings-panel">
                  <div className="profile-panel-heading">
                    <div>
                      <span className="profile-panel-icon">
                        <ShieldCheck size={20} />
                      </span>
                      <h2>Security</h2>
                    </div>
                  </div>

                  <div className="profile-security-note">
                    <LockKeyhole size={22} />
                    <div>
                      <strong>Account security</strong>
                      <p>
                        Your account is secured using Supabase Authentication.
                        Your password is managed securely by Supabase and is
                        not stored in your profile.
                      </p>
                    </div>
                  </div>

                  <div className="profile-password-section">
                    <h3>Change Password</h3>
                    <p className="profile-panel-description">
                      Enter your current password and choose a new password
                      for your account.
                    </p>

                    <form
                      className="profile-edit-form profile-password-form"
                      onSubmit={handleChangePassword}
                    >
                      <label>
                        Current Password
                        <input
                          type="password"
                          value={currentPassword}
                          onChange={(event) =>
                            setCurrentPassword(event.target.value)
                          }
                          placeholder="Enter your current password"
                          autoComplete="current-password"
                          required
                        />
                      </label>

                      <label>
                        New Password
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(event) =>
                            setNewPassword(event.target.value)
                          }
                          placeholder="Enter your new password"
                          autoComplete="new-password"
                          minLength={8}
                          required
                        />
                        <small className="profile-password-hint">
                          Use at least 8 characters.
                        </small>
                      </label>

                      <label>
                        Confirm New Password
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(event) =>
                            setConfirmPassword(event.target.value)
                          }
                          placeholder="Re-enter your new password"
                          autoComplete="new-password"
                          minLength={8}
                          required
                        />
                      </label>

                      <div className="profile-form-actions">
                        <button
                          type="button"
                          className="profile-cancel-button"
                          onClick={() => {
                            setCurrentPassword('')
                            setNewPassword('')
                            setConfirmPassword('')
                          }}
                          disabled={passwordSaving}
                        >
                          <X size={15} />
                          Clear
                        </button>

                        <button
                          type="submit"
                          className="profile-save-button"
                          disabled={passwordSaving}
                        >
                          <LockKeyhole size={15} />
                          {passwordSaving ? 'Updating...' : 'Update Password'}
                        </button>
                      </div>
                    </form>
                  </div>

                  <p className="profile-footnote">
                    Your password is updated securely through Supabase
                    Authentication. It is never stored in your profile table.
                  </p>
                </article>
              )}
            </section>
          </div>
        </div>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-column">
            <h3>QUICK LINKS</h3>
            <a href="/">Home</a>
            <a href="/wardrobe">Wardrobe</a>
            <a href="/outfits">Outfits</a>
            <a href="/plans">Plans</a>
            <a href="/insights">Insights</a>
          </div>

          <div className="footer-column">
            <h3>ACCOUNT</h3>
            <a href="/profile">Profile</a>
            <a href="/signin" onClick={handleLogout}>Log Out</a>
          </div>

          <div className="footer-column">
            <h3>INFORMATION</h3>
            <a href="/about">About Outfitify</a>
            <a href="/privacy">Privacy Policy</a>
          </div>

          <div className="footer-brand">
            <img src={footerLogo} alt="Outfitify Logo" />
            <p>Your wardrobe. Your style. Your way.</p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2026 Outfitify. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}

function NotificationRow({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
}) {
  return (
    <div className="profile-notification-row">
      <span className="profile-notification-icon">
        <Icon size={20} />
      </span>

      <div className="profile-notification-copy">
        <strong>{title}</strong>
        <small>{description}</small>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        className={`profile-switch ${checked ? 'on' : ''}`}
        onClick={onChange}
      >
        <span />
      </button>
    </div>
  )
}

export default ProfilePage
