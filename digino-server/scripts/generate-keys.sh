#!/usr/bin/env bash
set -euo pipefail

SERVER_DIR="$(cd "$(dirname "$0")/.." && pwd)"
KEY_DIR="$SERVER_DIR/keys"
ENV_FILE="$SERVER_DIR/.env"
mkdir -p "$KEY_DIR"

if [ ! -f "$KEY_DIR/server_private.pem" ]; then
  echo "Generating 2048-bit RSA Keypair for Digino Server..."
  openssl genrsa -out "$KEY_DIR/server_private.pem" 2048 2>/dev/null
  openssl rsa -in "$KEY_DIR/server_private.pem" -pubout -out "$KEY_DIR/server_public.pem" 2>/dev/null
  openssl rsa -in "$KEY_DIR/server_private.pem" -RSAPublicKey_out -out "$KEY_DIR/server_public_pkcs1.pem" 2>/dev/null
fi

if [ ! -f "$ENV_FILE" ]; then
  DB_PASS="$(openssl rand -hex 18)"
  SESSION_SECRET="$(openssl rand -hex 32)"
  AES_PASS="$(openssl rand -hex 24)"
  cat > "$ENV_FILE" <<EOF
DIGINO_PORT=3000
DIGINO_PG_PORT=5432
DIGINO_DB_PASSWORD=$DB_PASS
DIGINO_SESSION_SECRET=$SESSION_SECRET
CYDRIVE_AES_PASSPHRASE=$AES_PASS
CYDRIVE_BOT_TOKEN=
CYDRIVE_STORAGE_CHAT_ID=
DIGINO_MTPROTO_HOST=mtproto.digino.app
DIGINO_MTPROTO_PORT=443
DIGINO_CUSTOM_DOMAIN=digino.app
EOF
  chmod 600 "$ENV_FILE"
  echo "Created secure $ENV_FILE with generated credentials."
else
  echo "Using existing $ENV_FILE"
fi

FINGERPRINT=$(openssl rsa -pubin -in "$KEY_DIR/server_public.pem" -outform DER 2>/dev/null | sha1sum | awk '{print substr($1,25,16)}')
echo ""
echo "Ready! RSA Fingerprint: 0x$FINGERPRINT"
echo "Now run: docker compose up -d"
echo "Digino Messenger will be live on http://<YOUR_SERVER_IP>:3000"
echo "To also enable native MTProto (Android/macOS/Windows Unigram), run: ./scripts/setup-teamgram.sh"
