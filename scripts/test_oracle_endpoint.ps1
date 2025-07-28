# PowerShell script to test /api/oracle/raw endpoint
$uri = "http://localhost:5001/api/oracle/raw"
$headers = @{ "Content-Type" = "application/json" }
$body = '{ "oracle": "web-oracle", "query": "test" }'

Write-Host "Testing $uri ..."
try {
    $response = Invoke-RestMethod -Uri $uri -Method POST -Headers $headers -Body $body -TimeoutSec 10
    Write-Host "[SUCCESS] Endpoint is reachable. Response:"
    $response | ConvertTo-Json -Depth 5 | Write-Host
} catch {
    Write-Host "[ERROR] Could not reach $uri"
    Write-Host $_.Exception.Message
} 