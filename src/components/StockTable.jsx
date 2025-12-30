import React from 'react'
import { Pencil, RefreshCw, Trash2 } from 'lucide-react'

function StockTable({ stocks, onEdit, onDelete, onResync }) {
  const formatPrice = (price) => {
    if (price === null || price === undefined || price === 'N/A') return 'N/A'
    return `₹${Number(price).toFixed(2)}`
  }

  const formatPercentage = (percentage) => {
    if (percentage === null || percentage === undefined) return 'N/A'
    const sign = percentage >= 0 ? '+' : ''
    return `${sign}${Number(percentage).toFixed(2)}%`
  }

  const calculateProfitLossPercentage = (stock) => {
    if (!stock.currentPrice || stock.currentPrice === 'N/A' || !stock.buyPrice) {
      return null
    }
    // Calculate percentage: ((currentPrice - buyPrice) / buyPrice) * 100
    const percentage = ((stock.currentPrice - stock.buyPrice) / stock.buyPrice) * 100
    return percentage
  }

  // Find duplicate stock names
  const getDuplicateStockNames = () => {
    const nameCount = {}
    stocks.forEach((stock) => {
      const name = stock.stockName?.toUpperCase() || ''
      nameCount[name] = (nameCount[name] || 0) + 1
    })
    return new Set(
      Object.keys(nameCount).filter((name) => nameCount[name] > 1)
    )
  }

  const duplicateNames = getDuplicateStockNames()

  const isDuplicate = (stockName) => {
    return duplicateNames.has(stockName?.toUpperCase() || '')
  }

  if (stocks.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p className="text-lg">No stocks added yet. Click "Add Stock" to get started.</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50 border-b-2 border-gray-200">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Stock Name
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Buy Price
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Quantity
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Target Price
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Current Price
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Stop Loss
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              P/L %
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {stocks.map((stock) => {
            const profitLossPercentage = calculateProfitLossPercentage(stock)
            const isProfit = profitLossPercentage !== null && profitLossPercentage >= 0
            const isLoss = profitLossPercentage !== null && profitLossPercentage < 0
            const hasDuplicate = isDuplicate(stock.stockName)

            // Check if current price reached target price or stop loss
            const currentPrice = stock.currentPrice
            const targetPrice = stock.targetPrice
            const stopLoss = stock.stopLoss
            
            let rowHighlightClass = ''
            if (currentPrice && currentPrice !== 'N/A' && targetPrice) {
              // Green highlight when current price >= target price
              if (Number(currentPrice) >= Number(targetPrice)) {
                rowHighlightClass = 'bg-green-50 border-l-4 border-green-500'
              }
            }
            
            if (currentPrice && currentPrice !== 'N/A' && stopLoss) {
              // Red highlight when current price <= stop loss (only if not already green)
              if (Number(currentPrice) <= Number(stopLoss) && !rowHighlightClass) {
                rowHighlightClass = 'bg-red-50 border-l-4 border-red-500'
              }
            }

            // If no target/stop loss highlight, check for duplicate
            if (!rowHighlightClass && hasDuplicate) {
              rowHighlightClass = 'bg-yellow-50 border-l-4 border-yellow-400'
            }

            return (
              <tr 
                key={stock.id} 
                className={`hover:bg-gray-50 ${rowHighlightClass}`}
              >
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {stock.stockName}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {formatPrice(stock.buyPrice)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {stock.quantity}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {formatPrice(stock.targetPrice)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                  {formatPrice(stock.currentPrice)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {formatPrice(stock.stopLoss)}
                </td>
                <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold ${
                  isProfit ? 'text-green-600' : isLoss ? 'text-red-600' : 'text-gray-500'
                }`}>
                  {profitLossPercentage !== null ? formatPercentage(profitLossPercentage) : 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex gap-3">
                    <button
                      onClick={() => onEdit(stock)}
                      className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit"
                      aria-label="Edit stock"
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      onClick={() => onResync(stock.id)}
                      className="p-2 text-green-600 hover:text-green-900 hover:bg-green-50 rounded-lg transition-colors"
                      title="Resync"
                      aria-label="Resync stock price"
                    >
                      <RefreshCw size={18} />
                    </button>
                    <button
                      onClick={() => onDelete(stock.id)}
                      className="p-2 text-red-600 hover:text-red-900 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete"
                      aria-label="Delete stock"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default StockTable

