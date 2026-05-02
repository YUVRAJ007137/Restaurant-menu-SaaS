'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'
import { isSuperAdmin } from '@/utils/superAdmin'

export async function login(formData: FormData) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return redirect(`/login?message=${error.message}`)
  }

  // Check if user is a super admin via env var
  if (isSuperAdmin(email)) {
    return redirect('/admin')
  }

  return redirect('/dashboard')
}

export async function register(formData: FormData) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const name = formData.get('name') as string
  const slug = formData.get('slug') as string

  // 1. Sign up user
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  })

  if (error) {
    return redirect(`/register?message=${error.message}`)
  }

  // 2. Insert restaurant record if user was created
  if (data.user) {
    const { error: insertError } = await supabase.from('restaurants').insert({
      owner_id: data.user.id,
      name,
      slug,
    })

    if (insertError) {
      return redirect(`/register?message=User created but restaurant setup failed: ${insertError.message}`)
    }
  }

  // Note: if Supabase has 'Confirm email' enabled, they won't be able to log in instantly.
  // Assuming it is disabled for instant redirect to work:
  return redirect('/dashboard')
}
