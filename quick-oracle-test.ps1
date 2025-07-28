# Quick Oracle Test - Verify different asset types work
$baseUrl = "http://localhost:3000/api/oracle/raw"
$headers = @{"Content-Type"="application/json"}

Write-Host "🔍 QUICK ORACLE TEST - Different Asset Types" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

# Test different asset types
$testAssets = @(
    @{Category="Tech Stock", Symbol="apple", Query="What is the current price of apple?"},
    @{Category="Crypto", Symbol="ethereum", Query="What is the current price of ethereum?"},
    @{Category="Index", Symbol="snp500", Query="What is the current price of 'S&P 500'?"},
    @{Category="ETF", Symbol="spy", Query="What is the current price of SPY?"},
    @{Category="Commodity", Symbol="gold", Query="What is the current price of gold?"},
    @{Category="Currency", Symbol="euro", Query="What is the current price of euro?"},
    @{Category="Financial", Symbol="jpmorgan", Query="What is the current price of JPMorgan?"},
    @{Category="Healthcare", Symbol="pfizer", Query="What is the current price of Pfizer?"}
)

$results = @{
    "Total" = 0
    "Passed" = 0
    "Failed" = 0
}

foreach ($asset in $testAssets) {
    $results["Total"]++
    $testName = "$($asset.Category) - $($asset.Symbol)"
    try {
        $body = @{
            oracle = "stock-oracle"
            query = $asset.Query
        } | ConvertTo-Json -Depth 10
        $response = Invoke-WebRequest -Uri $baseUrl -Method POST -Headers $headers -Body $body
        $result = $response.Content | ConvertFrom-Json
        if ($response.StatusCode -eq 200 -and $result.success) {
            $symbolsFound = $result.data.totalSymbols
            $symbolKeys = $result.data.symbols.Keys -join ", "
            Write-Host "✅ $testName" -ForegroundColor Green
            Write-Host "   📊 Found: $symbolsFound symbols ($symbolKeys)" -ForegroundColor White
            $results["Passed"]++
        }
        if (-not ($response.StatusCode -eq 200 -and $result.success)) {
            Write-Host "❌ $testName - Failed: $($result.error)" -ForegroundColor Red
            $results["Failed"]++
        }
    } catch {
        Write-Host "❌ $testName - Exception: $($_.Exception.Message)" -ForegroundColor Red
        $results["Failed"]++
    }
    Start-Sleep -Milliseconds 100  # Rate limiting
}

# Test complex multi-asset query
Write-Host "`n🧠 Testing complex multi-asset query:" -ForegroundColor Yellow
$complexQuery = "Compare bitcoin, ethereum, and apple stock performance"
try {
    $body = @{
        oracle = "stock-oracle"
        query = $complexQuery
    } | ConvertTo-Json -Depth 10
    $response = Invoke-WebRequest -Uri $baseUrl -Method POST -Headers $headers -Body $body
    $result = $response.Content | ConvertFrom-Json
    if ($response.StatusCode -eq 200 -and $result.success) {
        $symbolsFound = $result.data.totalSymbols
        $symbolKeys = $result.data.symbols.Keys -join ", "
        Write-Host "✅ Complex Query" -ForegroundColor Green
        Write-Host "   📊 Found: $symbolsFound symbols ($symbolKeys)" -ForegroundColor White
        Write-Host "   📈 Query: $complexQuery" -ForegroundColor Gray
    }
    if (-not ($response.StatusCode -eq 200 -and $result.success)) {
        Write-Host "❌ Complex Query - Failed: $($result.error)" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Complex Query - Exception: $($_.Exception.Message)" -ForegroundColor Red
}

# Summary
Write-Host "`n📊 QUICK TEST RESULTS" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "Total Tests: $($results['Total'])" -ForegroundColor White
Write-Host "Passed: $($results['Passed'])" -ForegroundColor Green
Write-Host "Failed: $($results['Failed'])" -ForegroundColor Red
Write-Host "Success Rate: $([math]::Round(($results['Passed'] / $results['Total']) * 100, 2))%" -ForegroundColor Yellow
if ($results['Passed'] -eq $results['Total']) {
    Write-Host "`n🎉 All tests passed! Oracle is working for all asset types." -ForegroundColor Green
} else {
    Write-Host "`n⚠️ Some tests failed. Check the errors above." -ForegroundColor Yellow
} 