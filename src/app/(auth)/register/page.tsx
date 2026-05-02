import Link from 'next/link'
import { register } from '../actions'

export default async function RegisterPage(props: { searchParams: Promise<{ message: string }> }) {
  const searchParams = await props.searchParams
  return (
    <div className="flex-1 flex flex-col w-full px-8 sm:max-w-md justify-center gap-2 mx-auto min-h-screen py-12">
      <Link
        href="/"
        className="absolute left-8 top-8 py-2 px-4 rounded-md no-underline text-foreground bg-btn-background hover:bg-btn-background-hover flex items-center group text-sm"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>{' '}
        Back
      </Link>

      <form className="flex-1 flex flex-col w-full justify-center gap-2 text-foreground" action={register}>
        <div className="mb-6 flex flex-col items-center">
          <h1 className="text-3xl font-bold">Create Account</h1>
          <p className="text-gray-500 mt-2">Get your digital menu running in minutes</p>
        </div>

        <div className="grid gap-2 mb-4">
          <label className="text-md font-medium" htmlFor="name">
            Restaurant Name
          </label>
          <input
            className="rounded-md px-4 py-2 bg-inherit border"
            name="name"
            placeholder="Cafe Royal"
            required
          />
        </div>

        <div className="grid gap-2 mb-4">
          <label className="text-md font-medium" htmlFor="slug">
            Menu URL Slug
          </label>
          <div className="flex items-center border rounded-md px-3 bg-inherit focus-within:ring-2 focus-within:ring-black">
            <span className="text-gray-500 mr-1">menudesk.com/</span>
            <input
              className="py-2 bg-transparent outline-none flex-1"
              name="slug"
              placeholder="cafe-royal"
              pattern="^[a-z0-9]+(-[a-z0-9]+)*$"
              title="Only lowercase letters, numbers, and hyphens"
              required
            />
          </div>
        </div>

        <div className="grid gap-2 mb-4">
          <label className="text-md font-medium" htmlFor="email">
            Admin Email
          </label>
          <input
            className="rounded-md px-4 py-2 bg-inherit border"
            name="email"
            type="email"
            placeholder="owner@caferoyal.com"
            required
          />
        </div>

        <div className="grid gap-2 mb-6">
          <label className="text-md font-medium" htmlFor="password">
            Password
          </label>
          <input
            className="rounded-md px-4 py-2 bg-inherit border"
            type="password"
            name="password"
            placeholder="••••••••"
            required
          />
        </div>
        
        <button className="bg-black text-white hover:bg-gray-800 rounded-md px-4 py-2 text-foreground mb-2 font-medium">
          Sign Up
        </button>

        <p className="text-center text-sm mt-4 text-gray-500">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-black hover:underline">
            Log in
          </Link>
        </p>

        {searchParams?.message && (
          <p className="mt-4 p-4 bg-red-100 text-red-700 text-center rounded-md text-sm">
            {searchParams.message}
          </p>
        )}
      </form>
    </div>
  )
}
