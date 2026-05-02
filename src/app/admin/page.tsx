import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'
import { Store, ShoppingCart, TrendingUp, Users, ArrowUpRight, ArrowDownRight, Clock } from 'lucide-react'
import Link from 'next/link'

export default async function AdminDashboard() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  // Fetch all platform data
  const [
    { data: restaurants },
    { data: orders },
    { count: userCount },
  ] = await Promise.all([
    supabase.from('restaurants').select('*'),
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
  ])

  const allOrders = orders || []
  const allRestaurants = restaurants || []

  // Calculate KPIs
  const totalRevenue = allOrders.reduce((sum, o) => sum + Number(o.total_amount), 0)

  // Today's metrics
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todaysOrders = allOrders.filter((o) => new Date(o.created_at) >= today)
  const todaysRevenue = todaysOrders.reduce((sum, o) => sum + Number(o.total_amount), 0)

  // Yesterday's metrics (for comparison)
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdaysOrders = allOrders.filter((o) => {
    const d = new Date(o.created_at)
    return d >= yesterday && d < today
  })
  const yesterdaysRevenue = yesterdaysOrders.reduce((sum, o) => sum + Number(o.total_amount), 0)

  // Growth percentages
  const orderGrowth = yesterdaysOrders.length > 0
    ? ((todaysOrders.length - yesterdaysOrders.length) / yesterdaysOrders.length * 100).toFixed(0)
    : todaysOrders.length > 0 ? '+100' : '0'
  const revenueGrowth = yesterdaysRevenue > 0
    ? ((todaysRevenue - yesterdaysRevenue) / yesterdaysRevenue * 100).toFixed(0)
    : todaysRevenue > 0 ? '+100' : '0'

  // Order status breakdown
  const statusCounts = {
    pending: allOrders.filter((o) => o.status === 'pending').length,
    preparing: allOrders.filter((o) => o.status === 'preparing').length,
    ready: allOrders.filter((o) => o.status === 'ready').length,
    delivered: allOrders.filter((o) => o.status === 'delivered' || o.status === 'done').length,
  }

  // Top restaurants by revenue
  const revenueByRestaurant: Record<string, { name: string; slug: string; revenue: number; orders: number }> = {}
  allOrders.forEach((order) => {
    const restaurant = allRestaurants.find((r) => r.id === order.restaurant_id)
    if (!restaurant) return
    if (!revenueByRestaurant[restaurant.id]) {
      revenueByRestaurant[restaurant.id] = { name: restaurant.name, slug: restaurant.slug, revenue: 0, orders: 0 }
    }
    revenueByRestaurant[restaurant.id].revenue += Number(order.total_amount)
    revenueByRestaurant[restaurant.id].orders++
  })
  const topRestaurants = Object.values(revenueByRestaurant)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)

  // Recent activity
  const recentOrders = allOrders.slice(0, 8)

  return (
    <div className="p-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Business Dashboard</h1>
        <p className="text-gray-400 mt-1">Real-time overview of your SaaS platform</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {/* Today's Revenue */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <span className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${
              Number(revenueGrowth) >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
            }`}>
              {Number(revenueGrowth) >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              {revenueGrowth}% vs yesterday
            </span>
          </div>
          <p className="text-sm text-gray-400">Today&apos;s Revenue</p>
          <p className="text-2xl font-bold text-white mt-1">Rs. {todaysRevenue.toLocaleString()}</p>
        </div>

        {/* Today's Orders */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5 text-white" />
            </div>
            <span className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${
              Number(orderGrowth) >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
            }`}>
              {Number(orderGrowth) >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              {orderGrowth}% vs yesterday
            </span>
          </div>
          <p className="text-sm text-gray-400">Today&apos;s Orders</p>
          <p className="text-2xl font-bold text-white mt-1">{todaysOrders.length}</p>
        </div>

        {/* Total Revenue (Lifetime) */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-sm text-gray-400">Lifetime Revenue</p>
          <p className="text-2xl font-bold text-white mt-1">Rs. {totalRevenue.toLocaleString()}</p>
        </div>

        {/* Active Restaurants */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-rose-600 flex items-center justify-center">
              <Store className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-sm text-gray-400">Active Restaurants</p>
          <p className="text-2xl font-bold text-white mt-1">{allRestaurants.length}</p>
          <p className="text-xs text-gray-500 mt-1">{userCount || 0} registered users</p>
        </div>
      </div>

      {/* Order Pipeline + Top Restaurants */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Order Pipeline */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-white mb-5">Order Pipeline</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.4)]" />
                <span className="text-sm text-gray-300">Pending</span>
              </div>
              <span className="font-bold text-white text-lg">{statusCounts.pending}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.4)]" />
                <span className="text-sm text-gray-300">Preparing</span>
              </div>
              <span className="font-bold text-white text-lg">{statusCounts.preparing}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.4)]" />
                <span className="text-sm text-gray-300">Ready</span>
              </div>
              <span className="font-bold text-white text-lg">{statusCounts.ready}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-gray-400" />
                <span className="text-sm text-gray-300">Delivered</span>
              </div>
              <span className="font-bold text-white text-lg">{statusCounts.delivered}</span>
            </div>
          </div>
          <div className="mt-5 pt-5 border-t border-gray-800">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">All-time total</span>
              <span className="font-bold text-white">{allOrders.length} orders</span>
            </div>
          </div>
        </div>

        {/* Top Performing Restaurants */}
        <div className="lg:col-span-2 bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-white">Top Restaurants by Revenue</h2>
            <Link href="/admin/restaurants" className="text-sm text-violet-400 hover:text-violet-300">View all →</Link>
          </div>

          {topRestaurants.length > 0 ? (
            <div className="space-y-3">
              {topRestaurants.map((r, i) => {
                const maxRevenue = topRestaurants[0]?.revenue || 1
                const barWidth = (r.revenue / maxRevenue) * 100
                return (
                  <div key={r.slug} className="group">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-gray-500 w-5">#{i + 1}</span>
                        <span className="text-sm font-semibold text-white group-hover:text-violet-300 transition-colors">{r.name}</span>
                        <span className="text-xs text-gray-500">{r.orders} orders</span>
                      </div>
                      <span className="text-sm font-bold text-emerald-400">Rs. {r.revenue.toLocaleString()}</span>
                    </div>
                    <div className="ml-8 h-2 bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-purple-500 rounded-full transition-all"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-sm text-center py-8">No revenue data yet</p>
          )}
        </div>
      </div>

      {/* Recent Activity Feed */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-white">Live Order Feed</h2>
          <Link href="/admin/revenue" className="text-sm text-violet-400 hover:text-violet-300">View all →</Link>
        </div>

        {recentOrders.length > 0 ? (
          <div className="space-y-3">
            {recentOrders.map((order) => {
              const restaurant = allRestaurants.find((r) => r.id === order.restaurant_id)
              const statusColor =
                order.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                order.status === 'preparing' ? 'bg-blue-500/20 text-blue-400' :
                order.status === 'ready' ? 'bg-green-500/20 text-green-400' :
                'bg-gray-500/20 text-gray-400'

              const timeAgo = getTimeAgo(new Date(order.created_at))

              return (
                <div key={order.id} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-xl hover:bg-gray-800/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center text-gray-400">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm text-white">
                        <span className="font-bold">Table {order.table_number}</span>
                        <span className="text-gray-500"> at </span>
                        <span className="font-semibold text-violet-300">{restaurant?.name || 'Unknown'}</span>
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {order.items?.length || 0} items • {timeAgo}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-sm text-white">Rs. {order.total_amount}</span>
                    <span className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-wider ${statusColor}`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-gray-500 text-sm text-center py-8">No orders yet</p>
        )}
      </div>
    </div>
  )
}

function getTimeAgo(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays}d ago`
}
