import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, CalendarDays, ChevronLeft, ChevronRight,
  Search, Sparkles, Shirt, Check, X,
} from 'lucide-react'
import { supabase } from './supabaseClient'
import './AddPlanPage.css'
import blackLogo from './assets/logoblack_outfitify.png'
import blackprofileImage from './assets/profileblack_image.png'
import footerLogo from './assets/footer_logo.png'

const categories = ['All', 'Casual', 'Work', 'Date', 'Sport', 'Others']

const dateToKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const parseDate = (value) => {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number)
    return new Date(year, month - 1, day)
  }
  return new Date()
}

const getCategory = (occasion) => {
  if (!occasion) return 'Others'

  const value = String(occasion).toLowerCase()

  if (value.includes('casual') || value.includes('everyday')) return 'Casual'
  if (value.includes('work') || value.includes('office') || value.includes('formal')) return 'Work'
  if (value.includes('date') || value.includes('party')) return 'Date'
  if (value.includes('sport') || value.includes('gym')) return 'Sport'

  return 'Others'
}

function AddPlanPage() {
  const params = new URLSearchParams(window.location.search)
  const initialDate = parseDate(params.get('date'))

  const [visibleMonth, setVisibleMonth] = useState(
    new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  )
  const [selectedDate, setSelectedDate] = useState(dateToKey(initialDate))
  const [selectedOutfit, setSelectedOutfit] = useState('')
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
  const [outfits, setOutfits] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true

    const loadOutfits = async () => {
      setLoading(true)
      setMessage('')

      try {
        const { data: { user }, error: userError } =
          await supabase.auth.getUser()

        if (userError) throw userError
        if (!user) {
          window.location.href = '/signin'
          return
        }

        const { data: outfitData, error: outfitError } = await supabase
          .from('outfits')
          .select('id, name, occasion, image_url, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        if (outfitError) throw outfitError

        const outfitIds = (outfitData || []).map((item) => item.id)

        let outfitItems = []
        let wardrobeItems = []

        if (outfitIds.length > 0) {
          const { data: relationData, error: relationError } = await supabase
            .from('outfit_items')
            .select('outfit_id, wardrobe_item_id')
            .in('outfit_id', outfitIds)

          if (relationError) throw relationError

          outfitItems = relationData || []

          const wardrobeIds = [
            ...new Set(outfitItems.map((item) => item.wardrobe_item_id)),
          ]

          if (wardrobeIds.length > 0) {
            const { data: wardrobeData, error: wardrobeError } = await supabase
              .from('wardrobe_items')
              .select('id, image_url')
              .in('id', wardrobeIds)
              .eq('user_id', user.id)

            if (wardrobeError) throw wardrobeError
            wardrobeItems = wardrobeData || []
          }
        }

        const mappedOutfits = (outfitData || []).map((outfit) => {
          const relations = outfitItems.filter(
            (item) => item.outfit_id === outfit.id
          )

          const images = relations
            .map((relation) =>
              wardrobeItems.find(
                (item) => item.id === relation.wardrobe_item_id
              )?.image_url
            )
            .filter(Boolean)

          if (outfit.image_url && images.length === 0) {
            images.push(outfit.image_url)
          }

          return {
            ...outfit,
            category: getCategory(outfit.occasion),
            images: images.slice(0, 3),
          }
        })

        if (active) setOutfits(mappedOutfits)
      } catch (error) {
        console.error('Load outfits error:', error)
        if (active) {
          setMessage(error.message || 'Unable to load your outfits.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadOutfits()

    return () => {
      active = false
    }
  }, [])

  const filteredOutfits = useMemo(() => {
    return outfits.filter((outfit) => {
      const name = String(outfit.name || '').toLowerCase()
      const matchesSearch = name.includes(search.toLowerCase())
      const matchesCategory =
        category === 'All' || outfit.category === category

      return matchesSearch && matchesCategory
    })
  }, [outfits, search, category])

  const days = useMemo(() => {
    const year = visibleMonth.getFullYear()
    const month = visibleMonth.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const totalDays = new Date(year, month + 1, 0).getDate()
    const previousMonthDays = new Date(year, month, 0).getDate()
    const cells = []

    for (let index = 0; index < 42; index += 1) {
      const dayNumber = index - firstDay + 1
      let date
      let outside = false

      if (dayNumber < 1) {
        date = new Date(year, month - 1, previousMonthDays + dayNumber)
        outside = true
      } else if (dayNumber > totalDays) {
        date = new Date(year, month + 1, dayNumber - totalDays)
        outside = true
      } else {
        date = new Date(year, month, dayNumber)
      }

      cells.push({
        key: dateToKey(date),
        number: date.getDate(),
        outside,
      })
    }

    return cells
  }, [visibleMonth])

  const savePlan = async (event) => {
    event.preventDefault()

    if (!selectedDate || !selectedOutfit) {
      setMessage('Please select a date and an outfit.')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please sign in again.')

      const { error } = await supabase
        .from('plans')
        .insert({
          user_id: user.id,
          outfit_id: selectedOutfit,
          plan_date: selectedDate,
        })

      if (error) throw error

      window.location.href = '/plans'
    } catch (error) {
      console.error('Save plan error:', error)
      setMessage(error.message || 'Unable to save this plan.')
      setSaving(false)
    }
  }

  const clearForm = () => {
    setSelectedDate('')
    setSelectedOutfit('')
    setMessage('')
  }

  const monthLabel = visibleMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="add-plan-page">
      <header className="outfit-navbar">
        <a href="/" className="outfit-brand">
          <img src={blackLogo} alt="Outfitify" />
        </a>

        <nav className="outfit-nav-links">
          <a href="/wardrobe">WARDROBE</a>
          <a href="/outfits">OUTFITS</a>
          <a href="/plans" className="active">PLANS</a>
          <a href="/insights">INSIGHT</a>
        </nav>

        <a className="outfit-profile-button" href="/profile" aria-label="Profile">
          <img src={blackprofileImage} alt="Profile" />
        </a>
      </header>

      <main className="add-plan-main">
        <div className="add-plan-decoration add-plan-decoration-one" />
        <div className="add-plan-decoration add-plan-decoration-two" />

        <div className="add-plan-container">
          <a className="add-plan-back" href="/plans">
            <ArrowLeft size={16} /> Back to Planner
          </a>

          <section className="add-plan-heading">
            <h1>
              Add <span>Plan</span>
              <Sparkles size={27} />
            </h1>
            <p>Choose a date and outfit for your plan.</p>
          </section>

          <form onSubmit={savePlan}>
            <div className="add-plan-layout">
              <section className="add-plan-panel add-plan-calendar-panel">
                <div className="add-plan-panel-heading">
                  <CalendarDays size={20} />
                  <h2>Select Date</h2>
                </div>

                <div className="add-plan-month-nav">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() =>
                      setVisibleMonth(
                        new Date(
                          visibleMonth.getFullYear(),
                          visibleMonth.getMonth() - 1,
                          1
                        )
                      )
                    }
                  >
                    <ChevronLeft size={19} />
                  </button>

                  <strong>{monthLabel}</strong>

                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() =>
                      setVisibleMonth(
                        new Date(
                          visibleMonth.getFullYear(),
                          visibleMonth.getMonth() + 1,
                          1
                        )
                      )
                    }
                  >
                    <ChevronRight size={19} />
                  </button>
                </div>

                <div className="add-plan-calendar-grid">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
                    (day) => (
                      <span className="add-plan-weekday" key={day}>
                        {day}
                      </span>
                    )
                  )}

                  {days.map((day) => (
                    <button
                      type="button"
                      key={day.key}
                      className={`add-plan-day ${day.outside ? 'outside' : ''} ${selectedDate === day.key ? 'selected' : ''}`}
                      onClick={() => {
                        setSelectedDate(day.key)
                        setMessage('')
                      }}
                    >
                      {day.number}
                    </button>
                  ))}
                </div>

                <p className="add-plan-selected-date">
                  {selectedDate
                    ? `Selected: ${new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}`
                    : 'Select a date to continue'}
                </p>
              </section>

              <section className="add-plan-panel add-plan-outfits-panel">
                <div className="add-plan-outfits-topline">
                  <div className="add-plan-panel-heading">
                    <Shirt size={21} />
                    <h2>Select Outfit</h2>
                  </div>

                  <label className="add-plan-search">
                    <Search size={16} />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search outfits..."
                    />
                  </label>
                </div>

                <div
                  className="add-plan-categories"
                  role="tablist"
                  aria-label="Outfit categories"
                >
                  {categories.map((item) => (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={category === item}
                      className={category === item ? 'active' : ''}
                      key={item}
                      onClick={() => setCategory(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                <div className="add-plan-outfit-grid">
                  {loading ? (
                    <p className="add-plan-empty">Loading your outfits...</p>
                  ) : (
                    filteredOutfits.map((outfit) => {
                      const isSelected =
                        String(selectedOutfit) === String(outfit.id)

                      return (
                        <button
                          type="button"
                          key={outfit.id}
                          className={`add-plan-outfit-card ${isSelected ? 'selected' : ''}`}
                          onClick={() => {
                            setSelectedOutfit(outfit.id)
                            setMessage('')
                          }}
                        >
                          <span className="add-plan-outfit-visual">
                            {outfit.images.length > 0 ? (
                              outfit.images.map((image, index) => (
                                <img
                                  key={`${outfit.id}-${index}`}
                                  src={image}
                                  alt=""
                                />
                              ))
                            ) : (
                              <span className="add-plan-outfit-emojis">
                                <span>👚</span>
                                <span>👖</span>
                                <span>👜</span>
                              </span>
                            )}

                            {isSelected && (
                              <span className="add-plan-selected-check">
                                <Check size={15} />
                              </span>
                            )}
                          </span>

                          <span className="add-plan-outfit-name">
                            {outfit.name}
                          </span>

                          <span className="add-plan-outfit-category">
                            {outfit.occasion || 'Everyday'}
                          </span>
                        </button>
                      )
                    })
                  )}

                  {!loading && filteredOutfits.length === 0 && (
                    <p className="add-plan-empty">
                      No outfits found. Add an outfit to your wardrobe first.
                    </p>
                  )}
                </div>
              </section>
            </div>

            <div className="add-plan-feedback" aria-live="polite">
              {message}
            </div>

            <div className="add-plan-actions">
              <button
                type="button"
                className="add-plan-clear"
                onClick={clearForm}
                disabled={saving}
              >
                <X size={16} /> Clear
              </button>

              <button
                type="submit"
                className="add-plan-save"
                disabled={!selectedDate || !selectedOutfit || saving || loading}
              >
                {saving ? 'Saving...' : 'Save Plan'}
              </button>
            </div>
          </form>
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
            <a href="/signin">Login</a>
            <a href="/signup">Sign Up</a>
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

export default AddPlanPage
