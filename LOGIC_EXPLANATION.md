# Stock Screener Logic Explanation

## Core Strategy
The screener identifies stocks that are **near a multi-year historic high** and have **previously attempted to break that level** (retest pattern). This suggests potential breakout opportunities.

---

## Step-by-Step Logic Breakdown

### 1. Data Collection (Line 38-39)
```python
stock = yf.Ticker(ticker)
df = stock.history(period="max", interval="1mo")
```
- **What it does**: Fetches ALL available monthly historical data
- **Why monthly**: Reduces noise, focuses on long-term patterns
- **Edge Case**: If stock is newly listed (< 6 years), it's skipped (line 41-42)

### 2. Minimum Data Requirement (Line 41-42)
```python
if len(df) < 72:  # Skip if less than 6 years of data
    return None
```
- **Logic**: 72 months = 6 years of monthly data
- **Why**: Need enough history to find "old" resistance levels
- **Edge Cases**:
  - **New IPOs**: Automatically excluded (not enough history)
  - **Delisted stocks**: May have partial data, but will be skipped if < 72 months
  - **Suspended stocks**: May return empty data, handled by exception

### 3. Finding Historic Resistance (Line 46-48)
```python
historical_data = df.iloc[:-36]  # All data EXCEPT last 36 months (3 years)
major_res = historical_data['High'].max()  # Highest price in that period
res_date = historical_data['High'].idxmax()  # When it occurred
```
- **What it does**: Finds the highest price from 3+ years ago
- **Why exclude last 3 years**: We want an "old" resistance level, not recent highs
- **Edge Cases**:
  - **Stock with single peak 10 years ago**: ✅ Perfect candidate
  - **Stock with multiple peaks**: Takes the highest one
  - **Stock that peaked recently (within 3 years)**: The peak is ignored, uses older data
  - **Stock that never had a significant peak**: May find a minor high, but retest check will filter it

### 4. Checking for Retest Pattern (Line 51-53)
```python
recent_data = df.iloc[-36:-2]  # Last 3 years, excluding last 2 months
recent_max = recent_data['High'].max()
has_retest = abs(recent_max - major_res) / major_res < 0.06  # Within 6%
```
- **What it does**: Checks if stock came within 6% of the historic high in last 3 years
- **Why**: Shows the stock "remembered" that level and tried to break it
- **Edge Cases**:
  - **Stock touched exactly at historic high**: `has_retest = True` (0% difference)
  - **Stock came within 5.9%**: ✅ Qualifies (within 6% threshold)
  - **Stock came within 6.1%**: ❌ Doesn't qualify (just missed)
  - **Stock never came close**: `has_retest = False`, filtered out
  - **Why exclude last 2 months**: Avoids using incomplete/volatile recent data

### 5. Current Price Distance Check (Line 56-57)
```python
current_price = df['Close'].iloc[-1]  # Most recent closing price
dist_to_res = (major_res - current_price) / major_res
```
- **What it does**: Calculates how far current price is from historic high
- **Formula**: `(Historic High - Current Price) / Historic High`
- **Result interpretation**:
  - `dist_to_res = 0.04` → Current price is 4% BELOW historic high
  - `dist_to_res = -0.02` → Current price is 2% ABOVE historic high (already broke out!)
  - `dist_to_res = 0.10` → Current price is 10% below (too far)

### 6. Final Filter (Line 60)
```python
if dist_to_res < 0.04 and dist_to_res > -0.02 and has_retest:
```
**Three conditions must ALL be true:**

#### Condition 1: `dist_to_res < 0.04`
- Current price must be **within 4% below** the historic high
- **Edge Cases**:
  - Price at 3.9% below: ✅ Qualifies
  - Price at 4.1% below: ❌ Too far away
  - **Rationale**: Only stocks very close to breaking out

#### Condition 2: `dist_to_res > -0.02`
- Current price can be **up to 2% above** the historic high
- **Edge Cases**:
  - Price at 1.9% above: ✅ Qualifies (just broke out)
  - Price at 2.1% above: ❌ Already broke out significantly
  - **Rationale**: Catches stocks that just broke out (early signal)

#### Condition 3: `has_retest == True`
- Must have retested the level in last 3 years
- **Edge Cases**:
  - Stock near high but never retested: ❌ Filtered out
  - Stock retested but now far from high: ❌ Filtered out by condition 1

---

## Visual Example

```
Price Chart:
                    ┌─── Historic High (₹100) - 10 years ago
                    │
                    │
        ┌───────────┘  ← Retest attempt (₹96) - 2 years ago (within 6%)
        │
        │
    ┌───┘  ← Current Price (₹98) - Within 4% of historic high
    │
    │
    └─── Historical data (3+ years ago)
```

**This stock QUALIFIES because:**
1. Historic high = ₹100 (from 10 years ago)
2. Retest = ₹96 (2 years ago, within 6% of ₹100) ✅
3. Current = ₹98 (2% below ₹100, within 4% threshold) ✅

---

## Edge Cases Summary

### ✅ WILL QUALIFY:
1. Stock at 3.9% below historic high, retested 2 years ago
2. Stock at 1% above historic high (just broke out), retested 1 year ago
3. Stock at exactly historic high, retested 3 years ago

### ❌ WON'T QUALIFY:
1. **Too far below**: Stock at 5% below historic high (exceeds 4% limit)
2. **Too far above**: Stock at 3% above historic high (exceeds 2% limit)
3. **No retest**: Stock near high but never came within 6% in last 3 years
4. **Insufficient data**: Stock with less than 6 years of history
5. **Recent peak**: Stock that peaked within last 3 years (uses older data instead)

### ⚠️ BOUNDARY CASES:
- **Exactly 4% below**: ❌ Doesn't qualify (`< 0.04` means strictly less than)
- **Exactly 2% above**: ❌ Doesn't qualify (`> -0.02` means strictly greater than)
- **Exactly 6% retest**: ❌ Doesn't qualify (`< 0.06` means strictly less than)

---

## Potential Issues & Improvements

### Current Limitations:
1. **Fixed thresholds**: 4%, 2%, 6% are hardcoded - might miss good opportunities
2. **No volume check**: Doesn't verify if retest had significant volume
3. **No trend confirmation**: Doesn't check if stock is in uptrend
4. **Monthly data only**: Might miss intra-month patterns

### Possible Enhancements:
1. Make thresholds configurable
2. Add volume analysis to retest
3. Add moving average filters (e.g., price above 50-day MA)
4. Add RSI or other momentum indicators
5. Consider daily data for more precision

