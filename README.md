# Stock Monitoring Application

A modern web application for monitoring your stock portfolio with real-time price updates.

## Features

- **Stock Management**: Add, edit, and delete stocks from your portfolio
- **Real-time Price Updates**: Fetch current stock prices via API
- **Local Storage**: All stock data (except current prices) is persisted in browser local storage
- **Auto-refresh on Load**: Current prices are automatically fetched when the application loads
- **Individual & Bulk Resync**: Resync prices for individual stocks or all stocks at once
- **Profit/Loss Tracking**: Automatic calculation of profit/loss based on current prices

## Table Columns

- Stock Name
- Buy Date
- Buy Price
- Quantity
- Target Price
- Current Price (fetched from API)
- Stop Loss
- P/L (Profit/Loss)
- Actions (Edit, Resync, Delete)

## Getting Started

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to the URL shown in the terminal (usually `http://localhost:5173`)

## API Configuration

The application uses Alpha Vantage API for fetching stock prices. To use real stock prices:

1. Get a free API key from [Alpha Vantage](https://www.alphavantage.co/support/#api-key)
2. Update the `API_KEY` in `src/services/stockApi.js`

**Note**: The application includes a mock price generator for development/testing purposes. For production use, configure a real stock API.

## Supported Stock Exchanges

The application supports stocks from multiple exchanges:

- **US Stocks**: Enter symbol as-is (e.g., `AAPL`, `GOOGL`, `MSFT`)
- **Indian NSE Stocks**: Enter symbol as-is (e.g., `RELIANCE`, `TCS`, `INFY`) - the app will automatically try NSE format
- **Indian BSE Stocks**: Enter BSE code as-is (e.g., `500325`, `532540`) - the app will automatically try BSE format

The application automatically detects and tries the appropriate exchange format, so you can enter symbols naturally without worrying about exchange prefixes.

## Project Structure

```
stock-monitoring/
├── src/
│   ├── components/
│   │   ├── StockTable.jsx      # Main table component
│   │   └── AddStockModal.jsx   # Modal for adding/editing stocks
│   ├── services/
│   │   └── stockApi.js         # API service for fetching prices
│   ├── utils/
│   │   └── storage.js          # Local storage utilities
│   ├── App.jsx                 # Main application component
│   ├── main.jsx               # Application entry point
│   └── index.css              # Global styles
├── index.html
├── package.json
└── vite.config.js
```

## Usage

1. **Add Stock**: Click the "Add Stock" button, fill in the form, and submit
2. **Edit Stock**: Click "Edit" in the Actions column for any stock
3. **Delete Stock**: Click "Delete" in the Actions column (confirmation required)
4. **Resync All**: Click "Resync Stocks" to update prices for all stocks
5. **Resync Individual**: Click "Resync" in the Actions column for a specific stock

## Data Persistence

- All stock data (except current prices) is saved to browser local storage
- Current prices are fetched fresh from the API on every page load
- Current prices are not persisted to avoid stale data

## Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

