// Local storage utilities for stock data

const STORAGE_KEY = 'stockMonitoringData'

/**
 * Get stocks from local storage
 * Note: Current price is not stored, only fetched
 * @returns {Array} Array of stock objects without currentPrice
 */
export function getStocksFromStorage() {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    if (!data) return []
    
    const stocks = JSON.parse(data)
    // Remove currentPrice from stored data (it will be fetched fresh)
    return stocks.map(({ currentPrice, ...stock }) => stock)
  } catch (error) {
    console.error('Error reading from local storage:', error)
    return []
  }
}

/**
 * Save stocks to local storage
 * Note: Current price is not saved, only other fields
 * @param {Array} stocks - Array of stock objects
 */
export function saveStocksToStorage(stocks) {
  try {
    // Remove currentPrice before saving
    const stocksToSave = stocks.map(({ currentPrice, ...stock }) => stock)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stocksToSave))
  } catch (error) {
    console.error('Error saving to local storage:', error)
  }
}

/**
 * Clear all stocks from local storage
 */
export function clearStocksFromStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (error) {
    console.error('Error clearing local storage:', error)
  }
}

/**
 * All-time high price tracking utilities
 */
const ATH_STORAGE_KEY = 'stockAllTimeHigh'

/**
 * Get all-time high price for a stock
 * @param {string} stockName - Stock symbol/name
 * @returns {number|null} All-time high price or null
 */
export function getAllTimeHigh(stockName) {
  try {
    const data = localStorage.getItem(ATH_STORAGE_KEY)
    if (!data) return null
    
    const athData = JSON.parse(data)
    return athData[stockName] || null
  } catch (error) {
    console.error('Error reading all-time high:', error)
    return null
  }
}

/**
 * Update all-time high price for a stock
 * @param {string} stockName - Stock symbol/name
 * @param {number} currentPrice - Current price to check against
 * @returns {number} Updated all-time high price
 */
export function updateAllTimeHigh(stockName, currentPrice) {
  try {
    if (!currentPrice || currentPrice === 'N/A' || isNaN(currentPrice)) {
      return getAllTimeHigh(stockName)
    }

    const data = localStorage.getItem(ATH_STORAGE_KEY)
    const athData = data ? JSON.parse(data) : {}
    
    const currentATH = athData[stockName] || 0
    const newATH = Math.max(currentATH, currentPrice)
    
    athData[stockName] = newATH
    localStorage.setItem(ATH_STORAGE_KEY, JSON.stringify(athData))
    
    return newATH
  } catch (error) {
    console.error('Error updating all-time high:', error)
    return getAllTimeHigh(stockName)
  }
}

/**
 * Get all stocks with their all-time high prices
 * @returns {Object} Object with stock names as keys and ATH as values
 */
export function getAllAllTimeHighs() {
  try {
    const data = localStorage.getItem(ATH_STORAGE_KEY)
    if (!data) return {}
    return JSON.parse(data)
  } catch (error) {
    console.error('Error reading all-time highs:', error)
    return {}
  }
}


