import React, { useState, useEffect } from 'react'
import { getStocksFromStorage } from '../utils/storage'
import StockTable from '../components/StockTable'

function FilterStocks() {
  const [allStocks, setAllStocks] = useState([])
  const [filteredStocks, setFilteredStocks] = useState([])
  const [filters, setFilters] = useState({
    // Filter options will be added based on requirements
  })

  useEffect(() => {
    // Load all stocks from storage
    const savedStocks = getStocksFromStorage()
    setAllStocks(savedStocks)
    setFilteredStocks(savedStocks)
  }, [])

  const handleFilterChange = (filterName, value) => {
    const newFilters = {
      ...filters,
      [filterName]: value
    }
    setFilters(newFilters)
    applyFilters(newFilters)
  }

  const applyFilters = (filterValues) => {
    // Filter logic will be implemented based on requirements
    let filtered = [...allStocks]
    
    // TODO: Add filter logic here
    
    setFilteredStocks(filtered)
  }

  const clearFilters = () => {
    setFilters({})
    setFilteredStocks(allStocks)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-800 via-gray-700 to-gray-800 bg-clip-text text-transparent mb-2 tracking-tight leading-tight pb-1">
            Filter Stocks
          </h1>
          <p className="text-gray-600 text-lg font-light">Filter and find stocks based on your criteria</p>
        </div>

        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Filter Options</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Filter inputs will be added here based on your requirements */}
            <div className="text-gray-500 text-sm col-span-full">
              Ready to add filter options. Please share your filter requirements.
            </div>
          </div>
          <div className="mt-4 flex gap-3">
            <button
              onClick={clearFilters}
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-800">
              Filtered Results ({filteredStocks.length} stocks)
            </h2>
          </div>
          <StockTable
            stocks={filteredStocks}
            onEdit={() => {}}
            onDelete={() => {}}
            onResync={() => {}}
          />
        </div>
      </div>
    </div>
  )
}

export default FilterStocks
