import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import MenuPage from './MenuPage'

interface PageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ table?: string }>
}

export default async function PublicMenuPage({ params, searchParams }: PageProps) {
  const { slug } = await params
  const { table } = await searchParams

  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  // Fetch restaurant by slug
  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, name, slug, logo_url')
    .eq('slug', slug)
    .single()

  if (!restaurant) {
    notFound()
  }

  // Fetch categories
  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .eq('restaurant_id', restaurant.id)
    .order('sort_order')

  // Fetch available menu items
  const { data: items } = await supabase
    .from('menu_items')
    .select('*')
    .eq('restaurant_id', restaurant.id)
    .eq('is_available', true)
    .order('sort_order')

  return (
    <MenuPage
      restaurant={restaurant}
      categories={categories || []}
      items={items || []}
      tableNumber={table ? parseInt(table) : null}
    />
  )
}
