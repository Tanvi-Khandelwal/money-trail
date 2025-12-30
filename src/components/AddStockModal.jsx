import React, { useState, useEffect } from 'react'

function AddStockModal({ isOpen, onClose, onAdd, onEdit, editingStock }) {
  const [formData, setFormData] = useState({
    stockName: '',
    buyDate: '',
    buyPrice: '',
    quantity: '',
    targetPrice: '',
    stopLoss: '',
  })

  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (editingStock) {
      setFormData({
        stockName: editingStock.stockName || '',
        buyDate: editingStock.buyDate || '',
        buyPrice: editingStock.buyPrice || '',
        quantity: editingStock.quantity || '',
        targetPrice: editingStock.targetPrice || '',
        stopLoss: editingStock.stopLoss || '',
      })
    } else {
      setFormData({
        stockName: '',
        buyDate: '',
        buyPrice: '',
        quantity: '',
        targetPrice: '',
        stopLoss: '',
      })
    }
    setErrors({})
  }, [editingStock, isOpen])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }))
    }
  }

  const validate = () => {
    const newErrors = {}

    if (!formData.stockName.trim()) {
      newErrors.stockName = 'Stock name is required'
    }

    if (!formData.buyPrice || parseFloat(formData.buyPrice) <= 0) {
      newErrors.buyPrice = 'Valid buy price is required'
    }

    if (!formData.quantity || parseInt(formData.quantity) <= 0) {
      newErrors.quantity = 'Valid quantity is required'
    }

    // Target price and stop loss are optional, but if provided, must be valid
    if (formData.targetPrice && parseFloat(formData.targetPrice) <= 0) {
      newErrors.targetPrice = 'Target price must be greater than 0'
    }

    if (formData.stopLoss && parseFloat(formData.stopLoss) <= 0) {
      newErrors.stopLoss = 'Stop loss must be greater than 0'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (validate()) {
      const submitData = {
        stockName: formData.stockName.trim(),
        buyPrice: parseFloat(formData.buyPrice),
        quantity: parseInt(formData.quantity),
        targetPrice: formData.targetPrice ? parseFloat(formData.targetPrice) : null,
        stopLoss: formData.stopLoss ? parseFloat(formData.stopLoss) : null,
      }

      // Preserve buyDate when editing (if it exists)
      if (editingStock && editingStock.buyDate) {
        submitData.buyDate = editingStock.buyDate
      }

      if (editingStock) {
        onEdit(submitData)
      } else {
        onAdd(submitData)
      }
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {editingStock ? 'Edit Stock' : 'Add Stock'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Stock Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="stockName"
                value={formData.stockName}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.stockName ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="e.g., AAPL, RELIANCE, TCS, 500325"
              />
              {errors.stockName && (
                <p className="mt-1 text-sm text-red-500">{errors.stockName}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                US stocks: AAPL, GOOGL | Indian NSE: RELIANCE, TCS | Indian BSE: 500325, 532540
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Buy Price <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="buyPrice"
                value={formData.buyPrice}
                onChange={handleChange}
                step="0.01"
                min="0"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.buyPrice ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="0.00"
              />
              {errors.buyPrice && (
                <p className="mt-1 text-sm text-red-500">{errors.buyPrice}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Quantity <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="quantity"
                value={formData.quantity}
                onChange={handleChange}
                min="1"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.quantity ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="0"
              />
              {errors.quantity && (
                <p className="mt-1 text-sm text-red-500">{errors.quantity}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Target Price
              </label>
              <input
                type="number"
                name="targetPrice"
                value={formData.targetPrice}
                onChange={handleChange}
                step="0.01"
                min="0"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.targetPrice ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Optional"
              />
              {errors.targetPrice && (
                <p className="mt-1 text-sm text-red-500">{errors.targetPrice}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Stop Loss
              </label>
              <input
                type="number"
                name="stopLoss"
                value={formData.stopLoss}
                onChange={handleChange}
                step="0.01"
                min="0"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.stopLoss ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Optional"
              />
              {errors.stopLoss && (
                <p className="mt-1 text-sm text-red-500">{errors.stopLoss}</p>
              )}
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              {editingStock ? 'Update' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AddStockModal

