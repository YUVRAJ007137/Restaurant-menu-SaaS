import { create } from 'zustand'

export interface CartItem {
  item_id: string
  name: string
  price: number
  quantity: number
}

interface CartState {
  items: CartItem[]
  addItem: (item: Omit<CartItem, 'quantity'>) => void
  removeItem: (item_id: string) => void
  updateQuantity: (item_id: string, quantity: number) => void
  clearCart: () => void
  totalAmount: () => number
  totalItems: () => number
}

export const useCart = create<CartState>((set, get) => ({
  items: [],

  addItem: (item) => {
    const existing = get().items.find((i) => i.item_id === item.item_id)
    if (existing) {
      set({
        items: get().items.map((i) =>
          i.item_id === item.item_id ? { ...i, quantity: i.quantity + 1 } : i
        ),
      })
    } else {
      set({ items: [...get().items, { ...item, quantity: 1 }] })
    }
  },

  removeItem: (item_id) => {
    set({ items: get().items.filter((i) => i.item_id !== item_id) })
  },

  updateQuantity: (item_id, quantity) => {
    if (quantity <= 0) {
      set({ items: get().items.filter((i) => i.item_id !== item_id) })
    } else {
      set({
        items: get().items.map((i) =>
          i.item_id === item_id ? { ...i, quantity } : i
        ),
      })
    }
  },

  clearCart: () => set({ items: [] }),

  totalAmount: () =>
    get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),

  totalItems: () =>
    get().items.reduce((sum, item) => sum + item.quantity, 0),
}))
