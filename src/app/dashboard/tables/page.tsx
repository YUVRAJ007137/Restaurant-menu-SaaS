import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import TablesManager from './TablesManager'

export default async function TablesPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, slug')
    .eq('owner_id', user.id)
    .single()

  if (!restaurant) redirect('/dashboard')

  const { data: tables } = await supabase
    .from('tables')
    .select('*')
    .eq('restaurant_id', restaurant.id)
    .order('table_number')

  return (
    <div className="max-w-5xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Tables &amp; QR Codes</h1>
        <p className="text-gray-500 mt-1">Generate QR codes for each table. Customers scan to view your menu.</p>
      </div>

      <TablesManager
        initialTables={tables || []}
        restaurantId={restaurant.id}
        slug={restaurant.slug}
      />
    </div>
  )
}
