#!/bin/sh
set -e
# First start: give the price scraper its starting product data (the image carries a copy).
if [ ! -d /data/stores ] || [ -z "$(ls -A /data/stores 2>/dev/null)" ]; then
  mkdir -p /data/stores && cp -r /app/seed-stores/. /data/stores/
fi
mkdir -p /data/uploads /data/diaries /data/backups
exec "$@"
