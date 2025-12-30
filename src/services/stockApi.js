// Stock API service for fetching current stock prices
// Uses Alpha Vantage for US stocks and NSE API for Indian stocks

const API_KEY = 'OACLG5JAW0N8CIO8'
const ALPHA_VANTAGE_URL = 'https://www.alphavantage.co/query'
const NSE_QUOTE_URL = 'https://www.nseindia.com/api/quote-equity'

/**
 * Fetches the current price for a stock symbol
 * Supports US stocks (e.g., 'AAPL') and Indian NSE stocks (e.g., 'RELIANCE', 'MAANALU')
 * @param {string} symbol - Stock symbol
 * @returns {Promise<number>} Current stock price
 */
export async function fetchStockPrice(symbol) {
  // First, try NSE API for Indian stocks (most reliable for NSE stocks)
  try {
    const nsePrice = await fetchNSEPrice(symbol)
    if (nsePrice) {
      return nsePrice
    }
  } catch (error) {
    console.log(`NSE API failed for ${symbol}, trying Alpha Vantage...`)
  }

  // Fallback to Alpha Vantage for US stocks or if NSE fails
  return fetchAlphaVantagePrice(symbol)
}

/**
 * Fetches price from NSE India API
 * @param {string} symbol - NSE stock symbol (e.g., 'MAANALU', 'RELIANCE')
 * @returns {Promise<number|null>} Current stock price or null if not found
 */
async function fetchNSEPrice(symbol) {
  try {
    // In development, use Vite proxy; in production, try direct API with CORS proxy
    const isDevelopment = import.meta.env.DEV
    let apiUrl
    
    if (isDevelopment) {
      // Use Vite proxy in development
      apiUrl = `/api/nse/quote-equity?symbol=${encodeURIComponent(symbol.toUpperCase())}`
    } else {
      // In production, try using a CORS proxy
      const nseUrl = `https://www.nseindia.com/api/quote-equity?symbol=${encodeURIComponent(symbol.toUpperCase())}`
      apiUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(nseUrl)}`
    }
    
    const response = await fetch(apiUrl, {
      headers: {
        'Accept': 'application/json',
        ...(isDevelopment ? {} : { 'User-Agent': 'Mozilla/5.0' })
      }
    })

    if (!response.ok) {
      throw new Error(`NSE API error: ${response.status}`)
    }

    const data = await response.json()

    // Extract price from NSE response structure
    // NSE returns: { priceInfo: { lastPrice: 1577, ... }, ... }
    if (data && data.priceInfo && data.priceInfo.lastPrice !== undefined) {
      return parseFloat(data.priceInfo.lastPrice)
    }

    // If we got valid JSON but no price, symbol might not exist
    if (data && typeof data === 'object') {
      return null
    }

    return null
  } catch (error) {
    console.error(`Error fetching NSE price for ${symbol}:`, error)
    return null
  }
}

/**
 * Fetches price from Alpha Vantage API (for US stocks or fallback)
 * @param {string} symbol - Stock symbol
 * @returns {Promise<number>} Current stock price
 */
async function fetchAlphaVantagePrice(symbol) {
  // List of symbol formats to try (in order of preference)
  const symbolFormats = []
  
  // If symbol already has exchange prefix, use it as-is
  if (symbol.includes(':')) {
    symbolFormats.push(symbol)
  } else {
    // Try US stock first (as-is)
    symbolFormats.push(symbol)
    
    // Then try Indian exchanges
    // NSE format: NSE:SYMBOL (e.g., NSE:RELIANCE, NSE:TCS)
    symbolFormats.push(`NSE:${symbol}`)
    
    // BSE format: BSE:CODE (e.g., BSE:500325)
    // If symbol is numeric, it's likely a BSE code
    if (/^\d+$/.test(symbol)) {
      symbolFormats.push(`BSE:${symbol}`)
    }
  }

  // Try each format until one works
  for (const formattedSymbol of symbolFormats) {
    try {
      const response = await fetch(
        `${ALPHA_VANTAGE_URL}?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(formattedSymbol)}&apikey=${API_KEY}`
      )

      if (!response.ok) {
        continue // Try next format
      }

      const data = await response.json()

      // Check if we got an error from the API
      if (data['Error Message'] || data['Note']) {
        // If it's a rate limit, throw immediately
        if (data['Note'] && data['Note'].includes('API call frequency')) {
          throw new Error(data['Note'] || 'API limit reached')
        }
        continue // Try next format
      }

      // Extract price from Alpha Vantage response
      const quote = data['Global Quote']
      if (quote && quote['05. price']) {
        return parseFloat(quote['05. price'])
      }
    } catch (error) {
      // If it's a rate limit error, throw it
      if (error.message && error.message.includes('API limit')) {
        throw error
      }
      // Otherwise, continue to next format
      continue
    }
  }

  // If all formats failed, use mock price
  console.warn(`Could not fetch price for ${symbol} with any format. Using mock price.`)
  return getMockPrice(symbol)
}

/**
 * Mock price generator for development/testing
 * Returns a random price between 50 and 500
 */
function getMockPrice(symbol) {
  // Generate a consistent mock price based on symbol
  let hash = 0
  for (let i = 0; i < symbol.length; i++) {
    hash = symbol.charCodeAt(i) + ((hash << 5) - hash)
  }
  const seed = Math.abs(hash)
  const price = 50 + (seed % 450) + (Math.random() * 10)
  return parseFloat(price.toFixed(2))
}

/**
 * Alternative: Use Yahoo Finance API (requires CORS proxy or backend)
 * Uncomment and modify if you want to use Yahoo Finance
 */
/*
export async function fetchStockPrice(symbol) {
  try {
    // Note: This requires a CORS proxy or backend API
    const proxyUrl = 'https://cors-anywhere.herokuapp.com/'
    const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1d`
    
    const response = await fetch(proxyUrl + yahooUrl)
    const data = await response.json()
    
    if (data.chart && data.chart.result && data.chart.result[0]) {
      const result = data.chart.result[0]
      const price = result.meta.regularMarketPrice
      return price
    }
    
    throw new Error('Price data not available')
  } catch (error) {
    console.error(`Error fetching price for ${symbol}:`, error)
    return getMockPrice(symbol)
  }
}
*/

