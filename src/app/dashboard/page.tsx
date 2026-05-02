import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { isSuperAdmin } from '@/utils/superAdmin'

export default async function DashboardOverview() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // If user is a super_admin, redirect them to the admin dashboard
  if (isSuperAdmin(user.email)) {
    redirect('/admin')
  }

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('*')
    .eq('owner_id', user.id)
    .single()

  if (!restaurant) {
    return (
      <div className="p-8 bg-white rounded-xl border shadow-sm">
        <h2 className="text-xl font-bold text-red-600 mb-2">No Restaurant Found</h2>
        <p className="text-gray-600">We could not find a restaurant associated with your account. Please contact support.</p>
      </div>
    )
  }

  // Fetch some quick stats
  const { count: pendingOrders } = await supabase
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .eq('restaurant_id', restaurant.id)
    .eq('status', 'pending')

  const { count: totalItems } = await supabase
    .from('menu_items')
    .select('*', { count: 'exact', head: true })
    .eq('restaurant_id', restaurant.id)

  return (
    <div className="max-w-5xl">
      <h1 className="text-3xl font-bold mb-2">Welcome back, {restaurant.name}</h1>
      <p className="text-gray-500 mb-8">Here's what's happening at your restaurant today.</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl border shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-gray-500 text-sm font-medium uppercase tracking-wider">Pending Orders</h3>
            <p className="text-4xl font-bold mt-2">{pendingOrders || 0}</p>
          </div>
          <Link href="/dashboard/orders" className="text-blue-600 hover:underline text-sm font-medium mt-4 inline-block">
            View orders &rarr;
          </Link>
        </div>

        <div className="bg-white p-6 rounded-xl border shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-gray-500 text-sm font-medium uppercase tracking-wider">Menu Items</h3>
            <p className="text-4xl font-bold mt-2">{totalItems || 0}</p>
          </div>
          <Link href="/dashboard/menu" className="text-blue-600 hover:underline text-sm font-medium mt-4 inline-block">
            Manage menu &rarr;
          </Link>
        </div>

        <div className="bg-white p-6 rounded-xl border shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-gray-500 text-sm font-medium uppercase tracking-wider">Public Menu URL</h3>
            <a 
              href={`/menu/${restaurant.slug}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-lg font-medium text-black hover:text-blue-600 transition-colors mt-2 block break-all"
            >
              /menu/{restaurant.slug}
            </a>
          </div>
          <p className="text-sm text-gray-400 mt-4">Customers use this link to order.</p>
        </div>
      </div>
    </div>
  )
}
