"""
Efficient NSE Historical Data Fetcher
Uses NSE bhavcopy archives - one file per day contains ALL stocks
Much more efficient than fetching per stock
"""

import os
import time
import requests
import pandas as pd
from datetime import date, timedelta
from io import StringIO
import pickle

NSE_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
    "Connection": "keep-alive",
}

CACHE_DIR = "nse_data_cache"
os.makedirs(CACHE_DIR, exist_ok=True)

def get_bhavcopy_for_date(date_obj, use_cache=True):
    """
    Fetch NSE bhavcopy for a specific date
    One file contains ALL stocks - much more efficient!
    Returns DataFrame with all stocks for that day
    """
    cache_file = os.path.join(CACHE_DIR, f"bhavcopy_{date_obj.strftime('%Y%m%d')}.pkl")
    
    # Check cache first
    if use_cache and os.path.exists(cache_file):
        try:
            with open(cache_file, 'rb') as f:
                return pickle.load(f)
        except:
            pass
    
    # Format: https://archives.nseindia.com/products/content/sec_bhavdata_full_DDMMYYYY.csv
    date_str = date_obj.strftime("%d%m%Y")
    url = f"https://archives.nseindia.com/products/content/sec_bhavdata_full_{date_str}.csv"
    
    try:
        session = requests.Session()
        session.headers.update(NSE_HEADERS)
        response = session.get(url, timeout=30)
        response.raise_for_status()
        
        # Parse CSV
        df = pd.read_csv(StringIO(response.text))
        # Filter only EQ series
        df = df[df['SERIES'] == 'EQ'].copy()
        
        # Cache it
        try:
            with open(cache_file, 'wb') as f:
                pickle.dump(df, f)
        except:
            pass
        
        return df
    except Exception as e:
        # File might not exist for that date (holiday/weekend)
        return None

def get_stock_history_efficient(symbol, years=10):
    """
    Efficiently get historical data by downloading daily bhavcopies
    and extracting the stock we need
    """
    end_date = date.today()
    start_date = end_date - timedelta(days=years * 365)
    
    data_points = []
    current_date = start_date
    trading_days = 0
    max_trading_days = 365 * years  # Approximate
    
    print(f"   📥 Fetching data for {symbol}...")
    
    while current_date <= end_date and trading_days < max_trading_days:
        # Skip weekends
        if current_date.weekday() < 5:  # Monday = 0, Friday = 4
            df = get_bhavcopy_for_date(current_date)
            if df is not None:
                stock_data = df[df['SYMBOL'] == symbol]
                if not stock_data.empty:
                    row = stock_data.iloc[0]
                    try:
                        data_points.append({
                            'Date': current_date,
                            'Open': float(row.get('OPEN', 0)),
                            'High': float(row.get('HIGH', 0)),
                            'Low': float(row.get('LOW', 0)),
                            'Close': float(row.get('CLOSE', 0)),
                            'Volume': int(row.get('TOTTRDQTY', 0)) if pd.notna(row.get('TOTTRDQTY')) else 0
                        })
                    except:
                        pass
                trading_days += 1
                # Small delay to be respectful
                if trading_days % 10 == 0:
                    time.sleep(0.2)
        
        current_date += timedelta(days=1)
    
    if not data_points:
        return pd.DataFrame()
    
    result_df = pd.DataFrame(data_points)
    result_df.set_index('Date', inplace=True)
    
    # Aggregate to monthly (last trading day of each month)
    monthly_df = result_df.resample('M').agg({
        'Open': 'first',
        'High': 'max',
        'Low': 'min',
        'Close': 'last',
        'Volume': 'sum'
    })
    
    return monthly_df

