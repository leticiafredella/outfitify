import { useEffect, useMemo, useState } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import {
  Plus, ChevronLeft, ChevronRight, Sparkles,
  X, CalendarDays, Trash2,
} from 'lucide-react'
import { supabase } from './supabaseClient'
import './PlannerPage.css'
import './fullcalendar-outfitify.css'
import blackLogo from './assets/logoblack_outfitify.png'
import blackprofileImage from './assets/profileblack_image.png'
import footerLogo from './assets/footer_logo.png'

const toLocalDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

function PlannerPage() {
  const [outfits, setOutfits] = useState([])
  const [plans, setPlans] = useState([])
  const [selectedDate, setSelectedDate] = useState(toLocalDate(new Date()))
  const [selectedOutfit, setSelectedOutfit] = useState('')
  const [editingPlan, setEditingPlan] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [calendarTitle, setCalendarTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true

    const loadPlannerData = async () => {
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

        // Load outfits belonging to the current user.
        const { data: outfitData, error: outfitError } = await supabase
          .from('outfits')
          .select('id, name, occasion, image_url')
          .eq('user_id', user.id)

        if (outfitError) throw outfitError

        // Load plans belonging to the current user.
        const { data: planData, error: planError } = await supabase
          .from('plans')
          .select('*')
          .eq('user_id', user.id)
          .order('plan_date', { ascending: true })

        if (planError) throw planError

        const outfitIds = (outfitData || []).map((item) => item.id)

        let outfitItems = []
        let wardrobeItems = []

        if (outfitIds.length > 0) {
          const { data: relationData, error: relationError } =
            await supabase
              .from('outfit_items')
              .select('outfit_id, wardrobe_item_id')
              .in('outfit_id', outfitIds)

          if (relationError) throw relationError

          outfitItems = relationData || []

          const wardrobeIds = [
            ...new Set(
              outfitItems.map((item) => item.wardrobe_item_id)
            ),
          ]

          if (wardrobeIds.length > 0) {
            const { data: wardrobeData, error: wardrobeError } =
              await supabase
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
            images: images.slice(0, 4),
          }
        })

        const mappedPlans = (planData || []).map((plan) => {
          const outfit = mappedOutfits.find(
            (item) => item.id === plan.outfit_id
          )

          return {
            ...plan,
            date: plan.plan_date,
            outfitId: plan.outfit_id || '',
            outfitName: outfit?.name || 'Outfit unavailable',
            outfitImages: outfit?.images || [],
            outfitImage: outfit?.images?.[0] || null,
            color: '#f5edda',
          }
        })

        if (active) {
          setOutfits(mappedOutfits)
          setPlans(mappedPlans)
        }
      } catch (error) {
        console.error('Load planner error:', error)

        if (active) {
          setMessage(error.message || 'Unable to load planner data.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPlannerData()

    return () => {
      active = false
    }
  }, [])

  const events = useMemo(
    () =>
      plans.map((plan) => ({
        id: String(plan.id),
        title: plan.outfitName,
        start: plan.plan_date,
        allDay: true,
        backgroundColor: '#f5edda',
        borderColor: 'transparent',
        textColor: '#28233f',
        extendedProps: { plan },
      })),
    [plans]
  )

  const openAdd = (date = toLocalDate(new Date())) => {
    window.location.href = `/add-plan?date=${date}`
  }

  const openEdit = (plan) => {
    setSelectedDate(plan.plan_date)
    setSelectedOutfit(String(plan.outfit_id || ''))
    setEditingPlan(plan)
    setMessage('')
    setModalOpen(true)
  }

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

      if (editingPlan) {
        const { data, error } = await supabase
          .from('plans')
          .update({
            plan_date: selectedDate,
            outfit_id: selectedOutfit,
          })
          .eq('id', editingPlan.id)
          .eq('user_id', user.id)
          .select()
          .single()

        if (error) throw error

        const selectedOutfitData = outfits.find(
          (item) => item.id === data.outfit_id
        )

        setPlans((current) =>
          current.map((plan) =>
            plan.id === editingPlan.id
              ? {
                  ...plan,
                  ...data,
                  date: data.plan_date,
                  outfitId: data.outfit_id,
                  outfitName:
                    selectedOutfitData?.name || 'Outfit unavailable',
                  outfitImages: selectedOutfitData?.images || [],
                  outfitImage:
                    selectedOutfitData?.images?.[0] || null,
                }
              : plan
          )
        )
      } else {
        const { data, error } = await supabase
          .from('plans')
          .insert({
            user_id: user.id,
            outfit_id: selectedOutfit,
            plan_date: selectedDate,
          })
          .select()
          .single()

        if (error) throw error

        const selectedOutfitData = outfits.find(
          (item) => item.id === data.outfit_id
        )

        setPlans((current) => [
          ...current,
          {
            ...data,
            date: data.plan_date,
            outfitId: data.outfit_id,
            outfitName:
              selectedOutfitData?.name || 'Outfit unavailable',
            outfitImages: selectedOutfitData?.images || [],
            outfitImage:
              selectedOutfitData?.images?.[0] || null,
            color: '#f5edda',
          },
        ])
      }

      setModalOpen(false)
      setEditingPlan(null)
    } catch (error) {
      console.error('Save planner error:', error)
      setMessage(error.message || 'Unable to save this plan.')
    } finally {
      setSaving(false)
    }
  }

  const handleEventClick = (info) => {
    openEdit(info.event.extendedProps.plan)
  }

  const deletePlan = async () => {
    if (!editingPlan) return

    setSaving(true)
    setMessage('')

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please sign in again.')

      const { data, error } = await supabase
        .from('plans')
        .delete()
        .eq('id', editingPlan.id)
        .eq('user_id', user.id)
        .select('id')
        .single()

      if (error) throw error

      if (!data) {
        throw new Error('Plan could not be deleted.')
      }

      setPlans((current) =>
        current.filter((item) => item.id !== editingPlan.id)
      )

      setModalOpen(false)
      setEditingPlan(null)
    } catch (error) {
      console.error('Delete plan error:', error)
      setMessage(error.message || 'Unable to delete this plan.')
    } finally {
      setSaving(false)
    }
  }

  const changeMonth = (direction) => {
    const api = window.outfitifyCalendar

    if (api) {
      direction < 0 ? api.prev() : api.next()
    }
  }

  return (
    <div className="planner-page">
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

        <a
          className="outfit-profile-button"
          href="/profile"
          aria-label="Profile"
        >
          <img src={blackprofileImage} alt="Profile" />
        </a>
      </header>

      <main className="planner-main">
        <div className="planner-decoration planner-decoration-one" />
        <div className="planner-decoration planner-decoration-two" />

        <div className="planner-container">
          <section className="planner-heading">
            <h1>
              Outfit <span>Planner</span>
              <Sparkles size={27} className="planner-spark" />
            </h1>
            <p>Plan your outfits for the week ahead.</p>
          </section>

          <div className="planner-toolbar">
            <div className="planner-month-control">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
              >
                <ChevronLeft size={18} />
              </button>

              <strong>{calendarTitle}</strong>

              <button
                type="button"
                onClick={() => changeMonth(1)}
                aria-label="Next month"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <button
              className="planner-add-button"
              type="button"
              onClick={() => openAdd()}
            >
              <span>Add Plan</span>
              <Plus size={17} />
            </button>
          </div>

          {message && !modalOpen && (
            <p className="planner-hint">{message}</p>
          )}

          <section className="planner-calendar-wrap">
            {loading ? (
              <p className="planner-hint">Loading your planner...</p>
            ) : (
              <FullCalendar
                plugins={[dayGridPlugin, interactionPlugin]}
                initialView="dayGridMonth"
                headerToolbar={false}
                events={events}
                height="auto"
                fixedWeekCount={false}
                dayMaxEvents={3}
                dateClick={(info) => openAdd(info.dateStr)}
                eventClick={handleEventClick}
                datesSet={(info) => {
                  setCalendarTitle(info.view.title)
                  window.outfitifyCalendar = info.view.calendar
                }}
                eventContent={(arg) => {
                  const plan = arg.event.extendedProps.plan
                  const images = plan.outfitImages?.length
                    ? plan.outfitImages
                    : plan.outfitImage
                      ? [plan.outfitImage]
                      : []

                  return (
                    <div className="planner-event-content">
                      <span className="planner-event-images">
                        {images.length ? (
                          images.slice(0, 3).map((src, index) => (
                            <img
                              key={`${plan.id}-${index}`}
                              className="planner-event-image"
                              src={src}
                              alt=""
                            />
                          ))
                        ) : (
                          <span className="planner-event-thumb">👚</span>
                        )}
                      </span>

                      <span className="planner-event-name">
                        {arg.event.title}
                      </span>

                      <ChevronRight size={13} />
                    </div>
                  )
                }}
              />
            )}
          </section>

          <p className="planner-hint">
            <CalendarDays size={14} />
            Select a date to create a plan. Select an existing plan to edit or delete it.
          </p>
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

      {modalOpen && (
        <div
          className="planner-modal-backdrop"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              setModalOpen(false)
              setEditingPlan(null)
              setMessage('')
            }
          }}
        >
          <form className="planner-modal" onSubmit={savePlan}>
            <div className="planner-modal-heading">
              <div>
                <span className="planner-modal-icon">
                  <CalendarDays size={18} />
                </span>
                <h2>{editingPlan ? 'Edit Plan' : 'Add Plan'}</h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  setModalOpen(false)
                  setEditingPlan(null)
                  setMessage('')
                }}
                aria-label="Close"
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <label>
              Choose date
              <input
                type="date"
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
                required
              />
            </label>

            <label>
              Choose outfit
              <select
                value={selectedOutfit}
                onChange={(event) => setSelectedOutfit(event.target.value)}
                required
              >
                <option value="">Select an outfit</option>
                {outfits.map((outfit) => (
                  <option key={outfit.id} value={outfit.id}>
                    {outfit.name}
                  </option>
                ))}
              </select>
            </label>

            {message && (
              <p className="planner-hint" role="alert">
                {message}
              </p>
            )}

            <div className="planner-modal-actions">
              {editingPlan && (
                <button
                  type="button"
                  className="planner-delete"
                  onClick={deletePlan}
                  disabled={saving}
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              )}

              <button
                type="button"
                className="planner-cancel"
                onClick={() => {
                  setModalOpen(false)
                  setEditingPlan(null)
                  setMessage('')
                }}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="planner-save"
                disabled={saving || !selectedDate || !selectedOutfit}
              >
                {saving
                  ? 'Saving...'
                  : editingPlan
                    ? 'Update Plan'
                    : 'Save Plan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default PlannerPage
