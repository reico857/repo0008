#!/bin/bash
set -e

BASE_URL="http://localhost:3000"

echo "=== Health Check ==="
curl -s "$BASE_URL/health" | jq .

echo ""
echo "=== List Metrics ==="
curl -s "$BASE_URL/metrics" | jq '.data[0:3]'

echo ""
echo "=== Get Metric 1 ==="
curl -s "$BASE_URL/metrics/1" | jq .

echo ""
echo "=== Create Metric ==="
curl -s -X POST "$BASE_URL/metrics" \
  -H "Content-Type: application/json" \
  -d '{"name":"测试指标","businessDomain":"测试","description":"测试","formula":"1+1","owner":"tester","priority":"test"}' | jq .

echo ""
echo "=== List Reports ==="
curl -s "$BASE_URL/reports" | jq '.data[0:3]'

echo ""
echo "=== List Datasets ==="
curl -s "$BASE_URL/datasets" | jq '.data[0:3]'

echo ""
echo "=== List Lineage ==="
curl -s "$BASE_URL/lineage" | jq '.data[0:3]'

echo ""
echo "=== Get Downstream of dataset 3 ==="
curl -s "$BASE_URL/lineage/downstream/dataset/3" | jq .

echo ""
echo "=== Get Impact Graph of dataset 3 ==="
curl -s "$BASE_URL/lineage/graph/dataset/3" | jq '.data[0:5]'

echo ""
echo "=== List Changes ==="
curl -s "$BASE_URL/changes" | jq '.data[0:3]'

echo ""
echo "=== Create Change Request ==="
curl -s -X POST "$BASE_URL/changes" \
  -H "Content-Type: application/json" \
  -d '{"changeType":"field_rename","targetType":"dataset","targetId":3,"description":"重命名字段","requester":"tester"}' | jq .

echo ""
echo "=== Scan Impact for change 1 ==="
curl -s -X POST "$BASE_URL/impact/scan" \
  -H "Content-Type: application/json" \
  -d '{"changeRequestId":1,"maxDepth":5}' | jq .

echo ""
echo "=== Get Risk Score for change 1 ==="
curl -s "$BASE_URL/impact/1/risk-score" | jq .

echo ""
echo "=== List Confirmations ==="
curl -s "$BASE_URL/confirmations" | jq '.data[0:3]'

echo ""
echo "=== Update Confirmation 1 ==="
curl -s -X PATCH "$BASE_URL/confirmations/1" \
  -H "Content-Type: application/json" \
  -d '{"confirmed":true,"comment":"已确认"}' | jq .

echo ""
echo "=== Done ==="
