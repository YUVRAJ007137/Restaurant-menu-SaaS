'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Store, Trash2, ExternalLink, Search, MoreVertical } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface Restaurant {
  id: string
  name: string
  slug: string
  logo_url: string | null
  created_at: string
  owner_id: string
  ownerEmail: string
}

export default function RestaurantsList({
  restaurants,
  stats,
}: {
  restaurants: Restaurant[]
  stats: Record<string, { orderCount: number; revenue: number; lastOrder: string | null }>
}) {
  const [search, setSearch] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)
  const router = useRouter()

  const filtered = restaurants.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.slug.toLowerCase().includes(search.toLowerCase()) ||
      r.ownerEmail?.toLowerCase().includes(search.toLowerCase())
  )

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`⚠️ DELETE "${name}"?\n\nThis will permanently remove:\n• All menu items\n• All orders\n• All tables & QR codes\n\nThis action cannot be undone.`)) return

    setDeleting(id)
    const supabase = createClient()
    const { error } = await supabase.from('restaurants').delete().eq('id', id)

    if (error) {
      alert(`Failed to delete: ${error.message}`)
    } else {
      router.refresh()
    }
    setDeleting(null)
  }

  const getTimeAgo = (date: string | null) => {
    if (!date) return 'Never'
    const diffMs = Date.now() - new Date(date).getTime()
    const diffDays = Math.floor(diffMs / 86400000)
    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays}d ago`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
    return `${Math.floor(diffDays / 30)}mo ago`
  }

  return (
    <div>
      {/* Search */}
      <div className="relative mb-5">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
        <input
          type="text"
          placeholder="Search by name, slug, or owner email..."
          className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-500 outline-none focus:border-violet-500/50 transition-colors"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Restaurant Cards */}
      <div className="space-y-3">
        {filtered.map((r) => {
          const rStats = stats[r.id] || { orderCount: 0, revenue: 0, lastOrder: null }
          const isActive = rStats.orderCount > 0

          return (
            <div key={r.id} className="bg-gray-900 border border-gray-800 rounded-2xl p-5 hover:border-gray-700 transition-colors">
              <div className="flex items-start justify-between">
                {/* Left: Restaurant Info */}
                <div className="flex items-start gap-4">
                  {r.logo_url ? (
                    <img src={r.logo_url} alt={r.name} className="w-12 h-12 rounded-xl object-cover" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                      <Store className="w-6 h-6 text-white" />
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="font-bold text-white text-lg">{r.name}</h3>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                        isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-orange-500/20 text-orange-400'
                      }`}>
                        {isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-0.5">/{r.slug} • {r.ownerEmail}</p>
                    <p className="text-xs text-gray-600 mt-1">Joined {new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                </div>

                {/* Right: Stats + Actions */}
                <div className="flex items-center gap-6">
                  <div className="text-right hidden sm:block">
                    <p className="text-xs text-gray-500 uppercase">Orders</p>
                    <p className="font-bold text-white">{rStats.orderCount}</p>
                  </div>
                  <div className="text-right hidden sm:block">
                    <p className="text-xs text-gray-500 uppercase">Revenue</p>
                    <p className="font-bold text-emerald-400">Rs. {rStats.revenue.toLocaleString()}</p>
                  </div>
                  <div className="text-right hidden md:block">
                    <p className="text-xs text-gray-500 uppercase">Last Order</p>
                    <p className="text-sm text-gray-300">{getTimeAgo(rStats.lastOrder)}</p>
                  </div>

                  <div className="flex items-center gap-1">
                    <a
                      href={`/menu/${r.slug}`}
                      target="_blank"
                      className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
                      title="View Public Menu"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => handleDelete(r.id, r.name)}
                      disabled={deleting === r.id}
                      className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                      title="Delete Restaurant"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-500 bg-gray-900 border border-gray-800 rounded-2xl">
          <Store className="w-10 h-10 mx-auto mb-3 opacity-20" />
          <p className="text-sm">No restaurants found</p>
        </div>
      )}
    </div>
  )
}
