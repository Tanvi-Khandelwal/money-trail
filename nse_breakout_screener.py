import pandas as pd
import time
import os
from concurrent.futures import ThreadPoolExecutor, as_completed
import threading
from datetime import date, timedelta
from nse_bhavcopy_fetcher import get_stock_history_from_bhavcopy

# ---------------- CONFIG ---------------- #
CSV_FILE = "nse_all_symbols.csv"  # Your exhaustive list of NSE stocks
OUTPUT_DIR = "output"
MAX_WORKERS = 2  # Conservative for NSE archives (be respectful)
# NSE bhavcopy archives: Free, no official rate limits, but be respectful
# ---------------------------------------- #

os.makedirs(OUTPUT_DIR, exist_ok=True)

# Thread-safe list for results
results_lock = threading.Lock()
results = []

def get_stock_tickers(limit=None):
    """Loads stock symbols from CSV file (no .NS suffix needed for NSE archives)."""
    try:
        # Read CSV - handle both with and without header
        df = pd.read_csv(CSV_FILE)
        
        # Check if 'Symbol' column exists, if not use first column
        if 'Symbol' in df.columns:
            symbols = df['Symbol'].astype(str).tolist()
        else:
            # No header, use first column
            symbols = df.iloc[:, 0].astype(str).tolist()
        
        if limit:
            symbols = symbols[:limit]
            print(f"⚠️  Limiting to first {limit} stocks for testing")
        print(f"✅ Loaded {len(symbols)} symbols from {CSV_FILE}")
        return symbols  # No .NS suffix needed for NSE archives
    except Exception as e:
        print(f"❌ Error loading ticker list from {CSV_FILE}: {e}")
        import traceback
        traceback.print_exc()
        return []

def process_stock(symbol):
    """Process a single stock symbol using NSE bhavcopy archives"""
    ticker_start = time.time()
    print(f"\n🔍 Processing {symbol}...")
    
    try:
        # Fetch historical data from NSE bhavcopy archives
        print(f"   Step 1: Fetching historical data from NSE bhavcopy archives...")
        api_start = time.time()
        
        df = get_stock_history_from_bhavcopy(symbol, years=10)
        api_time = time.time() - api_start
        print(f"   ✅ Data fetched in {api_time:.2f}s - Got {len(df)} rows")
        
        if df.empty:
            print(f"   ⚠️  No data available for {symbol}")
            return None
            
            if len(df) < 72:  # Skip if less than 6 years of data
                print(f"   ⚠️  Insufficient data: {len(df)} rows (need 72+)")
                return None
            
            print(f"   Step 2: Processing data (calculations)...")
            calc_start = time.time()
            
            # Find the Major Resistance (Peak between 5 and 15 years ago)
            # We ignore the last 3 years to find the 'old' level
            historical_data = df.iloc[:-36] if len(df) > 36 else df
            major_res = historical_data['High'].max()
            res_date = historical_data['High'].idxmax()
            print(f"      • Historic high: {major_res:.2f} (from {res_date.year if hasattr(res_date, 'year') else res_date})")
           
            # Check for Failed Retest (tried to hit that level in the last 3 years)
            recent_data = df.iloc[-36:-2] if len(df) > 36 else df.iloc[:-2]
            recent_max = recent_data['High'].max()
            has_retest = abs(recent_max - major_res) / major_res < 0.06  # Within 6%
            print(f"      • Recent max: {recent_max:.2f} (retest: {has_retest})")
           
            # Current Price Check
            current_price = df['Close'].iloc[-1]
            dist_to_res = (major_res - current_price) / major_res
            calc_time = time.time() - calc_start
            print(f"      • Current price: {current_price:.2f}")
            print(f"      • Distance to historic high: {dist_to_res*100:.2f}%")
            print(f"   ✅ Calculations done in {calc_time:.3f}s")
            
            # THE CATCH: Within 4% of the old high and has a retest history
            total_time = time.time() - ticker_start
            print(f"\n   📊 TIMING BREAKDOWN:")
            print(f"      • API data fetch: {api_time:.2f}s ({api_time/total_time*100:.1f}% of total)")
            print(f"      • Data processing: {calc_time:.3f}s ({calc_time/total_time*100:.1f}% of total)")
            print(f"      • Total time: {total_time:.2f}s")
            
            if dist_to_res < 0.04 and dist_to_res > -0.02 and has_retest:
                print(f"\n   ✅ MATCH! Stock qualifies for breakout screener")
                res_year = res_date.year if hasattr(res_date, 'year') else int(str(res_date)[:4])
                return {
                    "Symbol": symbol,
                    "Current Price": round(current_price, 2),
                    "Historic Level": round(major_res, 2),
                    "Year of High": res_year,
                    "Distance %": f"{round(dist_to_res * 100, 2)}%"
                }
            else:
                print(f"\n   ❌ No match - Criteria not met")
                return None
            
    except Exception as e:
        error_msg = str(e)[:100] if str(e) else "Unknown error"
        print(f"   ❌ Error processing {symbol}: {error_msg}")
        return None

def scan_indian_market(limit=None):
    tickers = get_stock_tickers(limit=limit)
    if not tickers:
        print("❌ Failed to load ticker list. Exiting.")
        return pd.DataFrame()
       
    print(f"Starting scan for {len(tickers)} stocks. This may take a while...")
    print(f"Using {MAX_WORKERS} parallel workers...")
    print(f"📝 Note: Using NSE bhavcopy archives (free, official, no rate limits)")
    print(f"💡 Tip: Bhavcopy files are cached locally for faster subsequent runs")
    print(f"⏱️  Estimated time: ~{len(tickers) * 3 / 60:.1f} minutes per stock (first run slower due to downloads)\n")
   
    start_time = time.time()
    completed = 0
    api_times = []  # Track API call times
    total_times = []  # Track total processing times
    
    print("🚀 Starting to process stocks...\n")
    
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        # Submit all tasks
        print(f"📤 Submitting {len(tickers)} tasks to {MAX_WORKERS} workers...")
        future_to_symbol = {executor.submit(process_stock, symbol): symbol for symbol in tickers}
        print(f"✅ All tasks submitted. Waiting for results...\n")
       
        # Process completed tasks
        for future in as_completed(future_to_symbol):
            task_start = time.time()
            completed += 1
            symbol = future_to_symbol[future]
           
            try:
                result = future.result(timeout=120)  # Increased timeout to 2 minutes
                if result:
                    with results_lock:
                        results.append(result)
            except Exception as e:
                error_msg = str(e)[:100] if str(e) else "Unknown error"
                if "timeout" in error_msg.lower():
                    print(f"⏱️  Timeout for {ticker} after 120s")
                # Silently skip other errors
            
            task_time = time.time() - task_start
            total_times.append(task_time)
           
            # Progress update - more frequent at start, then every 25
            if completed == 1:
                print(f"✅ First stock completed! ({symbol}) - Time: {task_time:.2f}s")
            elif completed <= 5:
                print(f"✅ Stock {completed}/{len(tickers)} completed ({symbol}) - Time: {task_time:.2f}s")
            elif completed % 25 == 0:
                elapsed_time = time.time() - start_time
                rate = completed / elapsed_time * 60 if elapsed_time > 0 else 0  # requests per minute
                avg_time = sum(total_times[-25:]) / min(25, len(total_times)) if total_times else 0
                print(f"Scanned {completed}/{len(tickers)} stocks... (Found {len(results)} matches)")
                print(f"  📊 Rate: {rate:.1f} req/min | Avg time per stock: {avg_time:.2f}s | Elapsed: {elapsed_time/60:.1f} min")
           
            # Small delay to be respectful to NSE servers
            # NSE archives don't have strict rate limits, but we should be respectful
            time.sleep(0.5 / MAX_WORKERS)  # 0.5s delay distributed across workers
   
    elapsed_time = time.time() - start_time
    print(f"\n✅ Completed scanning {completed} stocks")
    print(f"⏱️  Time taken: {elapsed_time:.2f} seconds ({elapsed_time/60:.2f} minutes)")
    
    # Performance analysis
    if total_times:
        avg_time = sum(total_times) / len(total_times)
        min_time = min(total_times)
        max_time = max(total_times)
        print(f"\n📊 Performance Analysis:")
        print(f"  • Average time per stock: {avg_time:.2f}s")
        print(f"  • Fastest stock: {min_time:.2f}s")
        print(f"  • Slowest stock: {max_time:.2f}s")
        print(f"  • Average processing time per stock: {avg_time:.2f}s")
    
    return pd.DataFrame(results)

# Run the Scanner
print("="*50)
print("NSE STOCKS MULTI-YEAR BREAKOUT SCANNER")
print("="*50)
print()

# For testing: use a known good stock to identify bottleneck
TEST_MODE = True
TEST_STOCK = "RELIANCE.NS"  # Known good stock for testing
print(f"🧪 TEST MODE: Testing with {TEST_STOCK} to identify bottleneck\n")

start_total = time.time()

if TEST_MODE:
    # Test with single known stock (remove .NS if present)
    test_symbol = TEST_STOCK.replace(".NS", "")
    print(f"Testing with {test_symbol}...\n")
    test_result = process_stock(test_symbol)
    if test_result:
        findings = pd.DataFrame([test_result])
    else:
        findings = pd.DataFrame()
else:
    findings = scan_indian_market(limit=TEST_LIMIT if 'TEST_LIMIT' in locals() else None)

end_total = time.time()
total_time = end_total - start_total

if not findings.empty:
    print("\n" + "="*50)
    print("STOCKS NEAR MULTI-YEAR BREAKOUT")
    print("="*50)
    print(f"\nFound {len(findings)} stocks matching criteria:\n")
    print(findings.to_string(index=False))
    
    # Save Excel file
    excel_path = f"{OUTPUT_DIR}/nse_breakout_screener.xlsx"
    with pd.ExcelWriter(excel_path, engine="openpyxl") as writer:
        findings.to_excel(writer, index=False, sheet_name="Screener")
    print(f"\n💾 Detailed results saved to: {excel_path}")
    
    # Save simple text file with just stock symbols (clean, without .NS)
    txt_path = f"{OUTPUT_DIR}/qualifying_stocks.txt"
    with open(txt_path, "w") as f:
        for symbol in findings["Symbol"].tolist():
            f.write(f"{symbol}\n")
    print(f"💾 Stock symbols saved to: {txt_path}")
    
    print("\n📋 Qualifying Stocks:")
    print("-" * 50)
    for symbol in findings["Symbol"].tolist():
        print(f"  • {symbol}")
    print("-" * 50)
else:
    print("\n⚠️  No stocks currently match the criteria.")

# Log total execution time
print("\n" + "="*50)
print(f"⏱️  TOTAL EXECUTION TIME: {total_time:.2f} seconds ({total_time/60:.2f} minutes)")
if TEST_MODE:
    print(f"📊 Time for test stock: {total_time:.2f} seconds")
else:
    test_limit = TEST_LIMIT if 'TEST_LIMIT' in locals() else len(findings)
    print(f"📊 Average time per stock: {total_time/test_limit:.2f} seconds")
print("="*50)
