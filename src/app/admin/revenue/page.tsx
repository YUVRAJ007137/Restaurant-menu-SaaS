import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'
import { TrendingUp, ArrowUpRight } from 'lucide-react'

export default async function AdminRevenuePage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const [{ data: orders }, { data: restaurants }] = await Promise.all([
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('restaurants').select('id, name, slug'),
  ])

  const allOrders = orders || []
  const allRestaurants = restaurants || []

  const totalRevenue = allOrders.reduce((sum, o) => sum + Number(o.total_amount), 0)
  const avgOrderValue = allOrders.length > 0 ? totalRevenue / allOrders.length : 0

  // Revenue by restaurant
  const revenueByRestaurant: { name: string; slug: string; revenue: number; orders: number; avgOrder: number }[] = []
  const restaurantMap: Record<string, { revenue: number; orders: number }> = {}

  allOrders.forEach((order) => {
    const rid = order.restaurant_id
    if (!restaurantMap[rid]) restaurantMap[rid] = { revenue: 0, orders: 0 }
    restaurantMap[rid].revenue += Number(order.total_amount)
    restaurantMap[rid].orders++
  })

  Object.entries(restaurantMap).forEach(([rid, data]) => {
    const restaurant = allRestaurants.find((r) => r.id === rid)
    if (restaurant) {
      revenueByRestaurant.push({
        name: restaurant.name,
        slug: restaurant.slug,
        revenue: data.revenue,
        orders: data.orders,
        avgOrder: data.orders > 0 ? data.revenue / data.orders : 0,
      })
    }
  })

  revenueByRestaurant.sort((a, b) => b.revenue - a.revenue)

  // Daily revenue for last 7 days
  const dailyRevenue: { date: string; revenue: number; orders: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    date.setHours(0, 0, 0, 0)
    const nextDate = new Date(date)
    nextDate.setDate(nextDate.getDate() + 1)

    const dayOrders = allOrders.filter((o) => {
      const d = new Date(o.created_at)
      return d >= date && d < nextDate
    })

    dailyRevenue.push({
      date: date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }),
      revenue: dayOrders.reduce((sum, o) => sum + Number(o.total_amount), 0),
      orders: dayOrders.length,
    })
  }

  const maxDailyRevenue = Math.max(...dailyRevenue.map((d) => d.revenue), 1)

  // Order status breakdown
  const statusBreakdown = [
    { label: 'Pending', count: allOrders.filter((o) => o.status === 'pending').length, color: 'bg-yellow-400' },
    { label: 'Preparing', count: allOrders.filter((o) => o.status === 'preparing').length, color: 'bg-blue-400' },
    { label: 'Ready', count: allOrders.filter((o) => o.status === 'ready').length, color: 'bg-green-400' },
    { label: 'Delivered', count: allOrders.filter((o) => o.status === 'delivered' || o.status === 'done').length, color: 'bg-gray-400' },
  ]

  return (
    <div className="p-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Revenue & Analytics</h1>
        <p className="text-gray-400 mt-1">Track platform earnings and order performance</p>
      </div>

      {/* Revenue Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <p className="text-sm text-gray-400">Total Platform Revenue</p>
          </div>
          <p className="text-3xl font-bold text-white">Rs. {totalRevenue.toLocaleString()}</p>
          <p className="text-sm text-gray-500 mt-2">{allOrders.length} total orders</p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-3">
            <ArrowUpRight className="w-5 h-5 text-blue-400" />
            <p className="text-sm text-gray-400">Average Order Value</p>
          </div>
          <p className="text-3xl font-bold text-white">Rs. {avgOrderValue.toFixed(0)}</p>
          <p className="text-sm text-gray-500 mt-2">Per order average</p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-violet-400" />
            <p className="text-sm text-gray-400">Active Restaurants</p>
          </div>
          <p className="text-3xl font-bold text-white">{revenueByRestaurant.length}</p>
          <p className="text-sm text-gray-500 mt-2">Generating revenue</p>
        </div>
      </div>

      {/* 7-Day Revenue Chart (CSS bars) */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-8">
        <h2 className="text-lg font-bold text-white mb-6">Last 7 Days</h2>
        <div className="flex items-end gap-3 h-48">
          {dailyRevenue.map((day) => {
            const height = maxDailyRevenue > 0 ? (day.revenue / maxDailyRevenue) * 100 : 0
            return (
              <div key={day.date} className="flex-1 flex flex-col items-center gap-2">
                <div className="text-xs text-gray-400 font-medium">
                  {day.revenue > 0 && `Rs. ${day.revenue}`}
                </div>
                <div className="w-full flex justify-center" style={{ height: '160px' }}>
                  <div
                    className="w-full max-w-[60px] bg-gradient-to-t from-violet-600 to-violet-400 rounded-lg transition-all hover:from-violet-500 hover:to-violet-300"
                    style={{ height: `${Math.max(height, 3)}%`, alignSelf: 'flex-end' }}
                    title={`${day.orders} orders`}
                  />
                </div>
                <div className="text-xs text-gray-500 font-medium">{day.date}</div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue by Restaurant */}
        <div className="lg:col-span-2 bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-white mb-5">Revenue Breakdown by Restaurant</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800 text-left">
                  <th className="pb-3 text-xs text-gray-500 uppercase tracking-wider">#</th>
                  <th className="pb-3 text-xs text-gray-500 uppercase tracking-wider">Restaurant</th>
                  <th className="pb-3 text-xs text-gray-500 uppercase tracking-wider text-right">Orders</th>
                  <th className="pb-3 text-xs text-gray-500 uppercase tracking-wider text-right">Avg. Order</th>
                  <th className="pb-3 text-xs text-gray-500 uppercase tracking-wider text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/50">
                {revenueByRestaurant.map((r, i) => (
                  <tr key={r.slug} className="hover:bg-gray-800/30">
                    <td className="py-3 text-sm text-gray-500">{i + 1}</td>
                    <td className="py-3">
                      <p className="text-sm font-semibold text-white">{r.name}</p>
                      <p className="text-xs text-gray-500">/{r.slug}</p>
                    </td>
                    <td className="py-3 text-sm text-right text-gray-300">{r.orders}</td>
                    <td className="py-3 text-sm text-right text-gray-300">Rs. {r.avgOrder.toFixed(0)}</td>
                    <td className="py-3 text-sm text-right font-bold text-emerald-400">Rs. {r.revenue.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {revenueByRestaurant.length === 0 && (
            <p className="text-gray-500 text-sm text-center py-8">No revenue data yet</p>
          )}
        </div>

        {/* Order Status Breakdown */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-white mb-5">Order Status</h2>
          <div className="space-y-4">
            {statusBreakdown.map((status) => {
              const pct = allOrders.length > 0 ? (status.count / allOrders.length * 100).toFixed(0) : 0
              return (
                <div key={status.label}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-300">{status.label}</span>
                    <span className="text-white font-bold">{status.count} <span className="text-gray-500 font-normal">({pct}%)</span></span>
                  </div>
                  <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                    <div className={`h-full ${status.color} rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
          <div className="mt-6 pt-4 border-t border-gray-800 text-center">
            <p className="text-2xl font-bold text-white">{allOrders.length}</p>
            <p className="text-xs text-gray-500 uppercase tracking-wider">Total Orders</p>
          </div>
        </div>
      </div>
    </div>
  )
}
