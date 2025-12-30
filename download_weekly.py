import os
import time
import warnings
import pandas as pd
import yfinance as yf

warnings.simplefilter("ignore")

# ================= CONFIG =================
INPUT_CSV = "nse_all_symbols.csv"
OUTPUT_FOLDER = "weekly_nse_data"

INTERVAL = "1wk"
PERIOD = "max"

BATCH_SIZE = 40
SLEEP_SECONDS = 1.5
# =========================================


def get_symbols_from_csv(path):
    df = pd.read_csv(path, header=None)
    return [s.strip() + ".NS" for s in df[0].dropna() if s.strip()]


def ensure_output_folder(folder):
    os.makedirs(folder, exist_ok=True)


def fetch_weekly_data(symbol):
    df = yf.download(
        tickers=symbol,
        period=PERIOD,
        interval=INTERVAL,
        progress=False,
        threads=False
    )

    if df.empty:
        return None

    # 🔧 FIX: Flatten MultiIndex columns (Yahoo returns these)
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)

    df.reset_index(inplace=True)
    df.insert(0, "Symbol", symbol)

    return df


if __name__ == "__main__":

    symbols = get_symbols_from_csv(INPUT_CSV)
    print(f"Loaded {len(symbols)} symbols")

    ensure_output_folder(OUTPUT_FOLDER)

    success = 0
    failed = []

    for i, symbol in enumerate(symbols, 1):
        print(f"[{i}/{len(symbols)}] Fetching {symbol}")

        file_path = os.path.join(OUTPUT_FOLDER, f"{symbol}.xlsx")

        # ⏭️ Resume mode
        if os.path.exists(file_path):
            print("  ⏭️ Already exists, skipping")
            continue

        try:
            df = fetch_weekly_data(symbol)

            if df is None:
                print("  ⚠️ No data returned")
                failed.append(symbol)
                continue

            # Optional: drop Adj Close if you don't want it
            # df.drop(columns=["Adj Close"], inplace=True, errors="ignore")

            df.to_excel(file_path, index=False)
            success += 1

        except Exception as e:
            print(f"  ❌ Error: {e}")
            failed.append(symbol)

        if i % BATCH_SIZE == 0:
            time.sleep(SLEEP_SECONDS)

    print("\n================ SUMMARY ================")
    print(f"Saved files : {success}")
    print(f"Failed      : {len(failed)}")

    if failed:
        failed_path = os.path.join(OUTPUT_FOLDER, "failed_symbols.csv")
        pd.Series(failed).to_csv(failed_path, index=False)
        print(f"⚠️ Failed symbols saved to: {failed_path}")
