# Test script for the new Industry-Standard Oracle System
# This script tests the OracleRegistry, individual oracles, and the raw endpoint

Write-Host "🧪 Testing Industry-Standard Oracle System..." -ForegroundColor Cyan

# Test 1: Oracle Registry Initialization
Write-Host "`n🔧 Test 1: Oracle Registry Initialization" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/oracle/raw" -Method POST -ContentType "application/json" -Body '{
        "oracle": "web-oracle",
        "query": "test query",
        "userTier": "basic"
    }' -ErrorAction Stop
    
    Write-Host "✅ Oracle Registry initialized successfully" -ForegroundColor Green
    Write-Host "   Response: $($response.success)" -ForegroundColor Gray
} catch {
    Write-Host "❌ Oracle Registry initialization failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 2: Web Oracle
Write-Host "`n🌐 Test 2: Web Oracle" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/oracle/raw" -Method POST -ContentType "application/json" -Body '{
        "oracle": "web-oracle",
        "query": "latest AI news",
        "userTier": "basic"
    }' -ErrorAction Stop
    
    if ($response.success) {
        Write-Host "✅ Web Oracle working correctly" -ForegroundColor Green
        Write-Host "   Processing time: $($response.processing_time)ms" -ForegroundColor Gray
        Write-Host "   Cost: $($response.cost)" -ForegroundColor Gray
    } else {
        Write-Host "⚠️ Web Oracle returned error: $($response.error)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ Web Oracle test failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 3: Stock Oracle
Write-Host "`n📈 Test 3: Stock Oracle" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/oracle/raw" -Method POST -ContentType "application/json" -Body '{
        "oracle": "stock-oracle",
        "query": "AAPL TSLA",
        "userTier": "basic"
    }' -ErrorAction Stop
    
    if ($response.success) {
        Write-Host "✅ Stock Oracle working correctly" -ForegroundColor Green
        Write-Host "   Processing time: $($response.processing_time)ms" -ForegroundColor Gray
        Write-Host "   Cost: $($response.cost)" -ForegroundColor Gray
    } else {
        Write-Host "⚠️ Stock Oracle returned error: $($response.error)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ Stock Oracle test failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 4: Weather Oracle
Write-Host "`n🌤️ Test 4: Weather Oracle" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/oracle/raw" -Method POST -ContentType "application/json" -Body '{
        "oracle": "weather-oracle",
        "query": "weather in London",
        "userTier": "basic"
    }' -ErrorAction Stop
    
    if ($response.success) {
        Write-Host "✅ Weather Oracle working correctly" -ForegroundColor Green
        Write-Host "   Processing time: $($response.processing_time)ms" -ForegroundColor Gray
        Write-Host "   Cost: $($response.cost)" -ForegroundColor Gray
    } else {
        Write-Host "⚠️ Weather Oracle returned error: $($response.error)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ Weather Oracle test failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 5: Chat API with Oracles
Write-Host "`n💬 Test 5: Chat API with Oracles" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/chat" -Method POST -ContentType "application/json" -Body '{
        "messages": [
            {
                "role": "user",
                "content": "What is the current price of Apple stock?"
            }
        ],
        "model": "deepseek-ai/DeepSeek-R1",
        "oracleServices": ["stock-oracle"],
        "serviceMode": "basic"
    }' -ErrorAction Stop
    
    Write-Host "✅ Chat API with oracles working correctly" -ForegroundColor Green
    Write-Host "   Response type: $($response.GetType().Name)" -ForegroundColor Gray
} catch {
    Write-Host "❌ Chat API test failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 6: Validation
Write-Host "`n✅ Test 6: Request Validation" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/oracle/raw" -Method POST -ContentType "application/json" -Body '{
        "oracle": "invalid-oracle",
        "query": "",
        "userTier": "basic"
    }' -ErrorAction Stop
    
    if (-not $response.success) {
        Write-Host "✅ Validation working correctly" -ForegroundColor Green
        Write-Host "   Error: $($response.error)" -ForegroundColor Gray
    } else {
        Write-Host "⚠️ Validation may not be working as expected" -ForegroundColor Yellow
    }
} catch {
    Write-Host "✅ Validation caught invalid request" -ForegroundColor Green
}

Write-Host "`n🎉 Industry-Standard Oracle System Test Complete!" -ForegroundColor Cyan
Write-Host "Check the results above to verify all components are working correctly." -ForegroundColor White 