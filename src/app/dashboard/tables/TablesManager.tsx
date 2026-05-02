'use client'

import { useState, useRef } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { QrCode, Download, Trash2 } from 'lucide-react'

interface TableRow {
  id: string
  restaurant_id: string
  table_number: number
  qr_url: string | null
}

export default function TablesManager({
  initialTables,
  restaurantId,
  slug,
}: {
  initialTables: TableRow[]
  restaurantId: string
  slug: string
}) {
  const supabase = createClient()
  const router = useRouter()

  const [tables, setTables] = useState<TableRow[]>(initialTables)
  const [newTableNumber, setNewTableNumber] = useState('')
  const [generating, setGenerating] = useState<string | null>(null)

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault()
    const num = parseInt(newTableNumber)
    if (isNaN(num) || num <= 0) return

    // Check for duplicate
    if (tables.some((t) => t.table_number === num)) {
      alert(`Table ${num} already exists.`)
      return
    }

    const { data, error } = await supabase
      .from('tables')
      .insert([{ restaurant_id: restaurantId, table_number: num }])
      .select()
      .single()

    if (!error && data) {
      setTables([...tables, data].sort((a, b) => a.table_number - b.table_number))
      setNewTableNumber('')
    }
  }

  const handleDeleteTable = async (tableId: string) => {
    if (!confirm('Delete this table?')) return
    const { error } = await supabase.from('tables').delete().eq('id', tableId)
    if (!error) {
      setTables(tables.filter((t) => t.id !== tableId))
    }
  }

  const generateQR = (tableNumber: number): string => {
    const menuUrl = `${baseUrl}/menu/${slug}?table=${tableNumber}`
    // Use a public QR API for generation
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(menuUrl)}`
  }

  const downloadQR = async (tableNumber: number) => {
    const qrUrl = generateQR(tableNumber)
    const response = await fetch(qrUrl)
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `table-${tableNumber}-qr.png`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Add Table */}
      <div className="bg-white p-6 rounded-xl border shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Add a Table</h2>
        <form onSubmit={handleAddTable} className="flex gap-4">
          <input
            type="number"
            min="1"
            placeholder="Table Number (e.g. 1, 2, 3)"
            className="flex-1 border rounded-md px-4 py-2 outline-none focus:ring-2 focus:ring-black max-w-xs"
            value={newTableNumber}
            onChange={(e) => setNewTableNumber(e.target.value)}
          />
          <button
            type="submit"
            className="bg-black text-white px-6 py-2 rounded-md hover:bg-gray-800 font-medium"
          >
            Add Table
          </button>
        </form>
      </div>

      {/* Tables Grid */}
      {tables.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed border-gray-200 rounded-lg text-gray-500 bg-gray-50">
          No tables yet. Add your first table above to generate a QR code.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {tables.map((table) => {
            const qrUrl = generateQR(table.table_number)
            return (
              <div
                key={table.id}
                className="bg-white border rounded-xl p-5 flex flex-col items-center gap-3 group shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="text-lg font-bold">Table {table.table_number}</div>

                <div className="w-40 h-40 bg-gray-50 rounded-lg flex items-center justify-center overflow-hidden border">
                  <img src={qrUrl} alt={`QR for Table ${table.table_number}`} className="w-full h-full" />
                </div>

                <p className="text-xs text-gray-400 text-center break-all">
                  /menu/{slug}?table={table.table_number}
                </p>

                <div className="flex gap-2 w-full">
                  <button
                    onClick={() => downloadQR(table.table_number)}
                    className="flex-1 flex items-center justify-center gap-2 border rounded-md px-3 py-2 text-sm font-medium hover:bg-gray-50 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                  <button
                    onClick={() => handleDeleteTable(table.id)}
                    className="border rounded-md px-3 py-2 text-sm hover:bg-red-50 hover:text-red-600 transition-colors"
                    title="Delete table"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
