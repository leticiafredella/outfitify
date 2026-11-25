import { useEffect, useMemo, useRef, useState } from 'react'
import { Heart, Sparkles, ChevronDown, Trash2 } from 'lucide-react'
import './WardrobePage.css'
import { supabase } from './supabaseClient'

import blackLogo from './assets/logoblack_outfitify.png'
import blackprofileImage from './assets/profileblack_image.png'
import footerLogo from './assets/footer_logo.png'

const categories = [
  'All', 'Tops', 'Bottoms', 'Outerwear',
  'Dresses', 'Shoes', 'Accessories',
]

const seasons = ['All Season', 'Spring', 'Summer', 'Autumn', 'Winter']

const occasions = [
  'Casual', 'Formal', 'Party', 'Work', 'Everyday', 'Sport',
]

const emptyForm = {
  name: '',
  category: 'Tops',
  color: '',
  season: 'All Season',
  occasion: 'Casual',
  image: null,
}

const categoryColors = [
  '#8eb7f7',
  '#b5d2fa',
  '#b5d9a0',
  '#f0c88c',
  '#efaeb3',
  '#c4a4ec',
]

const getEmoji = (category) => {
  const emojis = {
    Tops: '👕',
    Bottoms: '👖',
    Outerwear: '🧥',
    Dresses: '👗',
    Shoes: '👟',
    Accessories: '👜',
  }

  return emojis[category] || '👕'
}

const mapDatabaseItem = (item) => ({
  id: item.id,
  name: item.name || '',
  category: item.category || 'Tops',
  color: item.color || '',
  season: item.season || 'All Season',
  occasion: item.metadata?.occasion || 'Casual',
  image: item.image_url || null,
  favorite: item.is_favorite || false,
  createdAt: item.created_at,
  emoji: getEmoji(item.category),
})

function WardrobePage() {
  const [user, setUser] = useState(null)
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [favoriteOnly, setFavoriteOnly] = useState(false)
  const [sortOrder, setSortOrder] = useState('latest')
  const [activeWardrobeView, setActiveWardrobeView] = useState('main')

  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [preview, setPreview] = useState(null)
  const [editingItem, setEditingItem] = useState(null)
  const [removeImage, setRemoveImage] = useState(false)

  const [openMenuId, setOpenMenuId] = useState(null)
  const [deletingItem, setDeletingItem] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const galleryInput = useRef(null)
  const cameraInput = useRef(null)
  const menuAreaRef = useRef(null)

  // CLOSE ITEM MENU WHEN CLICKING OUTSIDE
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        menuAreaRef.current &&
        !menuAreaRef.current.contains(event.target)
      ) {
        setOpenMenuId(null)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [])

  // LOAD AUTHENTICATED USER AND WARDROBE ITEMS
  useEffect(() => {
    let active = true

    const loadWardrobe = async () => {
      try {
        setLoading(true)

        const { data, error } = await supabase.auth.getUser()

        if (error) throw error

        const currentUser = data.user

        if (!currentUser) {
          window.location.href = '/signin'
          return
        }

        if (!active) return

        setUser(currentUser)

        const { data: wardrobeData, error: wardrobeError } =
          await supabase
            .from('wardrobe_items')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('created_at', { ascending: false })

        if (wardrobeError) throw wardrobeError

        if (active) {
          setItems((wardrobeData || []).map(mapDatabaseItem))
        }
      } catch (error) {
        console.error('Error loading wardrobe:', error)

        if (active) {
          setMessage(error.message || 'Unable to load wardrobe.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadWardrobe()

    return () => {
      active = false
    }
  }, [])

  // FILTER AND SORT CLOTHING
  const filteredItems = useMemo(() => {
    const filtered = items.filter((item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(search.toLowerCase())

      const matchesCategory =
        category === 'All' || item.category === category

      const matchesFavorite =
        !favoriteOnly || item.favorite

      return (
        matchesSearch &&
        matchesCategory &&
        matchesFavorite
      )
    })

    return [...filtered].sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime()
      const dateB = new Date(b.createdAt || 0).getTime()

      return sortOrder === 'latest'
        ? dateB - dateA
        : dateA - dateB
    })
  }, [items, search, category, favoriteOnly, sortOrder])

  // ITEMS ADDED WITHIN THE LAST 24 HOURS
  const recentlyAdded = useMemo(() => {
    const now = Date.now()
    const twentyFourHoursAgo = now - (24 * 60 * 60 * 1000)

    return items
      .filter((item) => {
        const addedTime = new Date(item.createdAt).getTime()

        return (
          Number.isFinite(addedTime) &&
          addedTime >= twentyFourHoursAgo &&
          addedTime <= now
        )
      })
      .sort((a, b) => (
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
      ))
  }, [items])

  // UPDATE FORM
  const handleFormChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // HANDLE IMAGE
  const handleImageChange = (event) => {
    const file = event.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must not exceed 5 MB.')
      event.target.value = ''
      return
    }

    if (preview?.startsWith('blob:')) {
      URL.revokeObjectURL(preview)
    }

    const imageUrl = URL.createObjectURL(file)

    setPreview(imageUrl)
    setRemoveImage(false)

    setForm((previous) => ({
      ...previous,
      image: file,
    }))
  }

  // RESET FORM
  const closeModal = () => {
    if (preview?.startsWith('blob:')) {
      URL.revokeObjectURL(preview)
    }

    setPreview(null)
    setForm({ ...emptyForm })
    setEditingItem(null)
    setRemoveImage(false)

    if (galleryInput.current) galleryInput.current.value = ''
    if (cameraInput.current) cameraInput.current.value = ''

    setShowModal(false)
  }

  // OPEN ADD ITEM MODAL
  const openAddModal = () => {
    setEditingItem(null)
    setForm({ ...emptyForm })
    setPreview(null)
    setRemoveImage(false)
    setMessage('')
    setShowModal(true)
  }

  // OPEN EDIT ITEM MODAL
  const openEditModal = (item) => {
    setEditingItem(item)

    setForm({
      name: item.name,
      category: item.category,
      color: item.color,
      season: item.season,
      occasion: item.occasion,
      image: null,
    })

    setPreview(item.image || null)
    setRemoveImage(false)
    setOpenMenuId(null)
    setMessage('')
    setShowModal(true)
  }

  // ADD OR UPDATE CLOTHING
  const handleSaveItem = async (event) => {
    event.preventDefault()

    if (!user || saving) return

    if (
      !form.name.trim() ||
      (!editingItem && !form.image) ||
      !form.color.trim()
    ) {
      alert('Please complete all required fields.')
      return
    }

    let uploadedPath = null

    try {
      setSaving(true)
      setMessage('')

      let imageUrl = editingItem?.image || null

      if (form.image) {
        const file = form.image
        const fileExtension =
          file.name.split('.').pop()?.toLowerCase() || 'jpg'

        const fileName = `${crypto.randomUUID()}.${fileExtension}`
        uploadedPath = `${user.id}/${fileName}`

        const { error: uploadError } = await supabase.storage
          .from('wardrobe-images')
          .upload(uploadedPath, file, {
            cacheControl: '3600',
            upsert: false,
            contentType: file.type,
          })

        if (uploadError) throw uploadError

        const { data: publicData } = supabase.storage
          .from('wardrobe-images')
          .getPublicUrl(uploadedPath)

        imageUrl = publicData.publicUrl
      } else if (removeImage) {
        imageUrl = null
      }

      const itemData = {
        name: form.name.trim(),
        category: form.category,
        color: form.color.trim(),
        season: form.season,
        image_url: imageUrl,
        metadata: {
          occasion: form.occasion,
        },
      }

      let savedItem

      if (editingItem) {
        const { data, error } = await supabase
          .from('wardrobe_items')
          .update(itemData)
          .eq('id', editingItem.id)
          .eq('user_id', user.id)
          .select()
          .single()

        if (error) throw error

        savedItem = data
      } else {
        const { data, error } = await supabase
          .from('wardrobe_items')
          .insert({
            user_id: user.id,
            ...itemData,
            is_favorite: false,
          })
          .select()
          .single()

        if (error) throw error

        savedItem = data
      }

      setItems((previous) => {
        if (editingItem) {
          return previous.map((item) =>
            item.id === editingItem.id
              ? mapDatabaseItem(savedItem)
              : item
          )
        }

        return [mapDatabaseItem(savedItem), ...previous]
      })

      // REMOVE OLD IMAGE IF REPLACED OR REMOVED
      if (
        editingItem?.image &&
        editingItem.image !== imageUrl
      ) {
        const marker = '/wardrobe-images/'
        const imageIndex = editingItem.image.indexOf(marker)

        if (imageIndex !== -1) {
          const oldImagePath = decodeURIComponent(
            editingItem.image
              .slice(imageIndex + marker.length)
              .split('?')[0]
          )

          const { error: storageError } = await supabase.storage
            .from('wardrobe-images')
            .remove([oldImagePath])

          if (storageError) {
            console.error('Old image delete error:', storageError)
          }
        }
      }

      setSearch('')
      setCategory('All')

      closeModal()
    } catch (error) {
      console.error('Error saving clothing:', error)

      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from('wardrobe-images')
          .remove([uploadedPath])

        if (cleanupError) {
          console.error('Image cleanup error:', cleanupError)
        }
      }

      setMessage(error.message || 'Unable to save clothing item.')
    } finally {
      setSaving(false)
    }
  }

  // SHOW DELETE CONFIRMATION
  const handleDelete = (item) => {
    setDeletingItem(item)
    setOpenMenuId(null)
  }

  // CONFIRM DELETE CLOTHING
  const confirmDelete = async () => {
    if (!deletingItem || !user || saving) return

    const item = deletingItem

    try {
      setSaving(true)
      setMessage('')

      const { error } = await supabase
        .from('wardrobe_items')
        .delete()
        .eq('id', item.id)
        .eq('user_id', user.id)

      if (error) throw error

      setItems((previous) =>
        previous.filter((value) => value.id !== item.id)
      )

      if (item.image) {
        const marker = '/wardrobe-images/'
        const imageIndex = item.image.indexOf(marker)

        if (imageIndex !== -1) {
          const imagePath = decodeURIComponent(
            item.image
              .slice(imageIndex + marker.length)
              .split('?')[0]
          )

          const { error: storageError } = await supabase.storage
            .from('wardrobe-images')
            .remove([imagePath])

          if (storageError) {
            console.error('Storage delete error:', storageError)
          }
        }
      }

      setDeletingItem(null)
      setMessage('Clothing item deleted successfully.')
    } catch (error) {
      console.error('Error deleting clothing:', error)
      setMessage(error.message || 'Unable to delete clothing item.')
    } finally {
      setSaving(false)
    }
  }

  // FAVORITE
  const handleFavorite = async (item) => {
    if (!user) return

    const nextFavorite = !item.favorite

    try {
      const { error } = await supabase
        .from('wardrobe_items')
        .update({ is_favorite: nextFavorite })
        .eq('id', item.id)
        .eq('user_id', user.id)

      if (error) throw error

      setItems((previous) =>
        previous.map((value) =>
          value.id === item.id
            ? { ...value, favorite: nextFavorite }
            : value
        )
      )
    } catch (error) {
      console.error('Error updating favorite:', error)
      setMessage(error.message || 'Unable to update favorite.')
    }
  }

  // CATEGORY STATISTICS
  const categoryStats = categories
    .slice(1)
    .map((cat) => ({
      name: cat,
      count: items.filter((item) => item.category === cat).length,
    }))

  const totalItems = items.length

  // OPEN DETAIL VIEW WITH KEYBOARD
  const handlePanelKeyDown = (event, view) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setActiveWardrobeView(view)
    }
  }

  return (
    <div className="wardrobe-page">

      {/* NAVBAR */}
      <header className="navbar wardrobe-navbar">
        <a href="/" className="brand">
          <img src={blackLogo} alt="Outfitify" />
        </a>

        <nav className="nav-links">
          <a href="/wardrobe" className="active">WARDROBE</a>
          <a href="/outfits">OUTFITS</a>
          <a href="/plans">PLANS</a>
          <a href="/insights">INSIGHT</a>
        </nav>

        <a className="profile-button" href="/profile" aria-label="Profile">
          <img src={blackprofileImage} alt="Profile" />
        </a>
      </header>

      {/* MAIN CONTENT */}
      <main className="wardrobe-main">

        {/* HEADING */}
        <section className="wardrobe-heading">
          <h1>
            My <span>Wardrobe</span>
            <Sparkles className="heading-sparkle" size={27} />
          </h1>
          <p>Organize all your clothes in one place.</p>
        </section>

        {message && (
          <div className="wardrobe-message error-message" role="alert">
            {message}
          </div>
        )}

        {/* TOOLBAR */}
        {activeWardrobeView === 'main' && (
          <section className="wardrobe-toolbar">
            <div className="wardrobe-search">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search items..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="wardrobe-category-select">
              <select
                className="wardrobe-filter"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                aria-label="Filter wardrobe category"
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="wardrobe-category-chevron"
                size={15}
                aria-hidden="true"
              />
            </div>

            {/* SORT */}
            <div className="wardrobe-sort-select">
              <select
                className="wardrobe-filter"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                aria-label="Sort wardrobe items"
              >
                <option value="latest">Latest</option>
                <option value="earliest">Earliest</option>
              </select>
              <ChevronDown
                className="wardrobe-category-chevron"
                size={15}
                aria-hidden="true"
              />
            </div>

            <div className="wardrobe-toolbar-actions">
              <button
                className={`wardrobe-favorite-button ${favoriteOnly ? 'selected' : ''}`}
                type="button"
                onClick={() => setFavoriteOnly((prev) => !prev)}
                aria-label="Show favorite items"
              >
                <Heart
                  size={17}
                  fill={favoriteOnly ? 'currentColor' : 'none'}
                />
              </button>

              <button
                className="add-item-button"
                type="button"
                onClick={openAddModal}
              >
                Add <span>+</span>
              </button>
            </div>
          </section>
        )}

        {/* MAIN WARDROBE GRID AND SIDEBAR */}
        {activeWardrobeView === 'main' && (
          <section className="wardrobe-layout">

            {/* CLOTHING GRID */}
            <div className="wardrobe-grid">
              {loading ? (
                <div className="empty-wardrobe">
                  <span>⏳</span>
                  <h3>Loading wardrobe...</h3>
                </div>
              ) : (
                filteredItems.map((item) => (
                  <article className="clothing-card" key={item.id}>
                    <div className="clothing-image">
                      <span className={`occasion-label occasion-${String(item.occasion || 'Casual').toLowerCase()}`}>
                        {item.occasion || 'Casual'}
                      </span>

                      {item.image ? (
                        <img src={item.image} alt={item.name} />
                      ) : (
                        <span className="clothing-placeholder">
                          {item.emoji}
                        </span>
                      )}

                      <button
                        className={`favorite-button ${item.favorite ? 'is-favorite' : ''}`}
                        type="button"
                        onClick={() => handleFavorite(item)}
                        aria-label={
                          item.favorite
                            ? 'Remove from favorites'
                            : 'Add to favorites'
                        }
                      >
                        <Heart
                          size={17}
                          fill={item.favorite ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>

                    <div className="clothing-info">
                      <div className="clothing-info-text">
                        <h3>{item.name}</h3>
                        <small>{item.category}</small>
                      </div>

                      <div
                        className="clothing-menu-wrapper"
                        ref={openMenuId === item.id ? menuAreaRef : null}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <button
                          className="clothing-menu"
                          type="button"
                          aria-label={`Options for ${item.name}`}
                          aria-expanded={openMenuId === item.id}
                          onClick={() => setOpenMenuId((previous) =>
                            previous === item.id ? null : item.id
                          )}
                        >
                          •••
                        </button>

                        {openMenuId === item.id && (
                          <div className="clothing-dropdown">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                            >
                              <span>✎</span> Edit
                            </button>

                            <button
                              type="button"
                              className="delete-option"
                              onClick={() => handleDelete(item)}
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                ))
              )}

              {!loading && filteredItems.length === 0 && (
                <div className="empty-wardrobe">
                  <span>👕</span>
                  <h3>No items found</h3>
                  <p>Try another search or category.</p>
                </div>
              )}
            </div>

            {/* RIGHT SIDEBAR */}
            <aside className="wardrobe-sidebar">

              {/* OVERVIEW PANEL */}
              <div
                className="wardrobe-panel overview-panel clickable-wardrobe-panel"
                role="button"
                tabIndex={0}
                aria-label="Open Wardrobe Overview"
                onClick={() => setActiveWardrobeView('overview')}
                onKeyDown={(event) => handlePanelKeyDown(event, 'overview')}
              >
                <div className="panel-heading">
                  <h3>
                    <span className="panel-icon">▥</span>
                    Wardrobe Overview
                  </h3>
                  <span className="panel-arrow">›</span>
                </div>

                <div className="overview-content">
                  <div
                    className="overview-chart"
                    style={{
                      background: totalItems
                        ? `conic-gradient(${categoryStats.map((item, index) => {
                            const percentage = (item.count / totalItems) * 100
                            const previous = categoryStats
                              .slice(0, index)
                              .reduce((sum, cat) => sum + cat.count, 0)
                            const start = (previous / totalItems) * 100
                            const end = start + percentage

                            return `${categoryColors[index % categoryColors.length]} ${start}% ${end}%`
                          }).join(', ')})`
                        : '#eeeeee',
                    }}
                  >
                    <div className="overview-chart-inner">
                      <strong>{totalItems}</strong>
                      <span>Items</span>
                    </div>
                  </div>

                  <div className="overview-legend">
                    {categoryStats.map((item, index) => (
                      <div className="legend-item" key={item.name}>
                        <span
                          className="legend-dot"
                          style={{
                            backgroundColor:
                              categoryColors[index % categoryColors.length],
                          }}
                        />
                        <span>{item.name}</span>
                        <strong>
                          {totalItems > 0
                            ? Math.round((item.count / totalItems) * 100)
                            : 0}%
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* RECENTLY ADDED PANEL */}
              <div
                className="wardrobe-panel recent-panel clickable-wardrobe-panel"
                role="button"
                tabIndex={0}
                aria-label="Open Recently Added items"
                onClick={() => setActiveWardrobeView('recent')}
                onKeyDown={(event) => handlePanelKeyDown(event, 'recent')}
              >
                <div className="panel-heading">
                  <h3>
                    <span className="panel-icon">◷</span>
                    Recently Added
                  </h3>
                  <span className="view-all">View All →</span>
                </div>

                <div className="recent-list">
                  {recentlyAdded.length > 0 ? (
                    recentlyAdded.slice(0, 3).map((item) => (
                      <div className="recent-item" key={item.id}>
                        <div className="recent-image">
                          {item.image ? (
                            <img src={item.image} alt={item.name} />
                          ) : (
                            <span>{item.emoji}</span>
                          )}
                        </div>

                        <div className="recent-info">
                          <h4>{item.name}</h4>
                          <p>{item.category}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="no-recent">
                      No items added in the last 24 hours.
                    </p>
                  )}
                </div>
              </div>
            </aside>
          </section>
        )}

        {/* DETAIL VIEWS */}
        {activeWardrobeView !== 'main' && (
          <section className="wardrobe-detail-page">
            <button
              type="button"
              className="wardrobe-back-button"
              onClick={() => setActiveWardrobeView('main')}
            >
              ← Back to Wardrobe
            </button>

            {/* OVERVIEW DETAIL */}
            {activeWardrobeView === 'overview' && (
              <>
                <div className="wardrobe-detail-heading">
                  <span className="wardrobe-detail-icon">▥</span>
                  <div>
                    <h2>Wardrobe Overview</h2>
                    <p>
                      A complete overview of your clothing collection.
                    </p>
                  </div>
                </div>

                <div className="wardrobe-total-card">
                  <div>
                    <span>Total Wardrobe Items</span>
                    <h3>{totalItems}</h3>
                    <p>Items in your wardrobe</p>
                  </div>
                  <span className="wardrobe-total-icon">👕</span>
                </div>

                <div className="wardrobe-detail-section-heading">
                  <h3>Items by Category</h3>
                  <p>Number of clothing items in each category.</p>
                </div>

                <div className="wardrobe-category-stat-grid">
                  {categoryStats.map((item, index) => (
                    <article
                      className="wardrobe-category-stat-card"
                      key={item.name}
                    >
                      <div
                        className="wardrobe-stat-color"
                        style={{
                          backgroundColor:
                            categoryColors[index % categoryColors.length],
                        }}
                      />

                      <div className="wardrobe-stat-info">
                        <span>{item.name}</span>
                        <strong>{item.count}</strong>
                        <small>
                          {totalItems > 0
                            ? `${Math.round((item.count / totalItems) * 100)}% of wardrobe`
                            : '0% of wardrobe'}
                        </small>
                      </div>

                      <span className="wardrobe-stat-emoji">
                        {getEmoji(item.name)}
                      </span>
                    </article>
                  ))}
                </div>
              </>
            )}

            {/* RECENT ITEMS DETAIL */}
            {activeWardrobeView === 'recent' && (
              <>
                <div className="wardrobe-detail-heading">
                  <span className="wardrobe-detail-icon">◷</span>
                  <div>
                    <h2>Recently Added</h2>
                    <p>
                      All clothing items added within the last 24 hours.
                    </p>
                  </div>
                </div>

                <div className="recent-summary">
                  <div>
                    <span>Added in the last 24 hours</span>
                    <strong>{recentlyAdded.length}</strong>
                  </div>
                  <span className="recent-summary-icon">✨</span>
                </div>

                {recentlyAdded.length > 0 ? (
                  <div className="wardrobe-detail-item-grid">
                    {recentlyAdded.map((item) => (
                      <article
                        className="wardrobe-detail-item-card"
                        key={item.id}
                      >
                        <div className="wardrobe-detail-item-image">
                          {item.image ? (
                            <img src={item.image} alt={item.name} />
                          ) : (
                            <span>{item.emoji}</span>
                          )}
                        </div>

                        <div className="wardrobe-detail-item-info">
                          <h3>{item.name}</h3>
                          <p>{item.category}</p>
                          <small>
                            Added {new Date(item.createdAt).toLocaleString()}
                          </small>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="empty-wardrobe wardrobe-detail-empty">
                    <span>◷</span>
                    <h3>No new items in the last 24 hours</h3>
                    <p>
                      Clothing items you add will appear here for 24 hours.
                    </p>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </main>

      {/* ADD / EDIT ITEM MODAL */}
      {showModal && (
        <div
          className="modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              closeModal()
            }
          }}
        >
          <div
            className="add-clothing-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-header">
              <div>
                <h2 id="modal-title">
                  {editingItem ? 'Edit Item' : 'Add New Item'}
                </h2>
                <p>
                  {editingItem
                    ? 'Update your clothing details.'
                    : 'Add a new piece to your wardrobe.'}
                </p>
              </div>

              <button
                className="modal-close"
                type="button"
                onClick={closeModal}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveItem}>
              <div className="upload-section">
                <label className="form-label">
                  Clothing Image <span>*</span>
                </label>

                <div
                  className="upload-area"
                  onClick={() => {
                    if (!preview) galleryInput.current?.click()
                  }}
                  role={!preview ? 'button' : undefined}
                  tabIndex={!preview ? 0 : undefined}
                  onKeyDown={(event) => {
                    if (
                      !preview &&
                      (event.key === 'Enter' || event.key === ' ')
                    ) {
                      event.preventDefault()
                      galleryInput.current?.click()
                    }
                  }}
                >
                  {preview ? (
                    <div className="upload-preview">
                      <img src={preview} alt="Clothing preview" />

                      <button
                        type="button"
                        className="remove-preview"
                        onClick={() => {
                          if (preview?.startsWith('blob:')) {
                            URL.revokeObjectURL(preview)
                          }

                          setPreview(null)
                          setRemoveImage(true)

                          setForm((previous) => ({
                            ...previous,
                            image: null,
                          }))

                          if (galleryInput.current) {
                            galleryInput.current.value = ''
                          }

                          if (cameraInput.current) {
                            cameraInput.current.value = ''
                          }
                        }}
                      >
                        Remove Photo
                      </button>
                    </div>
                  ) : (
                    <div className="upload-placeholder">
                      <span className="upload-icon">＋</span>
                      <strong>Upload your clothing photo</strong>
                      <p>PNG, JPG or WEBP · Maximum 5 MB</p>

                      <div className="upload-actions">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            galleryInput.current?.click()
                          }}
                        >
                          <span>▧</span> Choose Photo
                        </button>

                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            cameraInput.current?.click()
                          }}
                        >
                          <span>◎</span> Take Photo
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <input
                  ref={galleryInput}
                  type="file"
                  accept="image/*"
                  className="hidden-file-input"
                  onChange={handleImageChange}
                />

                <input
                  ref={cameraInput}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden-file-input"
                  onChange={handleImageChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="clothing-name" className="form-label">
                  Clothing Name <span>*</span>
                </label>
                <input
                  id="clothing-name"
                  type="text"
                  name="name"
                  placeholder="e.g. Beige Knitted Sweater"
                  value={form.name}
                  onChange={handleFormChange}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="clothing-category" className="form-label">
                    Category <span>*</span>
                  </label>
                  <select
                    id="clothing-category"
                    name="category"
                    value={form.category}
                    onChange={handleFormChange}
                  >
                    {categories.slice(1).map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="clothing-color" className="form-label">
                    Color <span>*</span>
                  </label>
                  <input
                    id="clothing-color"
                    type="text"
                    name="color"
                    placeholder="e.g. Beige"
                    value={form.color}
                    onChange={handleFormChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="clothing-season" className="form-label">
                  Season
                </label>
                <select
                  id="clothing-season"
                  name="season"
                  value={form.season}
                  onChange={handleFormChange}
                >
                  {seasons.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="clothing-occasion" className="form-label">
                  Occasion
                </label>
                <select
                  id="clothing-occasion"
                  name="occasion"
                  value={form.occasion}
                  onChange={handleFormChange}
                >
                  {occasions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-item-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingItem
                      ? 'Save Changes'
                      : 'Save Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingItem && (
        <div
          className="modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setDeletingItem(null)
            }
          }}
        >
          <div
            className="delete-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
          >
            <div className="delete-confirm-icon">!</div>

            <h2 id="delete-modal-title">
              Delete Clothing Item?
            </h2>

            <p>
              Are you sure you want to delete{' '}
              <strong>{deletingItem.name}</strong>{' '}
              from your wardrobe?
              This action cannot be undone.
            </p>

            <div className="delete-confirm-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() => setDeletingItem(null)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="button"
                className="confirm-delete-button"
                onClick={confirmDelete}
                disabled={saving}
              >
                {saving ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="footer wardrobe-footer">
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

export default WardrobePage
