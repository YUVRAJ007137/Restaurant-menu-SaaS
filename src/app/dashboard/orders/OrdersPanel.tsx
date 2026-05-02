'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Clock, ChefHat, CheckCircle2, PackageCheck } from 'lucide-react'

interface OrderItem {
  item_id: string
  name: string
  price: number
  quantity: number
}

interface Order {
  id: string
  restaurant_id: string
  table_number: number
  items: OrderItem[]
  total_amount: number
  status: string
  note: string | null
  created_at: string
}

const statusConfig: Record<string, { label: string; color: string; icon: any; next: string | null }> = {
  pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Clock, next: 'preparing' },
  preparing: { label: 'Preparing', color: 'bg-blue-100 text-blue-800 border-blue-200', icon: ChefHat, next: 'ready' },
  ready: { label: 'Ready', color: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle2, next: 'done' },
  done: { label: 'Done', color: 'bg-gray-100 text-gray-600 border-gray-200', icon: PackageCheck, next: null },
}

export default function OrdersPanel({
  initialOrders,
  restaurantId,
}: {
  initialOrders: Order[]
  restaurantId: string
}) {
  const supabase = createClient()
  const [orders, setOrders] = useState<Order[]>(initialOrders)
  const [filter, setFilter] = useState<string>('all')

  // Real-time subscription for new orders
  useEffect(() => {
    const channel = supabase
      .channel('orders-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
          filter: `restaurant_id=eq.${restaurantId}`,
        },
        (payload) => {
          setOrders((prev) => [payload.new as Order, ...prev])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [restaurantId, supabase])

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId)

    if (!error) {
      setOrders(orders.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)))
    }
  }

  const filteredOrders = filter === 'all' ? orders : orders.filter((o) => o.status === filter)

  return (
    <div>
      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {['all', 'pending', 'preparing', 'ready', 'done'].map((s) => {
          const count = s === 'all' ? orders.length : orders.filter((o) => o.status === s).length
          return (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-4 py-2 rounded-md text-sm font-medium border transition-colors ${
                filter === s
                  ? 'bg-black text-white border-black'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
              }`}
            >
              {s === 'all' ? 'All' : statusConfig[s].label} ({count})
            </button>
          )
        })}
      </div>

      {/* Orders Grid */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed border-gray-200 rounded-lg text-gray-500 bg-gray-50">
          No orders found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredOrders.map((order) => {
            const config = statusConfig[order.status] || statusConfig.pending
            const Icon = config.icon
            return (
              <div
                key={order.id}
                className="bg-white border rounded-xl p-5 shadow-sm flex flex-col"
              >
                {/* Header */}
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="text-lg font-bold">Table {order.table_number}</div>
                    <div className="text-xs text-gray-400">
                      {new Date(order.created_at).toLocaleString()}
                    </div>
                  </div>
                  <span
                    className={`text-xs px-3 py-1 rounded-full font-semibold border flex items-center gap-1.5 ${config.color}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {config.label}
                  </span>
                </div>

                {/* Items */}
                <div className="border-t pt-3 space-y-1.5 flex-1">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span>
                        {item.quantity}× {item.name}
                      </span>
                      <span className="text-gray-500">Rs. {(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                {/* Note */}
                {order.note && (
                  <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                    📝 {order.note}
                  </div>
                )}

                {/* Footer */}
                <div className="border-t mt-3 pt-3 flex justify-between items-center">
                  <span className="font-bold text-lg">Rs. {order.total_amount}</span>
                  {config.next && (
                    <button
                      onClick={() => handleStatusChange(order.id, config.next!)}
                      className="bg-black text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-800 transition-colors"
                    >
                      Mark as {statusConfig[config.next].label}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
