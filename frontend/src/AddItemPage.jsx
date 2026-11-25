import footerLogo from './assets/footer_logo.png'
import blackprofileImage from './assets/profileblack_image.png'

import { useRef, useState } from 'react'
import {
  ArrowLeft,
  Sparkles,
  Camera,
  Plus,
  Upload,
  UserRound,
  X,
} from 'lucide-react'

import './AddItemPage.css'
import blackLogo from './assets/logoblack_outfitify.png'

const categories = [
  'Tops',
  'Bottoms',
  'Outerwear',
  'Dresses',
  'Shoes',
  'Accessories',
]

const seasons = [
  'Spring',
  'Summer',
  'Autumn',
  'Winter',
  'All Season',
]

const occasions = [
  'Casual',
  'Formal',
  'Work',
  'Party',
  'Everyday',
  'Sport',
]

function AddItemPage() {
  const fileInputRef = useRef(null)

  const [image, setImage] = useState(null)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    itemName: '',
    category: '',
    color: '',
    season: '',
    occasion: '',
  })

  // Handle form input changes
  const handleInputChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Handle image upload
  const handleImageChange = (event) => {
    const file = event.target.files?.[0]

    if (!file) return

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Please upload a JPG or PNG image.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must not exceed 5 MB.')
      event.target.value = ''
      return
    }

    setError('')

    const reader = new FileReader()

    reader.onload = () => {
      setImage(reader.result)
    }

    reader.onerror = () => {
      setError('Unable to read this image. Please try again.')
    }

    reader.readAsDataURL(file)
  }

  // Handle drag and drop
  const handleDrop = (event) => {
    event.preventDefault()

    const file = event.dataTransfer.files?.[0]

    if (!file) return

    handleImageChange({
      target: {
        files: [file],
        value: '',
      },
    })
  }

  // Remove selected image
  const handleRemoveImage = (event) => {
    event.stopPropagation()

    setImage(null)
    setError('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Save new clothing item
  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')

    if (!image) {
      setError('Please upload a photo of your clothing item.')
      return
    }

    const newItem = {
      id: Date.now(),
      name: formData.itemName.trim(),
      category: formData.category,
      color: formData.color.trim(),
      season: formData.season,
      occasion: formData.occasion,
      image: image,
      favorite: false,
    }

    try {
      const savedItems = JSON.parse(
        localStorage.getItem('outfitifyItems') || '[]'
      )

      if (!Array.isArray(savedItems)) {
        throw new Error('Invalid saved item data')
      }

      localStorage.setItem(
        'outfitifyItems',
        JSON.stringify([...savedItems, newItem])
      )

      window.location.href = '/wardrobe'
    } catch (error) {
      console.error('Error saving item:', error)

      setError(
        'Unable to save this item. Please try a smaller image.'
      )
    }
  }

  // Cancel and return to Wardrobe
  const handleCancel = () => {
    window.location.href = '/wardrobe'
  }

  return (
    <div className="add-item-page">

      {/* NAVBAR */}
      <header className="add-item-navbar">

        <a href="/" className="add-item-brand">
          <img src={blackLogo} alt="Outfitify" />
        </a>

        <nav className="add-item-nav-links">
          <a href="/wardrobe" className="active">
            WARDROBE
          </a>

          <a href="/outfits">OUTFITS</a>
          <a href="/plans">PLANS</a>
          <a href="/insights">INSIGHT</a>
        </nav>

        <a className="profile-button" href="/profile" aria-label="Profile"><img src={blackprofileImage} alt="Profile" /></a>

      </header>

      {/* MAIN CONTENT */}
      <main className="add-item-main">

        <div className="add-item-decoration decoration-one" />
        <div className="add-item-decoration decoration-two" />

        <div className="add-item-container">

          {/* PAGE HEADING */}
          <a href="/wardrobe" className="back-to-wardrobe">
            <ArrowLeft size={17} />
            <span>Back to Wardrobe</span>
          </a>

          <div className="add-item-heading">

            <h1>
              Add New <span>Clothing</span> Item
              <Sparkles className="heading-spark" size={27} />
            </h1>

            <p>
              Keep your wardrobe organized by adding new items.
            </p>

          </div>

          {/* ADD ITEM FORM */}
          <form
            className="add-item-form"
            onSubmit={handleSubmit}
          >

            {/* IMAGE UPLOAD SECTION */}
            <section className="photo-upload-card">

              <div
                className={`photo-upload-area ${
                  image ? 'has-image' : ''
                }`}
                onDragOver={(event) => event.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    fileInputRef.current?.click()
                  }
                }}
                aria-label="Upload clothing photo"
              >

                {image ? (

                  <div className="image-preview">

                    <img
                      src={image}
                      alt="Clothing item preview"
                    />

                    <button
                      type="button"
                      className="remove-image-button"
                      aria-label="Remove image"
                      onClick={handleRemoveImage}
                    >
                      <X size={18} />
                    </button>

                  </div>

                ) : (

                  <div className="upload-placeholder">

                    <div className="upload-camera-icon">

                      <Camera
                        size={58}
                        strokeWidth={1.8}
                      />

                      <span className="camera-plus">
                        <Plus size={23} />
                      </span>

                    </div>

                    <h3>Upload Photo</h3>

                    <p>
                      Drag and drop your image here
                      <br />
                      or click to browse
                    </p>

                    <span className="choose-file-button">
                      <Upload size={17} />
                      Choose File
                    </span>

                  </div>

                )}

              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleImageChange}
                hidden
              />

              <p className="upload-supported">
                Supported formats: JPG, PNG (max 5MB)
              </p>

            </section>

            {/* ITEM DETAILS SECTION */}
            <section className="item-details-card">

              {/* ITEM NAME */}
              <div className="form-field">

                <label htmlFor="itemName">
                  Item Name <span>*</span>
                </label>

                <input
                  id="itemName"
                  name="itemName"
                  type="text"
                  placeholder="e.g. Knit Sweater"
                  value={formData.itemName}
                  onChange={handleInputChange}
                  required
                />

              </div>

              {/* CATEGORY */}
              <div className="form-field">

                <label htmlFor="category">
                  Category <span>*</span>
                </label>

                <select
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  required
                >
                  <option value="" disabled>
                    Select category
                  </option>

                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}

                </select>

              </div>

              {/* COLOR */}
              <div className="form-field">

                <label htmlFor="color">
                  Color <span>*</span>
                </label>

                <input
                  id="color"
                  name="color"
                  type="text"
                  placeholder="e.g. Cream, Black, Blue"
                  value={formData.color}
                  onChange={handleInputChange}
                  required
                />

              </div>

              {/* SEASON */}
              <div className="form-field">

                <label htmlFor="season">
                  Season <span>*</span>
                </label>

                <select
                  id="season"
                  name="season"
                  value={formData.season}
                  onChange={handleInputChange}
                  required
                >
                  <option value="" disabled>
                    Select season
                  </option>

                  {seasons.map((season) => (
                    <option key={season} value={season}>
                      {season}
                    </option>
                  ))}

                </select>

              </div>

              {/* OCCASION */}
              <div className="form-field">

                <label htmlFor="occasion">
                  Occasion <span>*</span>
                </label>

                <select
                  id="occasion"
                  name="occasion"
                  value={formData.occasion}
                  onChange={handleInputChange}
                  required
                >
                  <option value="" disabled>
                    Select occasion
                  </option>

                  {occasions.map((occasion) => (
                    <option key={occasion} value={occasion}>
                      {occasion}
                    </option>
                  ))}

                </select>

              </div>

              {/* ERROR MESSAGE */}
              {error && (
                <p className="add-item-error" role="alert">
                  {error}
                </p>
              )}

              {/* FORM ACTIONS */}
              <div className="add-item-actions">

                <button
                  type="button"
                  className="cancel-item-button"
                  onClick={handleCancel}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-item-button"
                >
                  Save Item
                </button>

              </div>

            </section>

          </form>

        </div>

      
      </main>

      {/* FOOTER SECTION */}
      <footer className="footer">
        <div className="footer-inner">

          {/* QUICK LINKS */}
          <div className="footer-column">
            <h3>QUICK LINKS</h3>

            <a href="/">Home</a>
            <a href="/wardrobe">Wardrobe</a>
            <a href="/outfits">Outfits</a>
            <a href="/plans">Plans</a>
            <a href="/insights">Insights</a>
          </div>

          {/* ACCOUNT */}
          <div className="footer-column">
            <h3>ACCOUNT</h3>

            <a href="/login">Login</a>
            <a href="/signup">Sign Up</a>
          </div>

          {/* INFORMATION */}
          <div className="footer-column">
            <h3>INFORMATION</h3>

            <a href="/about">About Outfitify</a>
            <a href="/privacy">Privacy Policy</a>
          </div>

          {/* FOOTER BRAND */}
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

        {/* COPYRIGHT */}
        <div className="footer-bottom">
          <p>
            © 2026 Outfitify. All rights reserved.
          </p>
        </div>
      </footer>

    </div>
  )
}

export default AddItemPage