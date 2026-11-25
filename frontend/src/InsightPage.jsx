import { useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  CalendarDays,
  Shirt,
  Star,
  ArrowRight,
  ChevronDown,
  Sparkles,
  PieChart,
} from 'lucide-react'

import './InsightPage.css'
import { supabase } from './supabaseClient'

import blackLogo from './assets/logoblack_outfitify.png'
import blackprofileImage from './assets/profileblack_image.png'
import footerLogo from './assets/footer_logo.png'

const categoryColors = [
  '#8fa9df',
  '#d8b9e8',
  '#f4ad83',
  '#ffe18b',
  '#a8cf8d',
  '#c5c1dc',
  '#d9c7a4',
]

const categoryLabels = [
  'Tops',
  'Bottoms',
  'Dresses',
  'Outerwear',
  'Accessories',
  'Shoes',
  'Other',
]

const usageBarColors = [
  '#967018',
  '#b58d2c',
  '#d6b66e',
  '#f0d99e',
  '#f7e8c4',
]

function InsightPage() {
  const [range, setRange] = useState('3')

  const [items, setItems] = useState([])
  const [outfits, setOutfits] = useState([])
  const [plans, setPlans] = useState([])
  const [outfitItems, setOutfitItems] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // ========================================
  // LOAD DATA FROM SUPABASE
  // ========================================

  useEffect(() => {
    let active = true

    const loadInsightData = async () => {
      try {
        setLoading(true)
        setError('')

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser()

        if (authError) throw authError

        if (!user) {
          throw new Error('Please sign in to view your insights.')
        }

        // Get wardrobe items
        const { data: wardrobeData, error: wardrobeError } =
          await supabase
            .from('wardrobe_items')
            .select('id, name, category, created_at')
            .eq('user_id', user.id)

        if (wardrobeError) throw wardrobeError

        // Get outfits
        const { data: outfitData, error: outfitError } =
          await supabase
            .from('outfits')
            .select('id, name')
            .eq('user_id', user.id)

        if (outfitError) throw outfitError

        // Get plans
        const { data: planData, error: planError } =
          await supabase
            .from('plans')
            .select('id, outfit_id, plan_date')
            .eq('user_id', user.id)

        if (planError) throw planError

        // Get outfit items
        let outfitItemData = []

        const outfitIds = (outfitData || []).map(
          (outfit) => outfit.id
        )

        if (outfitIds.length > 0) {
          const {
            data,
            error: outfitItemsError,
          } = await supabase
            .from('outfit_items')
            .select('outfit_id, wardrobe_item_id')
            .in('outfit_id', outfitIds)

          if (outfitItemsError) throw outfitItemsError

          outfitItemData = data || []
        }

        if (!active) return

        setItems(wardrobeData || [])
        setOutfits(outfitData || [])
        setPlans(planData || [])
        setOutfitItems(outfitItemData)
      } catch (err) {
        console.error('Insight loading error:', err)

        if (active) {
          setError(
            err.message || 'Unable to load insight data.'
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadInsightData()

    return () => {
      active = false
    }
  }, [])

  // ========================================
  // DATE RANGE
  // ========================================

  const cutoffDate = useMemo(() => {
    const date = new Date()
    date.setMonth(date.getMonth() - Number(range))
    return date
  }, [range])

  const periodPlans = useMemo(() => {
    const now = new Date()

    return plans.filter((plan) => {
      if (!plan.plan_date) return false

      const date = new Date(`${plan.plan_date}T00:00:00`)

      return (
        !Number.isNaN(date.getTime()) &&
        date >= cutoffDate &&
        date <= now
      )
    })
  }, [plans, cutoffDate])

  // ========================================
  // MOST USED CLOTHING ITEMS
  // ========================================

  const mostUsedItems = useMemo(() => {
    const counts = new Map()

    periodPlans.forEach((plan) => {
      if (!plan.outfit_id) return

      const matchingItems = outfitItems.filter(
        (entry) =>
          String(entry.outfit_id) === String(plan.outfit_id)
      )

      matchingItems.forEach((entry) => {
        const item = items.find(
          (wardrobeItem) =>
            String(wardrobeItem.id) ===
            String(entry.wardrobe_item_id)
        )

        if (!item) return

        const id = String(item.id)
        const existing = counts.get(id)

        counts.set(id, {
          id,
          name: item.name,
          category: item.category,
          count: (existing?.count || 0) + 1,
        })
      })
    })

    return [...counts.values()].sort(
      (a, b) => b.count - a.count
    )
  }, [periodPlans, outfitItems, items])

  // ========================================
  // CATEGORY DISTRIBUTION
  // ========================================

  const categoryUsage = useMemo(() => {
    const counts = categoryLabels.map((label) => ({
      name: label,
      value: 0,
    }))

    items.forEach((item) => {
      const category = categoryLabels.includes(item.category)
        ? item.category
        : 'Other'

      const target = counts.find(
        (entry) => entry.name === category
      )

      if (target) {
        target.value += 1
      }
    })

    return counts.filter((entry) => entry.value > 0)
  }, [items])

  const totalCategoryItems = categoryUsage.reduce(
    (sum, entry) => sum + entry.value,
    0
  )

  const donutGradient = useMemo(() => {
    if (!totalCategoryItems) {
      return '#eee9df 0% 100%'
    }

    let current = 0

    return categoryUsage
      .map((entry) => {
        const start = current

        current +=
          (entry.value / totalCategoryItems) * 100

        const color =
          categoryColors[categoryLabels.indexOf(entry.name)]

        return `${color} ${start}% ${current}%`
      })
      .join(', ')
  }, [categoryUsage, totalCategoryItems])

  // ========================================
  // SUMMARY STATISTICS
  // ========================================

  const mostPlanned = mostUsedItems[0]

  const maxUsage = Math.max(
    1,
    ...mostUsedItems.map((entry) => entry.count)
  )

  const addedItemsCount = items.filter((item) => {
    if (!item.created_at) return false

    return new Date(item.created_at) >= cutoffDate
  }).length

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="insight-page">

      {/* NAVBAR */}
      <header className="outfit-navbar">
        <a href="/" className="outfit-brand">
          <img src={blackLogo} alt="Outfitify" />
        </a>

        <nav className="outfit-nav-links">
          <a href="/wardrobe">WARDROBE</a>
          <a href="/outfits">OUTFITS</a>
          <a href="/plans">PLANS</a>
          <a href="/insights" className="active">INSIGHT</a>
        </nav>

        <a
          className="outfit-profile-button"
          href="/profile"
          aria-label="Profile"
        >
          <img src={blackprofileImage} alt="Profile" />
        </a>
      </header>

      {/* MAIN CONTENT */}
      <main className="insight-main">

        <div className="insight-decoration insight-decoration-one" />
        <div className="insight-decoration insight-decoration-two" />

        <div className="insight-container">

          {/* HEADING */}
          <div className="insight-heading-row">

            <section className="insight-heading">
              <h1>
                Usage <span>Insights</span> Dashboard
                <Sparkles size={27} />
              </h1>

              <p>
                See how you use your wardrobe and discover your style patterns.
              </p>
            </section>

            <label className="insight-range">
              <CalendarDays size={16} />

              <select
                value={range}
                onChange={(event) => {
                  setRange(event.target.value)
                }}
                aria-label="Insights date range"
              >
                <option value="3">Last 3 Months</option>
                <option value="6">Last 6 Months</option>
                <option value="12">Last 12 Months</option>
              </select>

              <ChevronDown size={14} />
            </label>

          </div>

          {/* LOADING AND ERROR */}
          {loading && (
            <div className="insight-empty">
              <strong>Loading insights...</strong>
              <p>Please wait while we retrieve your wardrobe data.</p>
            </div>
          )}

          {!loading && error && (
            <div className="insight-empty">
              <strong>Unable to load insights</strong>
              <p>{error}</p>
            </div>
          )}

          {!loading && !error && (
            <>

              {/* STATISTICS */}
              <section
                className="insight-stats"
                aria-label="Wardrobe summary"
              >

                <article className="insight-stat-card">
                  <span className="insight-stat-icon">
                    <Shirt />
                  </span>

                  <div>
                    <small>Total Items</small>
                    <strong>{items.length}</strong>
                  </div>
                </article>

                <article className="insight-stat-card">
                  <span className="insight-stat-icon">
                    <CalendarDays />
                  </span>

                  <div>
                    <small>Total Outfits</small>
                    <strong>{outfits.length}</strong>
                  </div>
                </article>

                <article className="insight-stat-card">
                  <span className="insight-stat-icon">
                    <BarChart3 />
                  </span>

                  <div>
                    <small>Most Planned</small>

                    <strong className="insight-stat-name">
                      {mostPlanned
                        ? `${mostPlanned.name} (${mostPlanned.count}x)`
                        : 'No plans yet'}
                    </strong>
                  </div>
                </article>

                <article className="insight-stat-card">
                  <span className="insight-stat-icon">
                    <Star />
                  </span>

                  <div>
                    <small>Added Items</small>
                    <strong>{addedItemsCount} items</strong>
                  </div>
                </article>

              </section>

              {/* CHART PANELS */}
              <section className="insight-panels">

                {/* ITEMS USAGE */}
                <article className="insight-panel insight-usage-panel">

                  <div className="insight-panel-heading">
                    <div>
                      <span className="insight-panel-icon">
                        <BarChart3 size={19} />
                      </span>

                      <h2>Items Usage</h2>
                    </div>
                  </div>

                  {mostUsedItems.length > 0 ? (
                    <div className="insight-bars-scroll">
                      <div className="insight-bars">

                        {mostUsedItems.map((entry, index) => (
                          <div
                            className="insight-bar-row"
                            key={entry.id}
                          >
                            <span
                              className="insight-bar-label"
                              title={entry.name}
                            >
                              {entry.name}
                            </span>

                            <div className="insight-bar-track">
                              <span
                                style={{
                                  width: `${
                                    Math.max(
                                      8,
                                      (entry.count / maxUsage) * 100
                                    )
                                  }%`,
                                  background:
                                    usageBarColors[index % usageBarColors.length],
                                }}
                              />
                            </div>

                            <strong>{entry.count}x</strong>
                          </div>
                        ))}

                      </div>
                    </div>
                  ) : (
                    <div className="insight-empty">
                      <span>
                        <BarChart3 size={25} />
                      </span>

                      <strong>No usage data yet</strong>

                      <p>
                        Create plans with your saved outfits to see
                        which clothing items you plan most often.
                      </p>

                      <a href="/add-plan">
                        Create your first plan
                        <ArrowRight size={14} />
                      </a>
                    </div>
                  )}

                  <p className="insight-chart-note">
                    Based on clothing items included in your saved plans.
                  </p>

                </article>

                {/* CATEGORY DISTRIBUTION */}
                <article className="insight-panel insight-type-panel">

                  <div className="insight-panel-heading">
                    <div>
                      <span className="insight-panel-icon">
                        <PieChart size={19} />
                      </span>

                      <h2>Item Type Usage</h2>
                    </div>
                  </div>

                  <div className="insight-donut-layout">

                    <div
                      className="insight-donut"
                      style={{
                        background: `conic-gradient(${donutGradient})`,
                      }}
                    >
                      <div className="insight-donut-hole">
                        <strong>{items.length}</strong>
                        <span>items</span>
                      </div>
                    </div>

                    <div className="insight-legend">

                      {categoryUsage.length > 0 ? (
                        categoryUsage.map((entry) => {
                          const percentage =
                            totalCategoryItems
                              ? (entry.value / totalCategoryItems) * 100
                              : 0

                          return (
                            <div
                              className="insight-legend-row"
                              key={entry.name}
                            >
                              <span
                                className="insight-legend-dot"
                                style={{
                                  background:
                                    categoryColors[
                                      categoryLabels.indexOf(entry.name)
                                    ],
                                }}
                              />

                              <span>{entry.name}</span>

                              <strong>
                                {percentage.toFixed(1)}%
                              </strong>
                            </div>
                          )
                        })
                      ) : (
                        <p>No wardrobe items yet.</p>
                      )}

                    </div>

                  </div>

                  <p className="insight-chart-note">
                    Distribution of clothing categories in your wardrobe.
                  </p>

                </article>

              </section>

            </>
          )}

        </div>
      </main>

      {/* FOOTER */}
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

export default InsightPage
