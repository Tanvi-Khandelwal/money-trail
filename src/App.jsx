import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Navigation from './components/Navigation'
import StockMonitoring from './pages/StockMonitoring'
import FilterStocks from './pages/FilterStocks'

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200">
        <Navigation />
        <Routes>
          <Route path="/" element={<StockMonitoring />} />
          <Route path="/filter" element={<FilterStocks />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App
