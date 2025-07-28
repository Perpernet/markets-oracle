# Simple Oracle Test - Minimal version
$baseUrl = "http://localhost:3000/api/oracle/raw"
$headers = @{"Content-Type"="application/json"}

Write-Host 'SIMPLE ORACLE TEST'

# Test basic assets
$tests = @("apple", "bitcoin", "gold", "spy")

foreach ($symbol in $tests) {
    $query = "What is the current price of $symbol?"
    Write-Host "Testing: $query"
    
    try {
        $body = @{
            oracle = "stock-oracle"
            query = $query
        } | ConvertTo-Json -Depth 10
        
        $response = Invoke-WebRequest -Uri $baseUrl -Method POST -Headers $headers -Body $body
        $result = $response.Content | ConvertFrom-Json
        
        if ($result.success) {
            $symbolsFound = $result.data.totalSymbols
            $symbolKeys = $result.data.symbols.Keys -join ", "
            Write-Host "$symbol - Found: $symbolsFound symbols ($symbolKeys)"
        }
        if (-not $result.success) {
            Write-Host "$symbol - Failed: $($result.error)"
        }
    } catch {
        Write-Host "$symbol - Exception: $($_.Exception.Message)"
    }
    
    Start-Sleep -Milliseconds 100
}

Write-Host 'Simple test completed!' 