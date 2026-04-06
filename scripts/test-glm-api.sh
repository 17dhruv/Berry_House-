#!/bin/bash

# Test GLM API connection directly using curl
# This script tests the GLM API without needing to run the full service

GLM_API_KEY="${GLM_API_KEY:-1d4044cf1949416ba434807624f6ceb3.9WgSnJeCbG9BNaJ8}"
GLM_BASE_URL="${GLM_BASE_URL:-https://api.z.ai/api/coding/paas/v4}"
GLM_MODEL="${GLM_MODEL:-glm-4.7}"

echo "Testing GLM API Connection..."
echo "================================"
echo "Base URL: $GLM_BASE_URL"
echo "Model: $GLM_MODEL"
echo "API Key: ${GLM_API_KEY:0:20}..."
echo ""

# Test 1: Simple chat completion
echo "Test 1: Simple Chat Completion"
echo "-------------------------------"
response=$(curl -s -X POST "$GLM_BASE_URL/chat/completions" \
  -H "Authorization: Bearer $GLM_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "'"$GLM_MODEL"'",
    "messages": [
      {"role": "user", "content": "Respond with JSON: {\"status\": \"GLM API is working!\", \"model\": \"'"$GLM_MODEL"'\"}"}
    ],
    "max_tokens": 100
  }')

echo "Response:"
echo "$response" | python3 -m json.tool 2>/dev/null || echo "$response"
echo ""

# Check if response contains "choices"
if echo "$response" | grep -q "choices"; then
    echo "✓ Test 1 PASSED: Chat completion successful"
else
    echo "✗ Test 1 FAILED: No choices in response"
fi
echo ""

# Test 2: Strategy suggestion
echo "Test 2: Optimization Strategy Suggestion"
echo "-----------------------------------------"
response=$(curl -s -X POST "$GLM_BASE_URL/chat/completions" \
  -H "Authorization: Bearer $GLM_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "'"$GLM_MODEL"'",
    "messages": [
      {"role": "user", "content": "Analyze this warehouse state and recommend strategy: Pending Orders: 50, Available Workers: 8, Urgent Orders: 5. Respond with JSON: {\"strategy\": \"greedy|balanced|thorough\", \"reasoning\": \"explanation\"}"}
    ],
    "max_tokens": 300,
    "temperature": 0.5
  }')

echo "Response:"
echo "$response" | python3 -m json.tool 2>/dev/null || echo "$response"
echo ""

if echo "$response" | grep -q "choices"; then
    echo "✓ Test 2 PASSED: Strategy suggestion successful"
else
    echo "✗ Test 2 FAILED: No choices in response"
fi
echo ""

echo "================================"
echo "GLM API Test Complete"
echo "================================"
