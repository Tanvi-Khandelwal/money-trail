"""
Utility module to fetch and cache all NSE equity symbols (EQ series).

Usage:

from nse_symbols import get_all_nse_symbols

symbols = get_all_nse_symbols()
"""

import os
import time
import requests
import pandas as pd
from io import StringIO

NSE_EQUITY_URL = "https://archives.nseindia.com/content/equities/EQUITY_L.csv"

CACHE_FILE = "nse_all_symbols.csv"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9",
    "Accept-Language": "en-US,en;q=0.9",
    "Connection": "keep-alive",
}

def _download_from_nse(retries=3, delay=2):
    """Download equity symbol list from NSE"""
    for attempt in range(retries):
        try:
            response = requests.get(
                NSE_EQUITY_URL,
                headers=HEADERS,
                timeout=10
            )
            response.raise_for_status()
            return response.text
        except Exception as e:
            if attempt < retries - 1:
                time.sleep(delay)
            else:
                raise RuntimeError("Failed to fetch NSE symbols") from e

def _parse_symbols(csv_text):
    """Parse NSE CSV and return clean EQ symbols"""
    df = pd.read_csv(StringIO(csv_text))
    # Normalize column names
    df.columns = [c.strip().upper() for c in df.columns]
    # Keep only EQ series
    df = df[df["SERIES"] == "EQ"]
    symbols = (
        df["SYMBOL"]
        .astype(str)
        .str.strip()
        .unique()
        .tolist()
    )
    symbols.sort()
    return symbols

def get_all_nse_symbols(force_refresh=False):
    """
    Returns list of all NSE equity symbols.

    - Uses cached file if available
    - Set force_refresh=True to re-download
    """
    if os.path.exists(CACHE_FILE) and not force_refresh:
        df = pd.read_csv(CACHE_FILE)
        return df["Symbol"].tolist()

    csv_text = _download_from_nse()
    symbols = _parse_symbols(csv_text)

    # Cache locally
    pd.DataFrame(symbols, columns=["Symbol"]).to_csv(
        CACHE_FILE, index=False
    )

    return symbols

if __name__ == "__main__":
    syms = get_all_nse_symbols(force_refresh=True)
    print(f"✅ Total NSE EQ stocks: {len(syms)}")
    print("Sample:", syms[:20])

