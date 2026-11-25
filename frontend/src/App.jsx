import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import './App.css'

import WardrobePage from './WardrobePage'
import AddItemPage from './AddItemPage'
import OutfitPage from './OutfitPage'
import AddOutfitPage from './AddOutfitPage'
import PlannerPage from './PlannerPage'
import AddPlanPage from './AddPlanPage'
import InsightPage from './InsightPage'
import ProfilePage from './ProfilePage'
import SignInPage from './SignInPage'
import SignUpPage from './SignUpPage'

import goldLogo from './assets/logogold_outfitify.png'
import blackprofileImage from './assets/profileblack_image.png'
import heroImage from './assets/hero_home_image.png'

import hangerIcon from './assets/hanger_icon.png'
import wardrobeCard from './assets/wardrobe_card.png'

import tshirtIcon from './assets/tshirt_icon.png'
import outfitCard from './assets/outfit_card.png'

import planIcon from './assets/plan_icon.png'
import planCard from './assets/plan_card.png'

import insightIcon from './assets/insight_icon.png'
import insightCard from './assets/insight_card.png'

import homeWardrobeSection from './assets/home_wardrobe_section.png'
import homeOutfitsPlansSection from './assets/home_outfits_plans_section.png'
import homeInsightsSection from './assets/home_insights_section.png'

import footerLogo from './assets/footer_logo.png'


function App() {
  const currentPath =
    window.location.pathname.replace(/\/+$/, '') || '/'

  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)

  // ========================================
  // CHECK SUPABASE AUTHENTICATION
  // ========================================

  useEffect(() => {
    let mounted = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return

      setIsAuthenticated(Boolean(session))
      setAuthLoading(false)
    })

    const checkSession = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession()

        if (error) throw error

        if (!mounted) return

        setIsAuthenticated(Boolean(session))
      } catch (error) {
        console.error('Session error:', error)

        if (!mounted) return

        setIsAuthenticated(false)
      } finally {
        if (mounted) {
          setAuthLoading(false)
        }
      }
    }

    checkSession()

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // ========================================
  // LOADING SCREEN
  // ========================================

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          flexDirection: 'column',
          background: '#fffdfa',
          color: '#967018',
          gap: '12px',
          fontFamily: 'inherit',
        }}
      >
        <img
          src={goldLogo}
          alt="Outfitify"
          style={{
            width: '150px',
            height: 'auto',
            objectFit: 'contain',
          }}
        />

        <p>Loading Outfitify...</p>
      </div>
    )
  }

  // ========================================
  // PUBLIC AUTHENTICATION PAGES
  // ========================================

  if (currentPath === '/signin') {
    return <SignInPage />
  }

  if (currentPath === '/signup') {
    return <SignUpPage />
  }

  // ========================================
  // PROTECTED PAGES
  // ========================================

  if (!isAuthenticated) {
    return <SignInPage />
  }

  // WARDROBE PAGE
  if (currentPath === '/wardrobe') {
    return <WardrobePage />
  }

  // ADD ITEM PAGE
  if (currentPath === '/add-item') {
    return <AddItemPage />
  }

  // OUTFIT PAGE
  if (currentPath === '/outfits') {
    return <OutfitPage />
  }

  // ADD OUTFIT PAGE
  if (currentPath === '/add-outfit') {
    return <AddOutfitPage />
  }

  // PLANNER PAGE
  if (currentPath === '/plans') {
    return <PlannerPage />
  }

  // ADD PLAN PAGE
  if (currentPath === '/add-plan') {
    return <AddPlanPage />
  }

  // INSIGHT PAGE
  if (currentPath === '/insights') {
    return <InsightPage />
  }

  // PROFILE PAGE
  if (currentPath === '/profile') {
    return <ProfilePage />
  }

  // ========================================
  // HOMEPAGE
  // ========================================

  return (
    <div className="page">

      {/* NAVBAR */}
      <header className="navbar">
        <a href="/" className="brand">
          <img src={goldLogo} alt="Outfitify" />
        </a>

        <nav className="nav-links">
          <a href="/wardrobe">WARDROBE</a>
          <a href="/outfits">OUTFITS</a>
          <a href="/plans">PLANS</a>
          <a href="/insights">INSIGHTS</a>
        </nav>

        <a
          className="profile-button"
          href="/profile"
          aria-label="Profile"
        >
          <img src={blackprofileImage} alt="Profile" />
        </a>
      </header>

      {/* HERO SECTION */}
      <section className="hero">
        <div className="hero-inner">

          <div className="hero-content">
            <h1>
              Your <span>Wardrobe</span>, Your
              <br />
              <span>Style</span>, Your Way.
            </h1>

            <p>
              Make the most of what you already own. Organize your digital wardrobe,
              <br className="desktop-only" />
              create outfits, and track your clothing usage with Outfitify.
            </p>

            <button
              className="explore-button"
              type="button"
              onClick={() => {
                document.getElementById('features')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                })
              }}
            >
              Start Exploring
            </button>
          </div>

          <div className="hero-image">
            <img
              src={heroImage}
              alt="Outfitify fashion collection"
            />
          </div>

        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="features" id="features">
        <div className="features-inner">

          <div className="features-heading">
            <h2>
              Everything You Need
              <br />
              for Your Wardrobe
            </h2>

            <p>
              Organize your clothes, create outfits, plan
              <br className="desktop-only" />
              your looks, and get insights — all in one place
            </p>
          </div>

          {/* FEATURE CARDS */}
          <div className="feature-cards">

            {/* WARDROBE CARD */}
            <article className="feature-card wardrobe-card">
              <div className="feature-icon">
                <img src={hangerIcon} alt="" />
              </div>

              <h3>Wardrobe</h3>

              <p>
                Organize all your clothes in
                one place and easily keep
                track of what you own.
              </p>

              <div className="card-image">
                <img src={wardrobeCard} alt="Wardrobe" />
              </div>
            </article>

            {/* OUTFITS CARD */}
            <article className="feature-card outfits-card">
              <div className="feature-icon">
                <img src={tshirtIcon} alt="" />
              </div>

              <h3>Outfits</h3>

              <p>
                Mix and match your clothes
                to create and save outfits
                for any occasion.
              </p>

              <div className="card-image">
                <img src={outfitCard} alt="Outfits" />
              </div>
            </article>

            {/* PLANS CARD */}
            <article className="feature-card plans-card">
              <div className="feature-icon">
                <img src={planIcon} alt="" />
              </div>

              <h3>Plans</h3>

              <p>
                Plan what to wear ahead of
                time and make getting
                dressed easier.
              </p>

              <div className="card-image">
                <img src={planCard} alt="Plans" />
              </div>
            </article>

            {/* INSIGHTS CARD */}
            <article className="feature-card insights-card">
              <div className="feature-icon">
                <img src={insightIcon} alt="" />
              </div>

              <h3>Insights</h3>

              <p>
                Understand your clothing
                habits through simple
                usage insights.
              </p>

              <div className="card-image">
                <img src={insightCard} alt="Insights" />
              </div>
            </article>

          </div>
        </div>
      </section>

      {/* WARDROBE SHOWCASE */}
      <section className="home-showcase wardrobe-showcase">

        <div className="showcase-content">
          <span className="showcase-label wardrobe-label">
            YOUR WARDROBE
          </span>

          <h2>You Have More to Wear Than You Think.</h2>

          <p>
            We often forget about the clothes already sitting
            in our wardrobe. Outfitify helps you rediscover
            what you own, create new combinations, and make
            better use of every piece.
          </p>
        </div>

        <div className="showcase-visual">
          <img
            src={homeWardrobeSection}
            alt="Outfitify wardrobe collection interface"
          />
        </div>

      </section>

      {/* OUTFITS & PLANS SHOWCASE */}
      <section className="home-showcase plans-showcase">

        <div className="showcase-content">
          <span className="showcase-label plans-label">
            OUTFITS &amp; PLANS
          </span>

          <h2>Plan Your Look Before You Wear It.</h2>

          <p>
            Create outfit combinations and plan your looks
            ahead of time, so you always know what to wear.
          </p>
        </div>

        <div className="showcase-visual">
          <img
            src={homeOutfitsPlansSection}
            alt="Outfit ideas and outfit planning interface"
          />
        </div>

      </section>

      {/* INSIGHTS SHOWCASE */}
      <section className="home-showcase insights-showcase">

        <div className="showcase-content">
          <span className="showcase-label insights-label">
            INSIGHTS
          </span>

          <h2>See How You Wear Your Clothes.</h2>

          <p>
            Discover which pieces you wear the most, which
            ones are often overlooked, and how your wardrobe
            changes over time.
          </p>
        </div>

        <div className="showcase-visual">
          <img
            src={homeInsightsSection}
            alt="Outfitify wardrobe usage analytics dashboard"
          />
        </div>

      </section>

      {/* CALL TO ACTION SECTION */}
      <section className="cta-section">
        <div className="cta-content">

          <h2>
            READY TO MAKE MORE
            <br />
            OF YOUR <span>WARDROBE</span>?
          </h2>

          <p>
            Organize what you own, discover new outfit possibilities,
            <br className="desktop-only" />
            and make every piece count with Outfitify.
          </p>

          <a href="/wardrobe" className="cta-button">
            Explore Your Wardrobe
          </a>

        </div>
      </section>

      {/* FOOTER SECTION */}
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

            <a href="/signin">Sign In</a>
            <a href="/signup">Sign Up</a>
          </div>

          <div className="footer-column">
            <h3>INFORMATION</h3>

            <a href="/about">About Outfitify</a>
            <a href="/privacy">Privacy Policy</a>
          </div>

          <div className="footer-brand">
            <img
              src={footerLogo}
              alt="Outfitify Logo"
            />

            <p>
              Your wardrobe. Your style. Your way.
            </p>
          </div>

        </div>

        <div className="footer-bottom">
          <p>
            © 2026 Outfitify. All rights reserved.
          </p>
        </div>

      </footer>

    </div>
  )
}

export default App
