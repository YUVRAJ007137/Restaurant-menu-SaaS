'use client'

import { useState, useRef } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { ImagePlus, Check } from 'lucide-react'

interface Restaurant {
  id: string
  owner_id: string
  name: string
  slug: string
  logo_url: string | null
  created_at: string
}

export default function SettingsForm({ restaurant }: { restaurant: Restaurant }) {
  const supabase = createClient()
  const router = useRouter()

  const [name, setName] = useState(restaurant.name)
  const [slug, setSlug] = useState(restaurant.slug)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(restaurant.logo_url)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setLogoFile(file)
      setLogoPreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaved(false)

    let logo_url = restaurant.logo_url

    if (logoFile) {
      const ext = logoFile.name.split('.').pop()
      const fileName = `${restaurant.id}/logo.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('menu-images')
        .upload(fileName, logoFile, { cacheControl: '3600', upsert: true })

      if (!uploadError) {
        const { data } = supabase.storage.from('menu-images').getPublicUrl(fileName)
        logo_url = data.publicUrl
      }
    }

    const { error } = await supabase
      .from('restaurants')
      .update({ name, slug, logo_url })
      .eq('id', restaurant.id)

    setSaving(false)

    if (!error) {
      setSaved(true)
      router.refresh()
      setTimeout(() => setSaved(false), 3000)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border shadow-sm p-6 space-y-6">
      {/* Logo */}
      <div>
        <label className="block text-sm font-medium mb-2">Restaurant Logo</label>
        <div className="flex items-center gap-6">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="w-24 h-24 rounded-xl border-2 border-dashed cursor-pointer hover:border-gray-400 transition-colors flex items-center justify-center overflow-hidden bg-gray-50"
          >
            {logoPreview ? (
              <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
            ) : (
              <ImagePlus className="w-8 h-8 text-gray-300" />
            )}
          </div>
          <div className="text-sm text-gray-500">
            <p>Click to upload a logo.</p>
            <p className="text-xs text-gray-400 mt-1">Recommended: 512×512px, PNG or JPG.</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleLogoChange}
            className="hidden"
          />
        </div>
      </div>

      {/* Restaurant Name */}
      <div>
        <label className="block text-sm font-medium mb-1">Restaurant Name</label>
        <input
          type="text"
          required
          className="w-full border rounded-md px-4 py-2 outline-none focus:ring-2 focus:ring-black"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      {/* Slug */}
      <div>
        <label className="block text-sm font-medium mb-1">Menu URL Slug</label>
        <div className="flex items-center border rounded-md px-3 bg-white focus-within:ring-2 focus-within:ring-black">
          <span className="text-gray-400 mr-1 text-sm">/menu/</span>
          <input
            type="text"
            required
            pattern="^[a-z0-9]+(-[a-z0-9]+)*$"
            title="Only lowercase letters, numbers, and hyphens"
            className="py-2 bg-transparent outline-none flex-1"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          />
        </div>
        <p className="text-xs text-gray-400 mt-1">Only lowercase letters, numbers, and hyphens.</p>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={saving}
        className="bg-black text-white px-6 py-3 rounded-md hover:bg-gray-800 font-medium disabled:opacity-50 flex items-center gap-2"
      >
        {saving ? 'Saving...' : saved ? (
          <>
            <Check className="w-4 h-4" /> Saved!
          </>
        ) : 'Save Changes'}
      </button>
    </form>
  )
}
