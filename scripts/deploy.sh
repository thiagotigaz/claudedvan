#!/bin/sh
# Build the app and publish it to claudedvan.com.
# Each deploy goes into its own release folder; "current" points at the live one, so a bad
# deploy rolls back with: ssh $HOST 'ln -sfn <older release> /var/www/claudedvan/current'
set -e
HOST="${HOST:-ubuntu@builder.supercloud.com.br}"
ROOT=/var/www/claudedvan
REL="$ROOT/releases/$(date +%Y%m%d-%H%M%S)"

npm test
npm run build
ssh "$HOST" "sudo mkdir -p $ROOT/releases && sudo chown -R \$USER $ROOT && mkdir -p $REL"
rsync -az --delete dist/ "$HOST:$REL/"
ssh "$HOST" "ln -sfn $REL $ROOT/current && ls -1dt $ROOT/releases/* | tail -n +6 | xargs -r rm -rf"
echo "Live: https://claudedvan.com  ($REL)"
