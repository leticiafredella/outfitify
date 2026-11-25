import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search, Heart, MoreVertical, Plus,
  Shirt, X, Pencil, Trash2, Sparkles, ChevronDown,
} from 'lucide-react'

import './OutfitPage.css'
import { supabase } from './supabaseClient'

import blackLogo from './assets/logoblack_outfitify.png'
import blackprofileImage from './assets/profileblack_image.png'
import footerLogo from './assets/footer_logo.png'

const categories = ['All', 'Casual', 'Work', 'Formal', 'Party', 'Everyday']

function OutfitIllustration({ style }) {
  const illustrations = {
    casual: { top: '🤍', bottom: '👖', shoes: '👟', bag: '👜' },
    office: { top: '🖤', bottom: '👖', shoes: '👞', bag: '👜' },
    soft: { top: '👔', bottom: '👗', shoes: '👟', bag: '👜' },
    simple: { top: '👕', bottom: '👖', shoes: '👟', bag: '👜' },
  }

  const outfit = illustrations[style] || illustrations.casual

  return (
    <div className={`outfit-illustration ${style || 'casual'}`}>
      <span className="outfit-piece outfit-top">{outfit.top}</span>
      <span className="outfit-piece outfit-bottom">{outfit.bottom}</span>
      <span className="outfit-piece outfit-shoes">{outfit.shoes}</span>
      <span className="outfit-piece outfit-bag">{outfit.bag}</span>
    </div>
  )
}

function OutfitPage() {
  const [outfits, setOutfits] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [activeMenu, setActiveMenu] = useState(null)
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [selectedOutfit, setSelectedOutfit] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [savingFavorite, setSavingFavorite] = useState(null)

  const menuAreaRef = useRef(null)

  // CLOSE MENU WHEN CLICKING OUTSIDE
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        menuAreaRef.current &&
        !menuAreaRef.current.contains(event.target)
      ) {
        setActiveMenu(null)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [])

  // FETCH OUTFITS
  useEffect(() => {
    let mounted = true

    const fetchOutfits = async () => {
      try {
        setLoading(true)
        setMessage('')

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser()

        if (authError) throw authError

        if (!user) {
          window.location.href = '/signin'
          return
        }

        const { data, error } = await supabase
          .from('outfits')
          .select(`
            *,
            outfit_items (
              id,
              wardrobe_items (
                id,
                name,
                category,
                color,
                image_url
              )
            )
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        if (error) throw error
        if (!mounted) return

        const mapped = (data || []).map((outfit) => {
          const items = (outfit.outfit_items || [])
            .map((relation) => relation.wardrobe_items)
            .filter(Boolean)

          const occasion = outfit.occasion || 'Everyday'
          const style =
            occasion === 'Work' || occasion === 'Formal'
              ? 'office'
              : occasion === 'Party'
                ? 'soft'
                : 'casual'

          return {
            id: outfit.id,
            name: outfit.name || 'Untitled Outfit',
            category: occasion,
            style,
            favorite: Boolean(outfit.is_favorite),
            image: outfit.image_url || null,
            itemCount: items.length,
            items,
          }
        })

        setOutfits(mapped)
      } catch (error) {
        console.error('Error fetching outfits:', error)
        if (mounted) {
          setMessage(error.message || 'Unable to load outfits.')
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    fetchOutfits()

    return () => {
      mounted = false
    }
  }, [])

  const filteredOutfits = useMemo(() => {
    return outfits.filter((outfit) => {
      const matchesSearch = outfit.name
        .toLowerCase()
        .includes(search.toLowerCase())

      const matchesCategory =
        category === 'All' || outfit.category === category

      const matchesFavorite =
        !showFavoritesOnly || outfit.favorite

      return matchesSearch && matchesCategory && matchesFavorite
    })
  }, [outfits, search, category, showFavoritesOnly])

  const toggleFavorite = async (id) => {
    if (savingFavorite) return

    const outfit = outfits.find((item) => item.id === id)
    if (!outfit) return

    const nextFavorite = !outfit.favorite
    setSavingFavorite(id)

    try {
      const { error } = await supabase
        .from('outfits')
        .update({ is_favorite: nextFavorite })
        .eq('id', id)

      if (error) throw error

      setOutfits((previous) =>
        previous.map((item) =>
          item.id === id
            ? { ...item, favorite: nextFavorite }
            : item
        )
      )

      setSelectedOutfit((previous) =>
        previous?.id === id
          ? { ...previous, favorite: nextFavorite }
          : previous
      )
    } catch (error) {
      console.error('Error updating favorite:', error)
      setMessage(error.message || 'Unable to update favorite.')
    } finally {
      setSavingFavorite(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return

    setDeleting(true)
    setMessage('')

    try {
      const { error: relationError } = await supabase
        .from('outfit_items')
        .delete()
        .eq('outfit_id', deleteTarget.id)

      if (relationError) throw relationError

      const { error: outfitError } = await supabase
        .from('outfits')
        .delete()
        .eq('id', deleteTarget.id)

      if (outfitError) throw outfitError

      setOutfits((previous) =>
        previous.filter((item) => item.id !== deleteTarget.id)
      )
      setDeleteTarget(null)
    } catch (error) {
      console.error('Error deleting outfit:', error)
      setMessage(error.message || 'Unable to delete outfit.')
    } finally {
      setDeleting(false)
    }
  }

  const handleEdit = (id) => {
    setActiveMenu(null)
    window.location.href = `/add-outfit?edit=${encodeURIComponent(id)}`
  }

  const handleAdd = () => {
    window.location.href = '/add-outfit'
  }

  return (
    <div className="outfit-page">
      <header className="outfit-navbar">
        <a href="/" className="outfit-brand">
          <img src={blackLogo} alt="Outfitify" />
        </a>

        <nav className="outfit-nav-links">
          <a href="/wardrobe">WARDROBE</a>
          <a href="/outfits" className="active">OUTFITS</a>
          <a href="/plans">PLANS</a>
          <a href="/insights">INSIGHT</a>
        </nav>

        <a className="outfit-profile-button" href="/profile" aria-label="Profile">
          <img src={blackprofileImage} alt="Profile" />
        </a>
      </header>

      <main className="outfit-main">
        <div className="outfit-decoration outfit-decoration-one" />
        <div className="outfit-decoration outfit-decoration-two" />
        <div className="outfit-decoration outfit-decoration-three" />

        <div className="outfit-container">
          <section className="outfit-heading">
            <h1>
              My <span>Outfits</span>
              <Sparkles className="outfit-heading-spark" size={27} />
            </h1>
            <p>Save and organize your favorite outfit combinations.</p>
          </section>

          <section className="outfit-toolbar">
            <div className="outfit-toolbar-left">
              <div className="outfit-search-box">
                <Search size={17} />
                <input
                  type="text"
                  placeholder="Search outfits..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />

                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch('')}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className="outfit-category-select">
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  aria-label="Filter outfit category"
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
                <ChevronDown className="outfit-category-chevron" size={15} aria-hidden="true" />
              </div>
            </div>

            <div className="outfit-toolbar-right">
              <button
                type="button"
                className={`favorite-filter-button ${showFavoritesOnly ? 'selected' : ''}`}
                onClick={() => setShowFavoritesOnly((previous) => !previous)}
                aria-label="Show favorite outfits"
                title="Show favorites"
              >
                <Heart
                  size={17}
                  fill={showFavoritesOnly ? 'currentColor' : 'none'}
                />
              </button>

              <button
                className="add-outfit-button"
                type="button"
                onClick={handleAdd}
              >
                Add <Plus size={17} />
              </button>
            </div>
          </section>

          {message && (
            <p className="outfit-message" role="alert">{message}</p>
          )}

          <section className="outfit-grid-section">
            {loading ? (
              <div className="outfit-empty-state">
                <p>Loading your outfits...</p>
              </div>
            ) : filteredOutfits.length > 0 ? (
              <div className="outfit-grid">
                {filteredOutfits.map((outfit) => (
                  <article
                    className="outfit-card"
                    key={outfit.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedOutfit(outfit)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setSelectedOutfit(outfit)
                      }
                    }}
                    aria-label={`View ${outfit.name} details`}
                  >
                    <div className="outfit-card-image">
                      <span className="outfit-occasion-label">
                        {outfit.category || 'Everyday'}
                      </span>

                      {outfit.items.length > 0 ? (
                        <div className="outfit-preview-grid">
                          {outfit.items.slice(0, 4).map((item) => (
                            <div className="outfit-preview-item" key={item.id}>
                              {item.image_url ? (
                                <img src={item.image_url} alt={item.name} />
                              ) : (
                                <span>👕</span>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : outfit.image ? (
                        <img src={outfit.image} alt={outfit.name} />
                      ) : (
                        <OutfitIllustration style={outfit.style} />
                      )}

                      {outfit.itemCount > 0 && (
                        <span className="outfit-item-count">
                          {outfit.itemCount} items
                        </span>
                      )}

                      <button
                        type="button"
                        className={`outfit-favorite-button ${outfit.favorite ? 'is-favorite' : ''}`}
                        onClick={(event) => {
                          event.stopPropagation()
                          toggleFavorite(outfit.id)
                        }}
                        disabled={savingFavorite === outfit.id}
                        aria-label={
                          outfit.favorite
                            ? 'Remove from favorites'
                            : 'Add to favorites'
                        }
                      >
                        <Heart
                          size={19}
                          fill={outfit.favorite ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>

                    <div className="outfit-card-details">
                      <h3>{outfit.name}</h3>

                      <div className="outfit-card-bottom">
                        <span className="outfit-card-item-count">
                          {outfit.itemCount} {outfit.itemCount === 1 ? 'item' : 'items'}
                        </span>

                        <div
                          className="outfit-card-menu"
                          ref={activeMenu === outfit.id ? menuAreaRef : null}
                          onClick={(event) => event.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="outfit-menu-trigger"
                            onClick={() =>
                              setActiveMenu(
                                activeMenu === outfit.id ? null : outfit.id
                              )
                            }
                            aria-label="More outfit options"
                            aria-expanded={activeMenu === outfit.id}
                          >
                            <MoreVertical size={19} />
                          </button>

                          {activeMenu === outfit.id && (
                            <div className="outfit-menu-dropdown">
                              <button
                                type="button"
                                onClick={() => handleEdit(outfit.id)}
                              >
                                <Pencil size={14} /> Edit
                              </button>

                              <button
                                type="button"
                                className="delete-option"
                                onClick={() => {
                                  setActiveMenu(null)
                                  setDeleteTarget(outfit)
                                }}
                              >
                                <Trash2 size={14} /> Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="outfit-empty-state">
                <div className="empty-outfit-icon">
                  <Shirt size={35} />
                </div>
                <h3>No outfits found</h3>
                <p>
                  {outfits.length === 0
                    ? 'You have not created any outfits yet.'
                    : 'Try another search or category to find your outfits.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setCategory('All')
                    setShowFavoritesOnly(false)
                  }}
                >
                  Clear Filters
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* OUTFIT DETAIL POPUP */}
      {selectedOutfit && (
        <div
          className="outfit-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedOutfit(null)
            }
          }}
        >
          <section className="outfit-detail-modal">
            <button
              type="button"
              className="outfit-modal-close"
              onClick={() => setSelectedOutfit(null)}
              aria-label="Close outfit details"
            >
              <X size={20} />
            </button>

            <h2>{selectedOutfit.name}</h2>
            <p className="outfit-detail-subtitle">
              {selectedOutfit.category} · {selectedOutfit.items.length} items
            </p>

            <div className="outfit-detail-grid">
              {selectedOutfit.items.map((item) => (
                <article className="outfit-detail-item" key={item.id}>
                  <div className="outfit-detail-image">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name} />
                    ) : (
                      <span>👕</span>
                    )}
                  </div>
                  <strong>{item.name}</strong>
                  <small>{item.category}</small>
                  {item.color && <small>{item.color}</small>}
                </article>
              ))}
            </div>

            {selectedOutfit.items.length === 0 && (
              <p>This outfit does not contain any wardrobe items.</p>
            )}
          </section>
        </div>
      )}

      {/* DELETE CONFIRMATION */}
      {deleteTarget && (
        <div
          className="outfit-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setDeleteTarget(null)
            }
          }}
        >
          <section className="outfit-delete-modal">
            <div className="outfit-delete-icon">
              <Trash2 size={23} />
            </div>
            <h2>Delete Outfit?</h2>
            <p>
              Are you sure you want to delete <strong>{deleteTarget.name}</strong>?
              This action cannot be undone.
            </p>

            <div className="outfit-delete-actions">
              <button
                type="button"
                className="outfit-cancel-delete"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="outfit-confirm-delete"
                disabled={deleting}
                onClick={confirmDelete}
              >
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </section>
        </div>
      )}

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

export default OutfitPage
