"""
NSE Historical Data Fetcher using Official NSE Bhavcopy Archives
Free, no rate limits, authentic data directly from NSE
"""

import os
import time
import requests
import pandas as pd
from datetime import date, timedelta
from io import StringIO
import zipfile

NSE_BHAVCOPY_BASE = "https://archives.nseindia.com/products/content/sec_bhavdata_full.csv"
NSE_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
    "Connection": "keep-alive",
}

def get_nse_bhavcopy(date_obj):
    """
    Fetch NSE bhavcopy (daily price data) for a specific date
    Returns DataFrame with columns: SYMBOL, SERIES, OPEN, HIGH, LOW, CLOSE, etc.
    """
    # Format: https://archives.nseindia.com/products/content/sec_bhavdata_full_YYYYMMDD.csv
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
        return df
    except Exception as e:
        # If specific date file doesn't exist, try current date format
        if date_obj == date.today():
            try:
                url = NSE_BHAVCOPY_BASE
                response = session.get(url, timeout=30)
                response.raise_for_status()
                df = pd.read_csv(StringIO(response.text))
                df = df[df['SERIES'] == 'EQ'].copy()
                return df
            except:
                pass
        return None

def get_stock_history_from_bhavcopy(symbol, start_date, end_date):
    """
    Build historical data for a stock by downloading daily bhavcopies
    Note: This is slow but free and reliable
    """
    data_points = []
    current_date = start_date
    
    # Limit to last 5 years to avoid too many downloads
    max_days = 365 * 5
    days_processed = 0
    
    while current_date <= end_date and days_processed < max_days:
        # Skip weekends
        if current_date.weekday() < 5:  # Monday = 0, Friday = 4
            df = get_nse_bhavcopy(current_date)
            if df is not None:
                stock_data = df[df['SYMBOL'] == symbol]
                if not stock_data.empty:
                    row = stock_data.iloc[0]
                    data_points.append({
                        'Date': current_date,
                        'Open': float(row.get('OPEN', 0)),
                        'High': float(row.get('HIGH', 0)),
                        'Low': float(row.get('LOW', 0)),
                        'Close': float(row.get('CLOSE', 0)),
                        'Volume': int(row.get('TOTTRDQTY', 0))
                    })
            time.sleep(0.5)  # Be respectful to NSE servers
        
        current_date += timedelta(days=1)
        days_processed += 1
    
    if not data_points:
        return pd.DataFrame()
    
    result_df = pd.DataFrame(data_points)
    result_df.set_index('Date', inplace=True)
    return result_df

def get_stock_history_monthly(symbol, years=10):
    """
    Get monthly aggregated data for a stock
    Downloads daily data and aggregates to monthly
    """
    end_date = date.today()
    start_date = end_date - timedelta(days=years * 365)
    
    print(f"   📥 Downloading daily data for {symbol} (this may take a while)...")
    daily_df = get_stock_history_from_bhavcopy(symbol, start_date, end_date)
    
    if daily_df.empty:
        return pd.DataFrame()
    
    # Aggregate to monthly (last trading day of each month)
    monthly_df = daily_df.resample('M').agg({
        'Open': 'first',
        'High': 'max',
        'Low': 'min',
        'Close': 'last',
        'Volume': 'sum'
    })
    
    return monthly_df

