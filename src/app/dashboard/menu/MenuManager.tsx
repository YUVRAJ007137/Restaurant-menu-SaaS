'use client'

import { useState, useRef } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { X, Trash2, Pencil, ImagePlus } from 'lucide-react'

interface Category {
  id: string
  restaurant_id: string
  name: string
  sort_order: number
}

interface MenuItem {
  id: string
  restaurant_id: string
  category_id: string
  name: string
  description: string | null
  price: number
  image_url: string | null
  is_available: boolean
  is_veg: boolean
  sort_order: number
}

const emptyForm = {
  name: '',
  description: '',
  price: '',
  category_id: '',
  is_veg: false,
  is_available: true,
}

export default function MenuManager({
  initialCategories,
  initialItems,
  restaurantId,
}: {
  initialCategories: Category[]
  initialItems: MenuItem[]
  restaurantId: string
}) {
  const supabase = createClient()
  const router = useRouter()

  const [categories, setCategories] = useState<Category[]>(initialCategories)
  const [items, setItems] = useState<MenuItem[]>(initialItems)
  const [newCategoryName, setNewCategoryName] = useState('')

  // Modal state
  const [showModal, setShowModal] = useState(false)
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Delete category
  const [deletingCatId, setDeletingCatId] = useState<string | null>(null)

  /* ───── Categories ───── */

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCategoryName.trim()) return

    const { data, error } = await supabase
      .from('categories')
      .insert([{ restaurant_id: restaurantId, name: newCategoryName }])
      .select()
      .single()

    if (!error && data) {
      setCategories([...categories, data])
      setNewCategoryName('')
    }
  }

  const handleDeleteCategory = async (catId: string) => {
    const itemsInCategory = items.filter((i) => i.category_id === catId)
    if (itemsInCategory.length > 0) {
      alert('Cannot delete a category that has menu items. Remove the items first.')
      return
    }
    setDeletingCatId(catId)
    const { error } = await supabase.from('categories').delete().eq('id', catId)
    if (!error) {
      setCategories(categories.filter((c) => c.id !== catId))
    }
    setDeletingCatId(null)
  }

  /* ───── Menu Item Modal ───── */

  const openAddModal = () => {
    setEditingItem(null)
    setForm({ ...emptyForm, category_id: categories[0]?.id || '' })
    setImageFile(null)
    setImagePreview(null)
    setShowModal(true)
  }

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item)
    setForm({
      name: item.name,
      description: item.description || '',
      price: String(item.price),
      category_id: item.category_id,
      is_veg: item.is_veg,
      is_available: item.is_available,
    })
    setImageFile(null)
    setImagePreview(item.image_url)
    setShowModal(true)
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setImageFile(file)
      setImagePreview(URL.createObjectURL(file))
    }
  }

  const uploadImage = async (file: File): Promise<string | null> => {
    const ext = file.name.split('.').pop()
    const fileName = `${restaurantId}/${Date.now()}.${ext}`

    const { error } = await supabase.storage
      .from('menu-images')
      .upload(fileName, file, { cacheControl: '3600', upsert: false })

    if (error) {
      console.error('Upload error:', error)
      return null
    }

    const { data } = supabase.storage.from('menu-images').getPublicUrl(fileName)
    return data.publicUrl
  }

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    let image_url = editingItem?.image_url || null

    // Upload image if a new one was selected
    if (imageFile) {
      const url = await uploadImage(imageFile)
      if (url) image_url = url
    }

    const payload = {
      restaurant_id: restaurantId,
      category_id: form.category_id,
      name: form.name,
      description: form.description || null,
      price: parseFloat(form.price),
      image_url,
      is_veg: form.is_veg,
      is_available: form.is_available,
    }

    if (editingItem) {
      // Update
      const { data, error } = await supabase
        .from('menu_items')
        .update(payload)
        .eq('id', editingItem.id)
        .select()
        .single()

      if (!error && data) {
        setItems(items.map((i) => (i.id === data.id ? data : i)))
      }
    } else {
      // Insert
      const { data, error } = await supabase
        .from('menu_items')
        .insert([payload])
        .select()
        .single()

      if (!error && data) {
        setItems([...items, data])
      }
    }

    setSaving(false)
    setShowModal(false)
    router.refresh()
  }

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Delete this item permanently?')) return
    const { error } = await supabase.from('menu_items').delete().eq('id', itemId)
    if (!error) {
      setItems(items.filter((i) => i.id !== itemId))
      router.refresh()
    }
  }

  const handleToggleAvailability = async (item: MenuItem) => {
    const { data, error } = await supabase
      .from('menu_items')
      .update({ is_available: !item.is_available })
      .eq('id', item.id)
      .select()
      .single()

    if (!error && data) {
      setItems(items.map((i) => (i.id === data.id ? data : i)))
    }
  }

  return (
    <div className="space-y-8">
      {/* ── Categories Section ── */}
      <div className="bg-white p-6 rounded-xl border shadow-sm">
        <h2 className="text-xl font-semibold mb-4">1. Categories</h2>
        <form onSubmit={handleAddCategory} className="flex gap-4 mb-6">
          <input
            type="text"
            placeholder="New Category Name (e.g. Starters, Main Course)"
            className="flex-1 border rounded-md px-4 py-2 outline-none focus:ring-2 focus:ring-black"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
          />
          <button
            type="submit"
            className="bg-black text-white px-6 py-2 rounded-md hover:bg-gray-800 font-medium"
          >
            Add
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {categories.length === 0 && (
            <p className="text-gray-400 text-sm italic">
              No categories yet. Add one to start adding menu items.
            </p>
          )}
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-gray-100 px-4 py-2 rounded-md text-sm font-medium border border-gray-200 flex items-center gap-2 group"
            >
              {cat.name}
              <button
                onClick={() => handleDeleteCategory(cat.id)}
                disabled={deletingCatId === cat.id}
                className="text-gray-400 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100"
                title="Delete category"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* ── Menu Items Section ── */}
      <div className="bg-white p-6 rounded-xl border shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold">2. Menu Items</h2>
          <button
            onClick={openAddModal}
            disabled={categories.length === 0}
            className="bg-black text-white px-4 py-2 rounded-md hover:bg-gray-800 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            + Add New Item
          </button>
        </div>

        {items.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-gray-200 rounded-lg text-gray-500 bg-gray-50">
            No menu items yet.
            <br />
            {categories.length === 0
              ? 'Add a category first.'
              : "Click '+ Add New Item' to begin."}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => {
              const categoryName = categories.find((c) => c.id === item.category_id)?.name
              return (
                <div
                  key={item.id}
                  className={`border p-4 rounded-lg flex flex-col gap-2 relative group hover:border-gray-400 transition-colors ${!item.is_available ? 'opacity-60' : ''}`}
                >
                  {/* Image */}
                  {item.image_url && (
                    <div className="w-full h-36 rounded-md overflow-hidden mb-2 bg-gray-100">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="text-xs text-gray-400 uppercase font-bold tracking-wider">
                    {categoryName}
                  </div>
                  <div className="flex justify-between items-start">
                    <h3 className="font-semibold text-lg">{item.name}</h3>
                    <span className="font-bold bg-gray-100 px-2 py-1 rounded text-sm">
                      Rs. {item.price}
                    </span>
                  </div>
                  {item.description && (
                    <p className="text-sm text-gray-500 line-clamp-2">{item.description}</p>
                  )}

                  <div className="mt-auto pt-4 flex items-center gap-2">
                    <span
                      className={`text-xs px-2 py-1 rounded-full font-medium ${item.is_veg ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}
                    >
                      {item.is_veg ? 'Veg' : 'Non-Veg'}
                    </span>
                    {!item.is_available && (
                      <span className="text-xs px-2 py-1 rounded-full font-medium bg-gray-200 text-gray-800">
                        Out of Stock
                      </span>
                    )}

                    {/* Actions */}
                    <div className="ml-auto flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleToggleAvailability(item)}
                        className="text-xs px-2 py-1 border rounded hover:bg-gray-100"
                        title={item.is_available ? 'Mark unavailable' : 'Mark available'}
                      >
                        {item.is_available ? 'Hide' : 'Show'}
                      </button>
                      <button
                        onClick={() => openEditModal(item)}
                        className="p-1.5 border rounded hover:bg-gray-100"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-1.5 border rounded hover:bg-red-50 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Modal ── */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b">
              <h3 className="text-xl font-bold">
                {editingItem ? 'Edit Menu Item' : 'Add Menu Item'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="p-6 space-y-5">
              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium mb-2">Item Image</label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed rounded-lg cursor-pointer hover:border-gray-400 transition-colors flex items-center justify-center h-40 bg-gray-50 overflow-hidden"
                >
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center text-gray-400">
                      <ImagePlus className="w-8 h-8 mx-auto mb-2" />
                      <p className="text-sm">Click to upload</p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </div>

              {/* Name */}
              <div>
                <label className="block text-sm font-medium mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  className="w-full border rounded-md px-4 py-2 outline-none focus:ring-2 focus:ring-black"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Butter Chicken"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  rows={2}
                  className="w-full border rounded-md px-4 py-2 outline-none focus:ring-2 focus:ring-black resize-none"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Tender chicken in rich tomato gravy..."
                />
              </div>

              {/* Price + Category Row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Price (Rs. ) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    className="w-full border rounded-md px-4 py-2 outline-none focus:ring-2 focus:ring-black"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="299"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Category *</label>
                  <select
                    required
                    className="w-full border rounded-md px-4 py-2 outline-none focus:ring-2 focus:ring-black bg-white"
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Toggles */}
              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-green-600"
                    checked={form.is_veg}
                    onChange={(e) => setForm({ ...form, is_veg: e.target.checked })}
                  />
                  <span className="text-sm font-medium">Vegetarian</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-black"
                    checked={form.is_available}
                    onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
                  />
                  <span className="text-sm font-medium">Available</span>
                </label>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-black text-white py-3 rounded-md hover:bg-gray-800 font-medium disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingItem ? 'Update Item' : 'Add Item'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
