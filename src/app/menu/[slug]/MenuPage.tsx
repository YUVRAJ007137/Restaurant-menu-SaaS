'use client'

import { useState } from 'react'
import { useCart } from '@/hooks/useCart'
import { ShoppingCart, Plus, Minus, X, Leaf, Send, Utensils } from 'lucide-react'

interface Category {
  id: string
  name: string
  sort_order: number
}

interface MenuItem {
  id: string
  category_id: string
  name: string
  description: string | null
  price: number
  image_url: string | null
  is_veg: boolean
}

interface Restaurant {
  id: string
  name: string
  slug: string
  logo_url: string | null
}

export default function MenuPage({
  restaurant,
  categories,
  items,
  tableNumber,
}: {
  restaurant: Restaurant
  categories: Category[]
  items: MenuItem[]
  tableNumber: number | null
}) {
  const cart = useCart()
  const [activeCategory, setActiveCategory] = useState<string | null>(
    categories[0]?.id || null
  )
  const [showCart, setShowCart] = useState(false)
  const [note, setNote] = useState('')
  const [manualTable, setManualTable] = useState(tableNumber ? String(tableNumber) : '')
  const [ordering, setOrdering] = useState(false)
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [vegOnly, setVegOnly] = useState(false)

  const filteredItems = items.filter((item) => {
    const categoryMatch = activeCategory ? item.category_id === activeCategory : true
    const vegMatch = vegOnly ? item.is_veg : true
    return categoryMatch && vegMatch
  })

  const handlePlaceOrder = async () => {
    const table = tableNumber || parseInt(manualTable)
    if (!table || isNaN(table)) {
      alert('Please enter a valid table number.')
      return
    }
    if (cart.items.length === 0) return

    setOrdering(true)

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurant_id: restaurant.id,
          table_number: table,
          items: cart.items,
          total_amount: cart.totalAmount(),
          note: note || null,
        }),
      })

      if (res.ok) {
        cart.clearCart()
        setNote('')
        setShowCart(false)
        setOrderPlaced(true)
      } else {
        alert('Failed to place order. Please try again.')
      }
    } catch {
      alert('Network error. Please try again.')
    } finally {
      setOrdering(false)
    }
  }

  // Helper component for the ADD button logic
  const AddButton = ({ item }: { item: MenuItem }) => {
    const cartItem = cart.items.find((c) => c.item_id === item.id)
    
    if (cartItem) {
      return (
        <div className="flex items-center bg-white rounded-lg p-0.5 shadow-xl w-[90px] justify-between border border-orange-100">
          <button
            onClick={() => cart.updateQuantity(item.id, cartItem.quantity - 1)}
            className="w-8 h-8 rounded-md flex items-center justify-center text-orange-600 hover:bg-orange-50 transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="font-bold text-orange-600 text-sm">
            {cartItem.quantity}
          </span>
          <button
            onClick={() => cart.updateQuantity(item.id, cartItem.quantity + 1)}
            className="w-8 h-8 rounded-md flex items-center justify-center text-orange-600 hover:bg-orange-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      )
    }

    return (
      <button
        onClick={() => cart.addItem({ item_id: item.id, name: item.name, price: item.price })}
        className="w-[90px] py-1.5 bg-white text-orange-600 font-extrabold rounded-lg shadow-xl hover:bg-orange-50 transition-all duration-300 text-sm tracking-wide uppercase border border-orange-100"
      >
        ADD
      </button>
    )
  }

  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-900 via-[#0a0a0a] to-black flex items-center justify-center px-6 text-white">
        <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl text-center max-w-sm w-full relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 to-cyan-500"></div>
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-400/20 to-cyan-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-500/30">
            <svg
              className="w-10 h-10 text-emerald-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-cyan-300">Order Placed!</h1>
          <p className="text-zinc-400 mb-8 text-base">
            Sent to the kitchen at <strong className="text-white">{restaurant.name}</strong>.
            <br /><br />
            <span className="inline-block px-4 py-2 bg-white/5 rounded-lg border border-white/10 font-bold text-white">
              Table {tableNumber || manualTable}
            </span>
          </p>
          <button
            onClick={() => setOrderPlaced(false)}
            className="w-full bg-white text-black px-6 py-4 rounded-xl font-bold text-lg active:scale-95 transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)]"
          >
            Order More
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[100dvh] bg-[#0a0a0a] text-zinc-100 pb-32 font-sans selection:bg-orange-500/30">
      {/* ── Mobile Optimized Header ── */}
      <header className="sticky top-0 z-30 bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-white/10 shadow-lg pt-safe">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          {restaurant.logo_url ? (
            <img
              src={restaurant.logo_url}
              alt={restaurant.name}
              className="w-10 h-10 rounded-full object-cover border border-white/20 shadow-md flex-shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-rose-600 flex items-center justify-center shadow-md flex-shrink-0">
              <Utensils className="w-5 h-5 text-white" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="font-extrabold text-xl tracking-tight text-white truncate">{restaurant.name}</h1>
            {tableNumber && (
              <p className="text-xs font-semibold text-orange-400/90 tracking-wide uppercase">Table {tableNumber}</p>
            )}
          </div>
          
          <label className="flex items-center justify-center gap-1.5 cursor-pointer select-none bg-white/5 px-3 py-1.5 rounded-full border border-white/10 active:scale-95 transition-all flex-shrink-0">
            <Leaf className={`w-3.5 h-3.5 transition-colors ${vegOnly ? 'text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,0.6)]' : 'text-zinc-500'}`} />
            <span className={`text-xs font-bold transition-colors ${vegOnly ? 'text-green-400' : 'text-zinc-500'}`}>Veg</span>
            <input
              type="checkbox"
              className="sr-only"
              checked={vegOnly}
              onChange={() => setVegOnly(!vegOnly)}
            />
          </label>
        </div>

        {/* Category Tabs (Wrapped for visibility) */}
        {categories.length > 0 && (
          <div className="max-w-3xl mx-auto px-4 pb-3 flex flex-wrap gap-2.5">
            {categories.map((cat) => {
              const count = items.filter(
                (i) => i.category_id === cat.id && (!vegOnly || i.is_veg)
              ).length
              const isActive = activeCategory === cat.id
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold transition-colors ${
                    isActive
                      ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white border-transparent'
                      : 'bg-white/5 text-zinc-400 border border-white/10 active:bg-white/10'
                  }`}
                >
                  {cat.name} <span className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/20' : 'bg-white/10'}`}>{count}</span>
                </button>
              )
            })}
          </div>
        )}
      </header>

      {/* ── Mobile Optimized Menu Layout (Horizontal Cards) ── */}
      <div className="max-w-3xl mx-auto px-4 py-6">
        {filteredItems.length === 0 ? (
          <div className="text-center py-16 text-zinc-500">
            <Utensils className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p className="text-sm font-medium">{vegOnly ? 'No veg items in this category.' : 'No items available.'}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white/[0.03] backdrop-blur-sm rounded-2xl border border-white/10 p-3.5 flex gap-4 transition-all"
              >
                {/* Left: Info */}
                <div className="flex-1 flex flex-col justify-start">
                  <div className="flex items-start gap-2 mb-1">
                    <span
                      className={`mt-1 flex-shrink-0 w-3.5 h-3.5 border-[1.5px] rounded-sm flex items-center justify-center ${
                        item.is_veg ? 'border-green-500' : 'border-red-500'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          item.is_veg ? 'bg-green-500 shadow-[0_0_4px_#22c55e]' : 'bg-red-500 shadow-[0_0_4px_#ef4444]'
                        }`}
                      />
                    </span>
                    <h3 className="font-bold text-base leading-tight text-white pr-2">
                      {item.name}
                    </h3>
                  </div>
                  
                  <span className="font-bold text-sm text-zinc-300 mb-2 mt-1">Rs. {item.price}</span>
                  
                  {item.description && (
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed mb-3 pr-2">
                      {item.description}
                    </p>
                  )}

                  {!item.image_url && (
                    <div className="mt-auto pt-2">
                      <AddButton item={item} />
                    </div>
                  )}
                </div>

                {/* Right: Image + Floating Add Button */}
                {item.image_url && (
                  <div className="flex flex-col items-center flex-shrink-0">
                    <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden shadow-lg bg-zinc-900 border border-white/5">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {/* Add Button below the image */}
                    <div className="mt-2.5 relative z-10 w-full flex justify-center">
                      <AddButton item={item} />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Sticky Mobile Cart Bar ── */}
      {cart.totalItems() > 0 && !showCart && (
        <div className="fixed bottom-0 left-0 right-0 z-40 p-4 pb-safe bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/80 to-transparent pt-8">
          <div className="max-w-3xl mx-auto">
            <button
              onClick={() => setShowCart(true)}
              className="w-full bg-gradient-to-r from-orange-500 to-rose-500 text-white py-4 px-6 rounded-2xl flex items-center justify-between font-bold text-base shadow-[0_8px_30px_rgba(249,115,22,0.3)] active:scale-[0.98] transition-transform border border-white/20"
            >
              <div className="flex items-center gap-3">
                <ShoppingCart className="w-5 h-5" />
                <span>{cart.totalItems()} item{cart.totalItems() > 1 ? 's' : ''} added</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm">View Cart</span>
                <span className="bg-black/20 px-2 py-1 rounded-lg text-sm">Rs. {cart.totalAmount().toFixed(2)}</span>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ── Mobile Cart Drawer ── */}
      {showCart && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setShowCart(false)}
          />

          <div className="relative w-full max-w-3xl mx-auto bg-[#121212] rounded-t-3xl border-t border-white/10 shadow-[0_-10px_50px_rgba(0,0,0,0.5)] flex flex-col max-h-[85dvh] animate-in slide-in-from-bottom-full duration-200">
            {/* Grab handle for mobile feel */}
            <div className="w-full flex justify-center pt-3 pb-1" onClick={() => setShowCart(false)}>
              <div className="w-12 h-1.5 bg-white/20 rounded-full" />
            </div>

            <div className="flex items-center justify-between px-6 pb-4 border-b border-white/10">
              <h2 className="text-xl font-bold text-white">Your Order</h2>
              <button
                onClick={() => setShowCart(false)}
                className="p-2 bg-white/10 rounded-full text-zinc-400 active:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {cart.items.map((item) => (
                <div key={item.item_id} className="flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <p className="font-bold text-sm text-white mb-0.5">{item.name}</p>
                    <p className="text-xs text-zinc-400">
                      Rs. {item.price} × {item.quantity} ={' '}
                      <span className="font-bold text-orange-400">
                        Rs. {(item.price * item.quantity).toFixed(2)}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center bg-white/5 rounded-lg border border-white/10 h-8">
                    <button
                      onClick={() => cart.updateQuantity(item.item_id, item.quantity - 1)}
                      className="w-8 h-full flex items-center justify-center text-white active:bg-white/10 rounded-l-lg"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center font-bold text-white text-xs">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => cart.updateQuantity(item.item_id, item.quantity + 1)}
                      className="w-8 h-full flex items-center justify-center text-orange-400 active:bg-white/10 rounded-r-lg"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-6 py-4 bg-black/40 border-t border-white/10 space-y-3">
              <textarea
                rows={2}
                placeholder="Add special instructions here..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-orange-500/50 resize-none"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />

              {!tableNumber && (
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    placeholder="Enter Table Number"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-zinc-500 outline-none focus:border-orange-500/50 pl-11 text-sm"
                    value={manualTable}
                    onChange={(e) => setManualTable(e.target.value)}
                  />
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 font-bold text-sm">#</span>
                </div>
              )}
            </div>

            <div className="p-6 pb-safe border-t border-white/10 bg-[#121212]">
              <div className="flex justify-between items-center mb-4 px-1">
                <span className="text-zinc-400 font-medium text-sm">Grand Total</span>
                <span className="text-2xl font-black text-white">
                  Rs. {cart.totalAmount().toFixed(2)}
                </span>
              </div>
              <button
                onClick={handlePlaceOrder}
                disabled={ordering || cart.items.length === 0}
                className="w-full bg-gradient-to-r from-orange-500 to-rose-600 text-white py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-50"
              >
                {ordering ? (
                  <span className="animate-pulse">Placing Order...</span>
                ) : (
                  <>
                    <Send className="w-5 h-5" /> Let's Eat!
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
