#!/usr/bin/env bash
set -euo pipefail

# One-command setup for YTDLER backend on Oracle Cloud Ubuntu 24.04 (ARM64 or x86_64)
# Usage: bash deploy/setup-oracle.sh

API_DOMAIN="${API_DOMAIN:-api.ytdler.live}"
SITE_DOMAIN="${SITE_DOMAIN:-ytdler.live}"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$APP_DIR/backend"

echo "==> 1. Opening firewall ports 80 and 443 (iptables)..."
sudo iptables -C INPUT -m state --state NEW -p tcp --dport 80 -j ACCEPT 2>/dev/null || \
  sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -C INPUT -m state --state NEW -p tcp --dport 443 -j ACCEPT 2>/dev/null || \
  sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save 2>/dev/null || true

echo "==> 2. Installing system packages (ffmpeg, aria2, python3, curl, git)..."
sudo apt-get update -y
sudo apt-get install -y curl git ffmpeg aria2 python3 ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | sed 's/v//' | cut -d. -f1)" -lt 20 ]; then
  echo "==> 3. Installing Node.js 20 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

if ! command -v pm2 >/dev/null 2>&1; then
  echo "==> 4. Installing PM2..."
  sudo npm install -g pm2
fi

if ! command -v caddy >/dev/null 2>&1; then
  echo "==> 5. Installing Caddy..."
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
  sudo apt-get update -y
  sudo apt-get install -y caddy
fi

echo "==> 6. Installing yt-dlp binary for $(uname -m)..."
mkdir -p "$BACKEND_DIR/bin"
ARCH="$(uname -m)"
if [ "$ARCH" = "aarch64" ] || [ "$ARCH" = "arm64" ]; then
  YTDLP_URL="https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux_aarch64"
else
  YTDLP_URL="https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux"
fi
curl -fsSL "$YTDLP_URL" -o "$BACKEND_DIR/bin/yt-dlp"
chmod +x "$BACKEND_DIR/bin/yt-dlp"
"$BACKEND_DIR/bin/yt-dlp" --version

echo "==> 7. Installing backend dependencies and building..."
cd "$BACKEND_DIR"
npm ci
npm run build

if [ ! -f "$BACKEND_DIR/.env" ]; then
  echo "==> 8. Writing production backend/.env..."
  cat > "$BACKEND_DIR/.env" <<EOF
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://${SITE_DOMAIN}
CORS_ORIGIN=https://${SITE_DOMAIN},https://www.${SITE_DOMAIN}
TRUST_PROXY=1
YT_DLP_CONCURRENT_FRAGMENTS=8
YT_DLP_HTTP_CHUNK_SIZE=10M
DOWNLOAD_CACHE_MAX_MB=2048
EOF
else
  echo "==> 8. Keeping existing backend/.env"
fi

echo "==> 9. Starting backend with PM2..."
pm2 startOrReload "$BACKEND_DIR/ecosystem.config.js"
pm2 save

echo "==> 10. Configuring Caddy for ${API_DOMAIN} (HTTPS + SSE)..."
sudo tee /etc/caddy/Caddyfile >/dev/null <<EOF
${API_DOMAIN} {
    reverse_proxy 127.0.0.1:3001 {
        flush_interval -1
    }
}
EOF
sudo systemctl enable caddy
sudo systemctl reload caddy || sudo systemctl restart caddy

echo "==> 11. Installing weekly yt-dlp auto-update cron..."
CRON_CMD="0 4 * * 0 ${BACKEND_DIR}/bin/yt-dlp -U >> ${HOME}/ytdlp-update.log 2>&1"
(crontab -l 2>/dev/null | grep -v "bin/yt-dlp -U"; echo "$CRON_CMD") | crontab -

echo ""
echo "Setup complete!"
echo "1) Run the startup command printed by: pm2 startup"
echo "2) Verify local health: curl -s http://127.0.0.1:3001/health"
echo "3) Verify public HTTPS: curl -s https://${API_DOMAIN}/health"
