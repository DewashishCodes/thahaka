#!/usr/bin/env sh
# Downloads the YAMNet TF.js graph model (Google, via Kaggle Models) and the AudioSet class map
# into client/public/models/yamnet/. The files are committed, so the app never downloads at runtime.
# Re-run only to refresh the vendored copy.
set -eu

DEST="$(dirname "$0")/../client/public/models/yamnet"
MODEL_URL="https://www.kaggle.com/api/v1/models/google/yamnet/tfJs/tfjs/1/download"
CLASSMAP_URL="https://raw.githubusercontent.com/tensorflow/models/master/research/audioset/yamnet/yamnet_class_map.csv"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "Downloading YAMNet TF.js model..."
curl -fsSL "$MODEL_URL" -o "$TMP/yamnet.tar.gz"
mkdir -p "$TMP/model"
tar -xzf "$TMP/yamnet.tar.gz" -C "$TMP/model"
test -f "$TMP/model/model.json" || { echo "model.json missing from archive" >&2; exit 1; }

echo "Downloading class map..."
curl -fsSL "$CLASSMAP_URL" -o "$TMP/model/yamnet_class_map.csv"

rm -rf "$DEST"
mkdir -p "$DEST"
cp "$TMP"/model/model.json "$TMP"/model/*.bin "$TMP"/model/yamnet_class_map.csv "$DEST"/
echo "YAMNet saved to $DEST:"
ls -la "$DEST"
