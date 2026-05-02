import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'
import RestaurantsList from './RestaurantsList'

export default async function AdminRestaurantsPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const [{ data: restaurants }, { data: profiles }, { data: orders }] = await Promise.all([
    supabase.from('restaurants').select('*').order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, email'),
    supabase.from('orders').select('restaurant_id, total_amount, created_at'),
  ])

  // Build email lookup
  const emailMap: Record<string, string> = {}
  profiles?.forEach((p) => { emailMap[p.id] = p.email || '' })

  // Build stats per restaurant
  const restaurantStats: Record<string, { orderCount: number; revenue: number; lastOrder: string | null }> = {}
  orders?.forEach((order) => {
    if (!restaurantStats[order.restaurant_id]) {
      restaurantStats[order.restaurant_id] = { orderCount: 0, revenue: 0, lastOrder: null }
    }
    restaurantStats[order.restaurant_id].orderCount++
    restaurantStats[order.restaurant_id].revenue += Number(order.total_amount)
    if (!restaurantStats[order.restaurant_id].lastOrder || order.created_at > restaurantStats[order.restaurant_id].lastOrder!) {
      restaurantStats[order.restaurant_id].lastOrder = order.created_at
    }
  })

  const restaurantsWithEmail = (restaurants || []).map((r) => ({
    ...r,
    ownerEmail: emailMap[r.owner_id] || '—',
  }))

  // Summary stats
  const totalRestaurants = restaurantsWithEmail.length
  const activeRestaurants = restaurantsWithEmail.filter((r) => restaurantStats[r.id]?.orderCount > 0).length
  const totalPlatformRevenue = Object.values(restaurantStats).reduce((sum, s) => sum + s.revenue, 0)

  return (
    <div className="p-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Restaurant Management</h1>
        <p className="text-gray-400 mt-1">Monitor and manage all restaurants on the platform</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
            <span className="text-violet-400 font-bold text-lg">{totalRestaurants}</span>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">Total</p>
            <p className="text-sm text-white font-medium">Registered</p>
          </div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
            <span className="text-emerald-400 font-bold text-lg">{activeRestaurants}</span>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">Active</p>
            <p className="text-sm text-white font-medium">With Orders</p>
          </div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
            <span className="text-orange-400 font-bold text-lg">{totalRestaurants - activeRestaurants}</span>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">Inactive</p>
            <p className="text-sm text-white font-medium">No Orders Yet</p>
          </div>
        </div>
      </div>

      <RestaurantsList
        restaurants={restaurantsWithEmail}
        stats={restaurantStats}
      />
    </div>
  )
}
