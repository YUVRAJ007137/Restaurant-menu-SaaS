import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'
import { Shield, Users, Database, Clock, AlertTriangle } from 'lucide-react'

export default async function AdminPlatformPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const [
    { data: profiles },
    { data: restaurants },
    { data: orders },
    { data: menuItems },
    { data: categories },
  ] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('restaurants').select('id, name, slug, owner_id, created_at'),
    supabase.from('orders').select('id, restaurant_id, status, created_at'),
    supabase.from('menu_items').select('id, restaurant_id', { count: 'exact' }),
    supabase.from('categories').select('id', { count: 'exact' }),
  ])

  const allProfiles = profiles || []
  const allRestaurants = restaurants || []
  const allOrders = orders || []

  // Restaurant owner lookup
  const restaurantByOwner: Record<string, { name: string; slug: string }> = {}
  allRestaurants.forEach((r) => {
    if (r.owner_id) restaurantByOwner[r.owner_id] = { name: r.name, slug: r.slug }
  })

  // Restaurants with no menu items (potential churn)
  const restaurantsWithItems = new Set(menuItems?.map((m) => m.restaurant_id) || [])
  const emptyRestaurants = allRestaurants.filter((r) => !restaurantsWithItems.has(r.id))

  // Stuck orders (pending for more than 30 minutes)
  const thirtyMinsAgo = new Date(Date.now() - 30 * 60000)
  const stuckOrders = allOrders.filter(
    (o) => o.status === 'pending' && new Date(o.created_at) < thirtyMinsAgo
  )

  return (
    <div className="p-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Platform Health</h1>
        <p className="text-gray-400 mt-1">System status, user management, and alerts</p>
      </div>

      {/* Alerts Section */}
      {(stuckOrders.length > 0 || emptyRestaurants.length > 0) && (
        <div className="mb-8 space-y-3">
          {stuckOrders.length > 0 && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-bold text-yellow-300">
                  {stuckOrders.length} stuck order{stuckOrders.length > 1 ? 's' : ''}
                </p>
                <p className="text-xs text-yellow-400/70 mt-0.5">
                  Orders pending for over 30 minutes. The restaurant owner may not be monitoring their dashboard.
                </p>
              </div>
            </div>
          )}

          {emptyRestaurants.length > 0 && (
            <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-orange-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-bold text-orange-300">
                  {emptyRestaurants.length} restaurant{emptyRestaurants.length > 1 ? 's' : ''} with empty menus
                </p>
                <p className="text-xs text-orange-400/70 mt-0.5">
                  These restaurants registered but haven't added any menu items yet. Consider sending an onboarding email.
                </p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {emptyRestaurants.map((r) => (
                    <span key={r.id} className="text-xs bg-orange-500/20 text-orange-300 px-2 py-1 rounded-md">
                      {r.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Platform Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 text-center">
          <Database className="w-6 h-6 text-violet-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{menuItems?.length || 0}</p>
          <p className="text-xs text-gray-500 mt-1">Menu Items</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 text-center">
          <Database className="w-6 h-6 text-blue-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{categories?.length || 0}</p>
          <p className="text-xs text-gray-500 mt-1">Categories</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 text-center">
          <Users className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{allProfiles.length}</p>
          <p className="text-xs text-gray-500 mt-1">Registered Users</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 text-center">
          <Clock className="w-6 h-6 text-orange-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{stuckOrders.length}</p>
          <p className="text-xs text-gray-500 mt-1">Stuck Orders</p>
        </div>
      </div>

      {/* User Management */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
        <h2 className="text-lg font-bold text-white mb-5">Registered Users</h2>
        <div className="space-y-3">
          {allProfiles.map((profile) => {
            const restaurant = restaurantByOwner[profile.id]
            return (
              <div key={profile.id} className="flex items-center justify-between p-4 bg-gray-800/30 rounded-xl hover:bg-gray-800/50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    profile.role === 'super_admin'
                      ? 'bg-gradient-to-br from-violet-500 to-purple-600'
                      : 'bg-gradient-to-br from-gray-600 to-gray-700'
                  }`}>
                    {profile.role === 'super_admin' ? (
                      <Shield className="w-5 h-5 text-white" />
                    ) : (
                      <Users className="w-5 h-5 text-white" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-white text-sm">{profile.email}</p>
                    <p className="text-xs text-gray-500">
                      {restaurant ? `${restaurant.name} (/${restaurant.slug})` : 'No restaurant'}
                      {' • '}Joined {new Date(profile.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <span className={`text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wider ${
                  profile.role === 'super_admin'
                    ? 'bg-violet-500/20 text-violet-400'
                    : 'bg-gray-500/20 text-gray-400'
                }`}>
                  {profile.role === 'super_admin' ? 'Admin' : 'Owner'}
                </span>
              </div>
            )
          })}
        </div>

        {allProfiles.length === 0 && (
          <p className="text-gray-500 text-sm text-center py-8">No users registered yet</p>
        )}
      </div>
    </div>
  )
}
