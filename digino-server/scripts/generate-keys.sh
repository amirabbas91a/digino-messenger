#!/usr/bin/env bash
set -euo pipefail

mkdir -p "$(dirname "$0")/../keys"
KEY_DIR="$(cd "$(dirname "$0")/../keys" && pwd)"

echo "🔐 Generating 2048-bit RSA Keypair for Digino Custom MTProto Server..."
openssl genrsa -out "$KEY_DIR/server_private.pem" 2048
openssl rsa -in "$KEY_DIR/server_private.pem" -pubout -out "$KEY_DIR/server_public.pem"
openssl rsa -in "$KEY_DIR/server_private.pem" -RSAPublicKey_out -out "$KEY_DIR/server_public_pkcs1.pem"

FINGERPRINT=$(openssl rsa -pubin -in "$KEY_DIR/server_public.pem" -outform DER 2>/dev/null | sha1sum | awk '{print substr($1,25,16)}')

echo ""
echo "✅ Keys generated in: $KEY_DIR"
echo "🔑 MTProto Public Key Fingerprint: 0x$FINGERPRINT"
echo ""
echo "Next step: Copy server_public_pkcs1.pem into:"
echo "  - digino-android/digino-server.config.json"
echo "  - digino-macos/digino-server.config.json"
echo "  - digino-windows/digino-server.config.json"
echo "Then run: docker compose up -d"
