# PowerShell script to test stock-oracle endpoint
$uri = "http://localhost:3001/api/oracle/raw"
$headers = @{ "Content-Type" = "application/json" }
$body = '{ "oracle": "stock-oracle", "query": "AAPL" }'

Write-Host "Testing stock oracle for AAPL..." -ForegroundColor Green
try {
    $response = Invoke-RestMethod -Uri $uri -Method POST -Headers $headers -Body $body -TimeoutSec 30
    if ($null -ne $response.data.summary) {
        Write-Host "[SUCCESS] Stock oracle is working!" -ForegroundColor Green
        Write-Host "Symbol: $($response.data.summary.symbol)" -ForegroundColor Yellow
        Write-Host "Name: $($response.data.summary.name)" -ForegroundColor Yellow
        Write-Host "Price: $($response.data.summary.price)" -ForegroundColor Yellow
        Write-Host "Change: $($response.data.summary.change)" -ForegroundColor Yellow
        Write-Host "Market Cap: $($response.data.summary.marketCap)" -ForegroundColor Yellow
        Write-Host "Response contains summary and raw data: $($null -ne $response.data.summary)" -ForegroundColor Cyan
    } elseif ($null -ne $response.error) {
        Write-Host "[ERROR] Stock oracle returned error: $($response.error)" -ForegroundColor Red
    } else {
        Write-Host "[FAIL] No summary or error in response. Response: $($response | ConvertTo-Json -Depth 5)" -ForegroundColor Red
    }
} catch {
    Write-Host "[ERROR] Stock oracle failed:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
} 