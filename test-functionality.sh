#!/bin/bash

# Movie Night Planner - Functionality Verification Script
# This script tests all backend endpoints and frontend-backend integration

echo "🎬 Movie Night Planner - Functionality Verification"
echo "=================================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
PASSED=0
FAILED=0

# Function to test an endpoint
test_endpoint() {
    local name=$1
    local method=$2
    local url=$3
    local data=$4
    
    echo -n "Testing $name... "
    
    if [ "$method" == "GET" ]; then
        response=$(curl -s -w "\n%{http_code}" "$url")
    else
        response=$(curl -s -w "\n%{http_code}" -X "$method" -H "Content-Type: application/json" -d "$data" "$url")
    fi
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    if [ "$http_code" == "200" ] || [ "$http_code" == "201" ]; then
        echo -e "${GREEN}✓ PASSED${NC} (HTTP $http_code)"
        ((PASSED++))
        return 0
    else
        echo -e "${RED}✗ FAILED${NC} (HTTP $http_code)"
        echo "  Response: $body"
        ((FAILED++))
        return 1
    fi
}

# Check if backend is running
echo "Checking backend server..."
if curl -s http://localhost:3001/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Backend is running${NC}"
else
    echo -e "${RED}✗ Backend is not running${NC}"
    echo "  Please start the backend server: cd backend && npm run dev"
    exit 1
fi

echo ""
echo "Testing Backend Endpoints:"
echo "-------------------------"

# Test 1: Health check
test_endpoint "Health Check" "GET" "http://localhost:3001/health"

# Test 2: Test endpoint
test_endpoint "Test Endpoint" "GET" "http://localhost:3001/api/test"

# Test 3: Get moods
test_endpoint "Get Moods" "GET" "http://localhost:3001/api/moods"

# Test 4: Get snacks for different moods
test_endpoint "Get Snacks (cry)" "GET" "http://localhost:3001/api/snacks/cry?count=3"
test_endpoint "Get Snacks (laugh)" "GET" "http://localhost:3001/api/snacks/laugh?count=3"
test_endpoint "Get Snacks (scare)" "GET" "http://localhost:3001/api/snacks/scare?count=3"

# Test 5: Get recommendations for different moods
echo ""
echo "Testing Recommendations (this may take a while)..."
test_endpoint "Recommendations (cry mood)" "POST" "http://localhost:3001/api/recommendations" \
    '{"mood":"cry","viewingMode":"solo","runtime":"any","services":[],"groupSize":1,"people":[],"dealbreakers":[]}'

test_endpoint "Recommendations (laugh mood)" "POST" "http://localhost:3001/api/recommendations" \
    '{"mood":"laugh","viewingMode":"solo","runtime":"any","services":[],"groupSize":1,"people":[],"dealbreakers":[]}'

test_endpoint "Recommendations (scare mood)" "POST" "http://localhost:3001/api/recommendations" \
    '{"mood":"scare","viewingMode":"solo","runtime":"any","services":[],"groupSize":1,"people":[],"dealbreakers":[]}'

# Test 6: Runtime filtering
test_endpoint "Recommendations (runtime: quick)" "POST" "http://localhost:3001/api/recommendations" \
    '{"mood":"inspire","viewingMode":"solo","runtime":"quick","services":[],"groupSize":1,"people":[],"dealbreakers":[]}'

test_endpoint "Recommendations (runtime: epic)" "POST" "http://localhost:3001/api/recommendations" \
    '{"mood":"escape","viewingMode":"solo","runtime":"epic","services":[],"groupSize":1,"people":[],"dealbreakers":[]}'

# Test 7: Group watch with dealbreakers
test_endpoint "Recommendations (group watch)" "POST" "http://localhost:3001/api/recommendations" \
    '{"mood":"laugh","viewingMode":"group","runtime":"any","services":[],"groupSize":2,"people":[{"id":1,"name":"Alice","genres":["Comedy","Romance"]},{"id":2,"name":"Bob","genres":["Action","Comedy"]}],"dealbreakers":["horror","violence"]}'

# Test 8: Surprise movie
test_endpoint "Surprise Movie" "POST" "http://localhost:3001/api/surprise" \
    '{"viewingMode":"solo","runtime":"any","services":[],"groupSize":1,"people":[],"dealbreakers":[]}'

# Test 9: Streaming services filter
test_endpoint "Recommendations (with streaming services)" "POST" "http://localhost:3001/api/recommendations" \
    '{"mood":"think","viewingMode":"solo","runtime":"any","services":["netflix","hulu"],"groupSize":1,"people":[],"dealbreakers":[]}'

# Summary
echo ""
echo "=================================================="
echo "Test Summary:"
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All tests passed!${NC}"
    exit 0
else
    echo -e "${RED}✗ Some tests failed${NC}"
    exit 1
fi

