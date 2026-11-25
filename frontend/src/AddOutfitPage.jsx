import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabaseClient'
import {
  ArrowLeft, Search, Plus, Check, X, Shirt, Layers3,
  Footprints, Trash2, Save, Sparkles, ChevronDown,
} from 'lucide-react'
import './AddOutfitPage.css'
import blackLogo from './assets/logoblack_outfitify.png'
import blackprofileImage from './assets/profileblack_image.png'
import footerLogo from './assets/footer_logo.png'

const filters = [
  'All', 'Tops', 'Bottoms', 'Outerwear',
  'Dresses', 'Shoes', 'Accessories',
]

const outfitCategories = [
  'Casual',
  'Work',
  'Formal',
  'Party',
  'Everyday',
  'Sport',
]

function AddOutfitPage() {
  const editId = new URLSearchParams(window.location.search).get('edit')
  const isEditMode = Boolean(editId)

  const [wardrobeItems, setWardrobeItems] = useState([])
  const [loadingItems, setLoadingItems] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [activeCategory, setActiveCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [outfitName, setOutfitName] = useState('')
  const [outfitCategory, setOutfitCategory] = useState('Everyday')
  const [dragOver, setDragOver] = useState(false)
  const [message, setMessage] = useState('')
  const [showConfirm, setShowConfirm] = useState(false)

  // LOAD WARDROBE ITEMS AND EXISTING OUTFIT
  useEffect(() => {
    let mounted = true

    const loadPageData = async () => {
      try {
        setLoadingItems(true)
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

        const { data: items, error: itemsError } = await supabase
          .from('wardrobe_items')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        if (itemsError) throw itemsError
        if (!mounted) return

        const mappedItems = (items || []).map((item) => ({
          ...item,
          image: item.image_url,
          emoji: '👕',
        }))

        setWardrobeItems(mappedItems)

        // LOAD EXISTING OUTFIT WHEN EDITING
        if (isEditMode) {
          const { data: outfit, error: outfitError } = await supabase
            .from('outfits')
            .select('*, outfit_items(wardrobe_item_id)')
            .eq('id', editId)
            .eq('user_id', user.id)
            .single()

          if (outfitError) throw outfitError
          if (!mounted) return

          setOutfitName(outfit.name || '')

          setOutfitCategory(
            outfitCategories.includes(outfit.occasion)
              ? outfit.occasion
              : 'Everyday'
          )

          setSelectedIds(
            (outfit.outfit_items || []).map(
              (relation) => relation.wardrobe_item_id
            )
          )
        }
      } catch (error) {
        console.error('Error loading outfit page:', error)

        if (mounted) {
          setMessage(error.message || 'Unable to load outfit data.')
        }
      } finally {
        if (mounted) setLoadingItems(false)
      }
    }

    loadPageData()

    return () => {
      mounted = false
    }
  }, [editId, isEditMode])

  // SELECTED ITEMS
  const selectedItems = useMemo(
    () =>
      selectedIds
        .map((id) =>
          wardrobeItems.find(
            (item) => String(item.id) === String(id)
          )
        )
        .filter(Boolean),
    [selectedIds, wardrobeItems]
  )

  // FILTER WARDROBE ITEMS
  const filteredItems = useMemo(
    () =>
      wardrobeItems.filter((item) => {
        const matchesCategory =
          activeCategory === 'All' ||
          item.category === activeCategory

        const matchesSearch =
          `${item.name} ${item.color || ''}`
            .toLowerCase()
            .includes(search.toLowerCase())

        return matchesCategory && matchesSearch
      }),
    [wardrobeItems, activeCategory, search]
  )

  // ADD ITEM TO CANVAS
  const addItem = (id) => {
    setMessage('')

    setSelectedIds((current) => {
      if (
        current.some(
          (selectedId) => String(selectedId) === String(id)
        )
      ) {
        return current
      }

      if (current.length >= 10) {
        setMessage('Your outfit can contain up to 10 items.')
        return current
      }

      return [...current, id]
    })
  }

  // REMOVE ITEM FROM CANVAS
  const removeItem = (id) => {
    setSelectedIds((current) =>
      current.filter(
        (selectedId) => String(selectedId) !== String(id)
      )
    )
  }

  // DRAG AND DROP
  const handleDrop = (event) => {
    event.preventDefault()
    setDragOver(false)

    const id = event.dataTransfer.getData('text/plain')

    if (id) addItem(id)
  }

  // CLEAR CANVAS
  const clearCanvas = () => {
    setSelectedIds([])
    setOutfitName('')
    setOutfitCategory('Everyday')
    setMessage('')
  }

  // VALIDATE FORM
  const handleSubmit = (event) => {
    event.preventDefault()

    if (!outfitName.trim()) {
      setMessage('Please enter an outfit name.')
      return
    }

    if (selectedItems.length < 1) {
      setMessage('Add at least one wardrobe item to your outfit.')
      return
    }

    if (!outfitCategory) {
      setMessage('Please select an outfit category.')
      return
    }

    setMessage('')
    setShowConfirm(true)
  }

  // SAVE NEW OUTFIT OR UPDATE EXISTING OUTFIT
  const confirmSave = async () => {
    if (saving) return

    setSaving(true)
    setMessage('')

    let createdOutfitId = null

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError) throw authError

      if (!user) {
        window.location.href = '/signin'
        return
      }

      const outfitData = {
        name: outfitName.trim(),
        occasion: outfitCategory,
        image_url:
          selectedItems.find((item) => item.image_url)?.image_url || null,
      }

      let outfitId = editId

      if (isEditMode) {
        // UPDATE OUTFIT NAME, CATEGORY AND IMAGE
        const { data: updatedOutfit, error: updateError } = await supabase
          .from('outfits')
          .update(outfitData)
          .eq('id', editId)
          .eq('user_id', user.id)
          .select('id')
          .single()

        if (updateError) throw updateError

        outfitId = updatedOutfit.id

        // REMOVE OLD OUTFIT ITEM RELATIONS
        const { error: deleteRelationsError } = await supabase
          .from('outfit_items')
          .delete()
          .eq('outfit_id', outfitId)

        if (deleteRelationsError) throw deleteRelationsError
      } else {
        // CREATE NEW OUTFIT
        const { data: outfit, error: insertError } = await supabase
          .from('outfits')
          .insert({
            user_id: user.id,
            ...outfitData,
            is_favorite: false,
          })
          .select()
          .single()

        if (insertError) throw insertError

        outfitId = outfit.id
        createdOutfitId = outfit.id
      }

      // SAVE CURRENT CANVAS ITEMS
      const relationRows = selectedItems.map((item) => ({
        outfit_id: outfitId,
        wardrobe_item_id: item.id,
      }))

      const { error: relationError } = await supabase
        .from('outfit_items')
        .insert(relationRows)

      if (relationError) throw relationError

      window.location.href = '/outfits'
    } catch (error) {
      console.error('Error saving outfit:', error)

      // CLEAN UP NEW OUTFIT IF ITS ITEM RELATIONS FAILED
      if (createdOutfitId) {
        await supabase
          .from('outfits')
          .delete()
          .eq('id', createdOutfitId)
      }

      setMessage(error.message || 'Unable to save outfit.')
      setShowConfirm(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="add-outfit-page">
      <header className="add-outfit-navbar">
        <a href="/" className="add-outfit-brand">
          <img src={blackLogo} alt="Outfitify" />
        </a>

        <nav className="add-outfit-nav-links">
          <a href="/wardrobe">WARDROBE</a>
          <a href="/outfits" className="active">OUTFITS</a>
          <a href="/plans">PLANS</a>
          <a href="/insights">INSIGHT</a>
        </nav>

        <a
          className="add-outfit-profile"
          href="/profile"
          aria-label="Profile"
        >
          <img src={blackprofileImage} alt="" />
        </a>
      </header>

      <main className="add-outfit-main">
        <div className="add-outfit-decoration add-outfit-decoration-one" />
        <div className="add-outfit-decoration add-outfit-decoration-two" />

        <div className="add-outfit-container">
          <a className="add-outfit-back" href="/outfits">
            <ArrowLeft size={17} /> Back to Outfits
          </a>

          <section className="add-outfit-heading">
            <h1>
              {isEditMode ? 'Edit' : 'Create'} <span>Outfit</span> Combination
              <Sparkles className="add-outfit-spark" size={27} />
            </h1>

            <p>
              {isEditMode
                ? 'Update your outfit combination and wardrobe items.'
                : 'Mix and match your clothes to create a new outfit.'}
            </p>
          </section>

          <div className="add-outfit-layout">
            {/* WARDROBE PANEL */}
            <section className="wardrobe-panel">
              <div className="panel-heading">
                <span className="panel-heading-icon">
                  <Shirt size={19} />
                </span>

                <h2>Your Wardrobe</h2>

                <span className="panel-count">
                  {wardrobeItems.length} items
                </span>
              </div>

              <label className="wardrobe-item-search">
                <Search size={17} />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search items..."
                />
              </label>

              <div
                className="wardrobe-category-tabs"
                role="tablist"
                aria-label="Wardrobe categories"
              >
                {filters.map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === filter}
                    className={activeCategory === filter ? 'active' : ''}
                    onClick={() => setActiveCategory(filter)}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              <div className="wardrobe-items-grid">
                {loadingItems ? (
                  <div className="wardrobe-empty">
                    Loading wardrobe...
                  </div>
                ) : (
                  <>
                    {filteredItems.map((item) => {
                      const isSelected = selectedIds.some(
                        (id) => String(id) === String(item.id)
                      )

                      const isDisabled =
                        !isSelected && selectedIds.length >= 10

                      return (
                        <article
                          className={`wardrobe-item-card ${isSelected ? 'selected' : ''}`}
                          key={item.id}
                          draggable={!isSelected && !isDisabled}
                          onDragStart={(event) => {
                            event.dataTransfer.setData(
                              'text/plain',
                              String(item.id)
                            )

                            event.dataTransfer.effectAllowed = 'copy'
                          }}
                        >
                          <div className="wardrobe-item-visual">
                            {item.image ? (
                              <img src={item.image} alt={item.name} />
                            ) : (
                              <span className="wardrobe-item-emoji">
                                {item.emoji}
                              </span>
                            )}
                          </div>

                          <div className="wardrobe-item-info">
                            <strong title={item.name}>
                              {item.name}
                            </strong>

                            <small>{item.category}</small>
                          </div>

                          <button
                            type="button"
                            className="wardrobe-item-add"
                            disabled={isDisabled}
                            onClick={() =>
                              isSelected
                                ? removeItem(item.id)
                                : addItem(item.id)
                            }
                            aria-label={
                              isSelected
                                ? `Remove ${item.name}`
                                : `Add ${item.name}`
                            }
                            title={
                              isSelected
                                ? 'Remove from outfit'
                                : 'Add to outfit'
                            }
                          >
                            {isSelected
                              ? <Check size={17} />
                              : <Plus size={18} />}
                          </button>
                        </article>
                      )
                    })}

                    {filteredItems.length === 0 && (
                      <div className="wardrobe-empty">
                        No wardrobe items found.
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>

            {/* OUTFIT CANVAS PANEL */}
            <section className="outfit-canvas-panel">
              <div className="panel-heading">
                <span className="panel-heading-icon">
                  <Layers3 size={19} />
                </span>

                <h2>Outfit Canvas</h2>

                <span className="canvas-counter">
                  {selectedIds.length} / 10
                </span>
              </div>

              <div
                className={`outfit-canvas-dropzone ${dragOver ? 'drag-over' : ''}`}
                onDragOver={(event) => {
                  event.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                {selectedItems.length === 0 ? (
                  <div className="canvas-empty">
                    <div className="canvas-empty-icon">
                      <Footprints size={34} />
                    </div>

                    <strong>Your outfit starts here</strong>

                    <p>
                      Drag items from Your Wardrobe or click the + button to add them.
                    </p>

                    <span>Choose 1–10 items</span>
                  </div>
                ) : (
                  <div className="canvas-items-grid">
                    {selectedItems.map((item, index) => (
                      <article className="canvas-item-card" key={item.id}>
                        <div className="canvas-item-visual">
                          {item.image ? (
                            <img src={item.image} alt={item.name} />
                          ) : (
                            <span>{item.emoji || '👕'}</span>
                          )}

                          <button
                            type="button"
                            className="canvas-remove-item"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.name}`}
                            title="Remove item"
                          >
                            <X size={15} />
                          </button>

                          <span className="canvas-item-number">
                            {index + 1}
                          </span>
                        </div>

                        <strong>{item.name}</strong>
                        <small>{item.category}</small>
                      </article>
                    ))}

                    {selectedIds.length < 10 && (
                      <div className="canvas-add-hint">
                        <Plus size={22} />
                        <span>Drop or add more items</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* OUTFIT NAME AND CATEGORY FORM */}
              <form className="outfit-save-form" onSubmit={handleSubmit}>
                <label htmlFor="outfit-name">
                  Outfit Name <span>*</span>
                </label>

                <input
                  id="outfit-name"
                  value={outfitName}
                  onChange={(event) => setOutfitName(event.target.value)}
                  placeholder="e.g. Casual Day Out"
                  maxLength={60}
                />

                <label
                  htmlFor="outfit-category"
                  className="outfit-category-label"
                >
                  Outfit Category <span>*</span>
                </label>

                <div className="outfit-category-input-wrapper">
                  <select
                    id="outfit-category"
                    value={outfitCategory}
                    onChange={(event) =>
                      setOutfitCategory(event.target.value)
                    }
                    disabled={saving}
                  >
                    {outfitCategories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>

                  <ChevronDown size={17} aria-hidden="true" />
                </div>

                <div className="outfit-form-feedback" aria-live="polite">
                  {message ||
                    (selectedIds.length === 10
                      ? 'You have reached the 10-item limit.'
                      : `${selectedIds.length} item${selectedIds.length === 1 ? '' : 's'} selected`)}
                </div>

                <div className="outfit-form-actions">
                  <button
                    type="button"
                    className="outfit-clear-button"
                    onClick={clearCanvas}
                  >
                    <Trash2 size={16} /> Clear
                  </button>

                  <button
                    type="submit"
                    className="outfit-save-button"
                    disabled={
                      !outfitName.trim() ||
                      selectedIds.length === 0 ||
                      saving ||
                      loadingItems
                    }
                  >
                    <Save size={16} />
                    {isEditMode ? 'Save Changes' : 'Save Outfit'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        </div>
      </main>

      {/* SAVE CONFIRMATION */}
      {showConfirm && (
        <div
          className="outfit-confirm-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowConfirm(false)
            }
          }}
        >
          <div className="outfit-confirm-modal">
            <div className="outfit-confirm-icon">
              <Save size={23} />
            </div>

            <h2>{isEditMode ? 'Save Changes?' : 'Save Outfit?'}</h2>

            <p>
              {isEditMode
                ? 'Are you sure you want to update this outfit with the selected items and category?'
                : 'Are you sure you want to save this new outfit?'}
            </p>

            <div className="outfit-confirm-actions">
              <button
                type="button"
                className="outfit-confirm-cancel"
                disabled={saving}
                onClick={() => setShowConfirm(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="outfit-confirm-save"
                disabled={saving}
                onClick={confirmSave}
              >
                {saving ? 'Saving...' : 'Yes, Save'}
              </button>
            </div>
          </div>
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

export default AddOutfitPage
