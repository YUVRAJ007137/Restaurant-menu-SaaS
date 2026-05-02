import Link from 'next/link'
import { QrCode, LayoutDashboard, ShoppingCart, Zap } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold">MenuDesk</h1>
        <div className="flex gap-3">
          <Link href="/login" className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-black">
            Log In
          </Link>
          <Link href="/register" className="px-4 py-2 text-sm font-medium bg-black text-white rounded-lg hover:bg-gray-800">
            Get Started Free
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-4xl mx-auto text-center px-6 pt-20 pb-16">
        <h2 className="text-5xl font-bold tracking-tight leading-tight mb-6">
          Your restaurant menu,<br />
          <span className="text-gray-400">now digital.</span>
        </h2>
        <p className="text-lg text-gray-500 max-w-2xl mx-auto mb-10">
          Let customers scan a QR code, browse your menu, and place orders — no app install needed.
          Set up in under 5 minutes.
        </p>
        <Link href="/register" className="inline-block bg-black text-white px-8 py-4 rounded-xl text-lg font-semibold hover:bg-gray-800 transition-colors">
          Create Your Menu →
        </Link>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { icon: QrCode, title: 'QR Codes', desc: 'Generate unique QR codes per table instantly.' },
          { icon: LayoutDashboard, title: 'Dashboard', desc: 'Manage your menu, orders & tables from one place.' },
          { icon: ShoppingCart, title: 'Orders', desc: 'Receive real-time orders directly from customers.' },
          { icon: Zap, title: 'Instant Setup', desc: 'Sign up, add items, print QR — done in minutes.' },
        ].map((f) => (
          <div key={f.title} className="bg-gray-50 rounded-xl p-6 border">
            <f.icon className="w-8 h-8 mb-4 text-black" />
            <h3 className="font-bold text-lg mb-1">{f.title}</h3>
            <p className="text-sm text-gray-500">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* Footer */}
      <footer className="border-t py-8 text-center text-sm text-gray-400">
        © {new Date().getFullYear()} MenuDesk — Built for restaurants in India
      </footer>
    </div>
  )
}
