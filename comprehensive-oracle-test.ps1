# Comprehensive Stock Oracle Test Suite
# Tests all types of stocks, cryptocurrencies, and query patterns

$baseUrl = "http://localhost:3000/api/oracle/raw"
$headers = @{"Content-Type"="application/json"}

Write-Host "🔍 COMPREHENSIVE STOCK ORACLE TEST SUITE" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

# Test Categories
$testCategories = @{
    "Major Tech Stocks" = @("apple", "microsoft", "google", "amazon", "tesla", "meta", "netflix", "nvidia")
    "Financial Stocks" = @("jpmorgan", "bank of america", "wells fargo", "goldman sachs", "morgan stanley")
    "Healthcare Stocks" = @("johnson & johnson", "pfizer", "moderna", "unitedhealth", "anthem")
    "Consumer Stocks" = @("coca cola", "pepsi", "mcdonalds", "starbucks", "walmart", "disney", "nike")
    "Energy Stocks" = @("exxon", "chevron", "conocophillips", "schlumberger")
    "Major Cryptocurrencies" = @("bitcoin", "ethereum", "cardano", "solana", "polkadot", "chainlink", "litecoin", "ripple")
    "Indices" = @("s&p 500", "dow jones", "nasdaq", "russell 2000")
    "ETFs" = @("spy", "qqq", "voo", "vti", "vt", "bnd", "tlt", "gld")
    "Commodities" = @("gold", "silver", "oil", "natural gas", "copper")
    "Currencies" = @("euro", "pound", "yen", "yuan")
}

# Query Patterns
$queryPatterns = @(
    "What is the current price of {symbol}?",
    "Show me {symbol} price history for the last month",
    "How has {symbol} performed over the past 6 months?",
    "What is the market cap of {symbol}?",
    "Compare {symbol} with the S&P 500",
    "Is {symbol} a good investment right now?",
    "What is the volatility of {symbol}?",
    "Show me the trading volume for {symbol}",
    "What is the 52-week range for {symbol}?",
    "How does {symbol} correlate with bitcoin?"
)

$results = @{
    "Total Tests" = 0
    "Passed" = 0
    "Failed" = 0
    "Errors" = @()
    "Performance" = @()
}

function Test-OracleQuery {
    param(
        [string]$Category,
        [string]$Symbol,
        [string]$Query
    )
    
    $results["Total Tests"]++
    $testName = "$Category - $Symbol"
    
    try {
        $body = @{
            oracle = "stock-oracle"
            query = $Query
        } | ConvertTo-Json -Depth 10
        
        $startTime = Get-Date
        $response = Invoke-WebRequest -Uri $baseUrl -Method POST -Headers $headers -Body $body
        $endTime = Get-Date
        $processingTime = ($endTime - $startTime).TotalMilliseconds
        
        if ($response.StatusCode -eq 200) {
            $result = $response.Content | ConvertFrom-Json
            
            if ($result.success) {
                $symbolsFound = $result.data.totalSymbols
                $hasHistoricalData = $result.data.hasHistoricalData
                $timeRange = $result.data.timeRange
                
                Write-Host "✅ $testName" -ForegroundColor Green
                Write-Host "   📊 Symbols: $symbolsFound, Historical: $hasHistoricalData, TimeRange: $timeRange, Time: ${processingTime}ms"
                
                $results["Passed"]++
                $results["Performance"] += $processingTime
                
                return $true
            } else {
                Write-Host "❌ $testName - Oracle failed: $($result.error)" -ForegroundColor Red
                $results["Failed"]++
                $results["Errors"] += "$testName: $($result.error)"
                return $false
            }
        } else {
            Write-Host "❌ $testName - HTTP Error: $($response.StatusCode)" -ForegroundColor Red
            $results["Failed"]++
            $results["Errors"] += "$testName: HTTP $($response.StatusCode)"
            return $false
        }
    } catch {
        Write-Host "❌ $testName - Exception: $($_.Exception.Message)" -ForegroundColor Red
        $results["Failed"]++
        $results["Errors"] += "$testName: $($_.Exception.Message)"
        return $false
    }
}

# Run comprehensive tests
Write-Host "`n🚀 Starting comprehensive oracle tests..." -ForegroundColor Yellow

foreach ($category in $testCategories.Keys) {
    Write-Host "`n📈 Testing $category:" -ForegroundColor Magenta
    
    foreach ($symbol in $testCategories[$category]) {
        # Test basic price query
        $basicQuery = "What is the current price of $symbol?"
        Test-OracleQuery -Category $category -Symbol $symbol -Query $basicQuery
        
        # Test historical data query
        $historicalQuery = "Show me $symbol price history for the last month"
        Test-OracleQuery -Category $category -Symbol $symbol -Query $historicalQuery
        
        Start-Sleep -Milliseconds 100  # Rate limiting
    }
}

# Test complex queries
Write-Host "`n🧠 Testing complex query patterns:" -ForegroundColor Magenta

$complexQueries = @(
    "Compare bitcoin, ethereum, and apple stock performance over the last 3 months",
    "What is the correlation between S&P 500 and gold prices?",
    "Show me the volatility comparison between tesla and microsoft",
    "Which performed better: nasdaq or russell 2000 in the past year?",
    "Compare the trading volumes of bitcoin vs ethereum vs solana",
    "What is the risk-adjusted return of spy vs qqq vs vti?",
    "Show me the price correlation between oil and gold",
    "Compare the market cap of the top 5 tech stocks"
)

foreach ($query in $complexQueries) {
    Test-OracleQuery -Category "Complex Queries" -Symbol "Multi-Asset" -Query $query
    Start-Sleep -Milliseconds 200  # Rate limiting for complex queries
}

# Test edge cases
Write-Host "`n🔍 Testing edge cases:" -ForegroundColor Magenta

$edgeCases = @(
    "What is the price of a non-existent stock XYZ123?",
    "Show me the price of bitcoin with a typo: bitcin",
    "Compare s&p 500 (with ampersand) vs sp500 (without ampersand)",
    "What is the price of gold vs silver vs platinum?",
    "Show me the performance of dow jones industrial average",
    "Compare nasdaq composite with nasdaq 100"
)

foreach ($query in $edgeCases) {
    Test-OracleQuery -Category "Edge Cases" -Symbol "Special" -Query $query
    Start-Sleep -Milliseconds 100
}

# Generate comprehensive report
Write-Host "`n📊 COMPREHENSIVE TEST RESULTS" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "Total Tests: $($results['Total Tests'])" -ForegroundColor White
Write-Host "Passed: $($results['Passed'])" -ForegroundColor Green
Write-Host "Failed: $($results['Failed'])" -ForegroundColor Red
Write-Host "Success Rate: $([math]::Round(($results['Passed'] / $results['Total Tests']) * 100, 2))%" -ForegroundColor Yellow

if ($results['Performance'].Count -gt 0) {
    $avgTime = ($results['Performance'] | Measure-Object -Average).Average
    $maxTime = ($results['Performance'] | Measure-Object -Maximum).Maximum
    $minTime = ($results['Performance'] | Measure-Object -Minimum).Minimum
    
    Write-Host "`n⏱️ Performance Metrics:" -ForegroundColor Yellow
    Write-Host "Average Response Time: $([math]::Round($avgTime, 2))ms" -ForegroundColor White
    Write-Host "Fastest Response: $([math]::Round($minTime, 2))ms" -ForegroundColor Green
    Write-Host "Slowest Response: $([math]::Round($maxTime, 2))ms" -ForegroundColor Red
}

if ($results['Errors'].Count -gt 0) {
    Write-Host "`n❌ Errors Encountered:" -ForegroundColor Red
    foreach ($error in $results['Errors'] | Select-Object -First 10) {
        Write-Host "  • $error" -ForegroundColor Red
    }
    if ($results['Errors'].Count -gt 10) {
        Write-Host "  ... and $($results['Errors'].Count - 10) more errors" -ForegroundColor Red
    }
}

Write-Host "`n✅ Comprehensive test completed!" -ForegroundColor Green 