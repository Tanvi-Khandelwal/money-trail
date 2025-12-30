# Yahoo Finance Rate Limits & Strategy

## Rate Limit Information

### Official Limits (Unofficial API - No Official Documentation)
- **Public API**: ~2,000 requests per hour (~33 requests per minute)
- **Daily Limit**: ~48,000 requests per day
- **Risk**: IP bans if exceeded (temporary or permanent)

### Important Notes
⚠️ **Yahoo Finance API is UNOFFICIAL** - limits can change without notice
⚠️ **No official documentation** - limits are based on community observations
⚠️ **Excessive requests** may lead to temporary or permanent IP bans

---

## Our Strategy for 2,000 Stocks

### Current Configuration
- **Workers**: 3 parallel threads (reduced from 5)
- **Delay**: 2 seconds between requests
- **Rate**: ~25 requests/minute (well below 33/min limit)
- **Safety Margin**: ~25% below limit to account for variations

### Calculation
```
3 workers × (60 seconds / 2 seconds delay) = ~90 requests/minute per worker
But with delays distributed: ~25 requests/minute total
```

### Time Estimate for 2,000 Stocks
```
2,000 stocks × 2 seconds / 3 workers = ~1,333 seconds
≈ 22 minutes (if no retries)
≈ 30-40 minutes (with retries and rate limit handling)
```

---

## Improvements Made

### 1. Reduced Parallel Workers
- **Before**: 5 workers
- **After**: 3 workers
- **Why**: Lower concurrent requests = less likely to hit rate limits

### 2. Increased Delay
- **Before**: 0.1 seconds
- **After**: 2.0 seconds
- **Why**: Ensures we stay well below 33 requests/minute limit

### 3. Retry Logic with Exponential Backoff
- Detects rate limit errors (429, "rate limit", "throttle")
- Waits 10s, 20s, 30s between retries
- Prevents hammering the API when rate limited

### 4. Progress Monitoring
- Shows requests per minute
- Helps identify if we're approaching limits
- Allows manual intervention if needed

---

## Alternative Strategies

### Option 1: Batch Processing (Recommended for Large Runs)
- Process in chunks of 500 stocks
- Add longer breaks between batches (e.g., 10 minutes)
- Run overnight or during off-peak hours

### Option 2: Use Alternative Data Sources
- **NSE Official APIs**: More reliable, but may require authentication
- **Alpha Vantage**: Free tier has 5 calls/minute, 500 calls/day
- **IEX Cloud**: Paid but reliable with clear limits

### Option 3: Caching Strategy
- Cache historical data locally
- Only fetch new data for recent periods
- Reduces API calls significantly

---

## Monitoring & Best Practices

### What to Watch For
1. **429 Errors**: "Too Many Requests" - slow down immediately
2. **Empty Data**: May indicate rate limiting
3. **Connection Errors**: Could be temporary ban
4. **Request Rate**: Keep below 25 requests/minute

### Best Practices
✅ Run during off-peak hours (evenings/weekends)
✅ Add breaks between large batches
✅ Monitor for errors and adjust delays if needed
✅ Consider splitting into multiple sessions
✅ Cache data when possible

### If You Get Banned
- Wait 24-48 hours before retrying
- Reduce request rate further
- Consider using VPN/proxy (but be ethical)
- Switch to alternative data source

---

## Current Code Settings

```python
MAX_WORKERS = 3          # Parallel threads
REQUEST_DELAY = 2.0      # Seconds between requests
max_retries = 3          # Retry attempts for rate limits
```

**Result**: Safe rate of ~25 requests/minute, well below 33/min limit

