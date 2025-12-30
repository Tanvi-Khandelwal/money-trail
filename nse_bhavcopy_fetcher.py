"""
NSE Bhavcopy Fetcher - Official NSE daily price data
One file per day contains ALL stocks - very efficient!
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
    "Referer": "https://www.nseindia.com/",
}

CACHE_DIR = "nse_bhavcopy_cache"
os.makedirs(CACHE_DIR, exist_ok=True)

def get_bhavcopy_for_date(date_obj, use_cache=True):
    """
    Fetch NSE bhavcopy for a specific date
    Format: https://archives.nseindia.com/products/content/sec_bhavdata_full_DDMMYYYY.csv
    Returns DataFrame with all stocks for that day
    """
    # Skip weekends
    if date_obj.weekday() >= 5:  # Saturday = 5, Sunday = 6
        return None
    
    cache_file = os.path.join(CACHE_DIR, f"bhavcopy_{date_obj.strftime('%Y%m%d')}.pkl")
    
    # Check cache first
    if use_cache and os.path.exists(cache_file):
        try:
            with open(cache_file, 'rb') as f:
                return pickle.load(f)
        except:
            pass
    
    # Format: DDMMYYYY (e.g., 25122024 for Dec 25, 2024)
    date_str = date_obj.strftime("%d%m%Y")
    url = f"https://archives.nseindia.com/products/content/sec_bhavdata_full_{date_str}.csv"
    
    try:
        session = requests.Session()
        session.headers.update(NSE_HEADERS)
        
        # First, visit NSE homepage to get cookies (helps avoid 403)
        try:
            session.get("https://www.nseindia.com/", timeout=5)
        except:
            pass
        
        response = session.get(url, timeout=30)
        response.raise_for_status()
        
        # Parse CSV
        df = pd.read_csv(StringIO(response.text))
        
        # Clean column names (remove leading/trailing spaces)
        df.columns = df.columns.str.strip()
        
        # Filter only EQ series
        if 'SERIES' in df.columns:
            df = df[df['SERIES'] == 'EQ'].copy()
        
        # Cache it
        try:
            with open(cache_file, 'wb') as f:
                pickle.dump(df, f)
        except:
            pass
        
        return df
    except requests.exceptions.HTTPError as e:
        if e.response.status_code == 404:
            # File doesn't exist (holiday/weekend)
            return None
        raise
    except Exception as e:
        # Try alternative URL format
        try:
            # Alternative: YYYYMMDD format
            alt_date_str = date_obj.strftime("%Y%m%d")
            alt_url = f"https://archives.nseindia.com/products/content/sec_bhavdata_full_{alt_date_str}.csv"
            response = session.get(alt_url, timeout=30)
            response.raise_for_status()
            df = pd.read_csv(StringIO(response.text))
            if 'SERIES' in df.columns:
                df = df[df['SERIES'] == 'EQ'].copy()
            return df
        except:
            return None

def get_stock_history_from_bhavcopy(symbol, years=10):
    """
    Build historical data for a stock by downloading daily bhavcopies
    Much more efficient: one download per day (not per stock!)
    """
    end_date = date.today()
    start_date = end_date - timedelta(days=years * 365)
    
    data_points = []
    current_date = start_date
    trading_days_processed = 0
    max_trading_days = 365 * years  # Approximate
    
    print(f"   📥 Building history from bhavcopy files (this may take a while)...")
    
    while current_date <= end_date and trading_days_processed < max_trading_days:
        df = get_bhavcopy_for_date(current_date)
        if df is not None and not df.empty:
            # Find the stock in the bhavcopy
            if 'SYMBOL' in df.columns:
                stock_data = df[df['SYMBOL'] == symbol]
                if not stock_data.empty:
                    row = stock_data.iloc[0]
                    try:
                        # Bhavcopy uses OPEN_PRICE, HIGH_PRICE, etc. (with underscores)
                        open_price = row.get('OPEN_PRICE', row.get('OPEN', 0))
                        high_price = row.get('HIGH_PRICE', row.get('HIGH', 0))
                        low_price = row.get('LOW_PRICE', row.get('LOW', 0))
                        close_price = row.get('CLOSE_PRICE', row.get('CLOSE', 0))
                        volume = row.get('TTL_TRD_QNTY', row.get('TOTTRDQTY', 0))
                        
                        data_points.append({
                            'Date': current_date,
                            'Open': float(open_price) if pd.notna(open_price) else 0,
                            'High': float(high_price) if pd.notna(high_price) else 0,
                            'Low': float(low_price) if pd.notna(low_price) else 0,
                            'Close': float(close_price) if pd.notna(close_price) else 0,
                            'Volume': int(volume) if pd.notna(volume) else 0
                        })
                        trading_days_processed += 1
                    except (ValueError, TypeError) as e:
                        pass
        
        current_date += timedelta(days=1)
        
        # Small delay to be respectful
        if trading_days_processed % 50 == 0 and trading_days_processed > 0:
            time.sleep(0.5)
            print(f"      Processed {trading_days_processed} trading days...")
    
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

