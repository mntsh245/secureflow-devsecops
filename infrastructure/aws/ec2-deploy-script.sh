#!/usr/bin/env bash
set -euo pipefail

# SecureFlow EC2 Deployment Script with Health Check & Automatic Rollback
# Usage: ./ec2-deploy-script.sh <ECR_REGISTRY/REPO> <SHA256_DIGEST> <HEALTH_URL>

IMAGE_REPO="${1:?Image repository required}"
IMAGE_DIGEST="${2:?Immutable sha256 digest required}"
HEALTH_URL="${3:-http://127.0.0.1:5000/api/v1/health}"
CONTAINER_NAME="secureflow-backend"
PREV_STATE_FILE="/opt/secureflow/last_approved_image"

if [[ ! "$IMAGE_DIGEST" =~ ^sha256:[a-f0-9]{64}$ ]]; then
  echo "ERROR: Invalid immutable digest format: $IMAGE_DIGEST" >&2
  exit 1
fi

TARGET_IMAGE="${IMAGE_REPO}@${IMAGE_DIGEST}"
PREV_IMAGE=""
if [[ -f "$PREV_STATE_FILE" ]]; then
  PREV_IMAGE="$(cat "$PREV_STATE_FILE")"
fi

echo "Pulling approved image: $TARGET_IMAGE"
docker pull "$TARGET_IMAGE"

restart_container() {
  local img="$1"
  docker rm -f "$CONTAINER_NAME" >/dev/null 2>&1 || true
  docker run -d \
    --name "$CONTAINER_NAME" \
    --restart unless-stopped \
    --env-file /opt/secureflow/.env \
    -p 5000:5000 \
    "$img"
}

check_health() {
  for attempt in $(seq 1 12); do
    if curl -fsS "$HEALTH_URL" >/dev/null 2>&1; then
      return 0
    fi
    sleep 5
  done
  return 1
}

restart_container "$TARGET_IMAGE"

if check_health; then
  mkdir -p "$(dirname "$PREV_STATE_FILE")"
  echo "$TARGET_IMAGE" > "$PREV_STATE_FILE"
  echo "SUCCESS: Deployment healthy ($TARGET_IMAGE)"
  exit 0
fi

echo "ERROR: Health check failed for $TARGET_IMAGE" >&2
if [[ -n "$PREV_IMAGE" ]]; then
  echo "Rolling back to previous approved image: $PREV_IMAGE"
  restart_container "$PREV_IMAGE"
  if check_health; then
    echo "ROLLBACK SUCCESSFUL: Restored $PREV_IMAGE"
  else
    echo "CRITICAL: Rollback health check also failed!" >&2
  fi
fi
exit 1
