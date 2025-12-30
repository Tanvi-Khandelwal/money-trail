import React, { useState, useEffect } from 'react'
import StockTable from '../components/StockTable'
import AddStockModal from '../components/AddStockModal'
import { fetchStockPrice } from '../services/stockApi'
import { getStocksFromStorage, saveStocksToStorage, updateAllTimeHigh } from '../utils/storage'

function StockMonitoring() {
  const [stocks, setStocks] = useState([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingStock, setEditingStock] = useState(null)
  const [isResyncing, setIsResyncing] = useState(false)

  // Load stocks from local storage on mount
  useEffect(() => {
    const savedStocks = getStocksFromStorage()
    if (savedStocks.length > 0) {
      // Fetch current prices for all stocks on load
      fetchAllCurrentPrices(savedStocks)
    }
  }, [])

  // Fetch current prices for all stocks
  const fetchAllCurrentPrices = async (stocksList) => {
    setIsResyncing(true)
    try {
      const updatedStocks = await Promise.all(
        stocksList.map(async (stock) => {
          try {
            const currentPrice = await fetchStockPrice(stock.stockName)
            // Update all-time high for this stock
            if (currentPrice && currentPrice !== 'N/A') {
              updateAllTimeHigh(stock.stockName, currentPrice)
            }
            return { ...stock, currentPrice }
          } catch (error) {
            console.error(`Error fetching price for ${stock.stockName}:`, error)
            return { ...stock, currentPrice: 'N/A' }
          }
        })
      )
      setStocks(updatedStocks)
    } catch (error) {
      console.error('Error fetching stock prices:', error)
    } finally {
      setIsResyncing(false)
    }
  }

  // Resync all stocks
  const handleResyncAll = async () => {
    if (stocks.length === 0) return
    await fetchAllCurrentPrices(stocks)
  }

  // Add new stock
  const handleAddStock = (stockData) => {
    const newStock = {
      id: Date.now().toString(),
      ...stockData,
      currentPrice: null, // Will be fetched
    }
    const updatedStocks = [...stocks, newStock]
    setStocks(updatedStocks)
    saveStocksToStorage(updatedStocks)
    setIsModalOpen(false)
    
    // Fetch current price for the new stock
    fetchStockPrice(newStock.stockName)
      .then((price) => {
        // Update all-time high for this stock
        if (price && price !== 'N/A') {
          updateAllTimeHigh(newStock.stockName, price)
        }
        const finalStocks = updatedStocks.map((s) =>
          s.id === newStock.id ? { ...s, currentPrice: price } : s
        )
        setStocks(finalStocks)
      })
      .catch((error) => {
        console.error('Error fetching price for new stock:', error)
      })
  }

  // Edit stock
  const handleEditStock = (stockData) => {
    const updatedStocks = stocks.map((stock) =>
      stock.id === editingStock.id
        ? { ...stock, ...stockData, currentPrice: stock.currentPrice }
        : stock
    )
    setStocks(updatedStocks)
    saveStocksToStorage(updatedStocks)
    setEditingStock(null)
    setIsModalOpen(false)
  }

  // Delete stock
  const handleDeleteStock = (id) => {
    if (window.confirm('Are you sure you want to delete this stock?')) {
      const updatedStocks = stocks.filter((stock) => stock.id !== id)
      setStocks(updatedStocks)
      saveStocksToStorage(updatedStocks)
    }
  }

  // Resync individual stock
  const handleResyncStock = async (id) => {
    const stock = stocks.find((s) => s.id === id)
    if (!stock) return

    try {
      const currentPrice = await fetchStockPrice(stock.stockName)
      // Update all-time high for this stock
      if (currentPrice && currentPrice !== 'N/A') {
        updateAllTimeHigh(stock.stockName, currentPrice)
      }
      const updatedStocks = stocks.map((s) =>
        s.id === id ? { ...s, currentPrice } : s
      )
      setStocks(updatedStocks)
      saveStocksToStorage(updatedStocks)
    } catch (error) {
      console.error('Error fetching stock price:', error)
      alert('Failed to fetch current price. Please try again.')
    }
  }

  // Open modal for editing
  const handleEditClick = (stock) => {
    setEditingStock(stock)
    setIsModalOpen(true)
  }

  // Open modal for adding
  const handleAddClick = () => {
    setEditingStock(null)
    setIsModalOpen(true)
  }

  // Close modal
  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingStock(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-800 via-gray-700 to-gray-800 bg-clip-text text-transparent mb-2 tracking-tight leading-tight pb-1">
            Stock Monitoring
          </h1>
          <p className="text-gray-600 text-lg font-light">Track and manage your investment portfolio</p>
        </div>
        
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
          <div className="flex justify-end gap-4 mb-6">
            <button
              onClick={handleResyncAll}
              disabled={isResyncing || stocks.length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {isResyncing ? 'Resyncing...' : 'Resync Stocks'}
            </button>
            <button
              onClick={handleAddClick}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              Add Stock
            </button>
          </div>

          <StockTable
            stocks={stocks}
            onEdit={handleEditClick}
            onDelete={handleDeleteStock}
            onResync={handleResyncStock}
          />
        </div>

        {isModalOpen && (
          <AddStockModal
            isOpen={isModalOpen}
            onClose={handleCloseModal}
            onAdd={handleAddStock}
            onEdit={handleEditStock}
            editingStock={editingStock}
          />
        )}
      </div>
    </div>
  )
}

export default StockMonitoring

