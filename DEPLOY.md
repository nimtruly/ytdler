# Deploying YTDLER (Oracle Cloud Always Free Guide)

This guide covers deploying YTDLER for $0/month using **Oracle Cloud Infrastructure (OCI) Always Free** for the backend (`yt-dlp`, `ffmpeg`, `aria2c`, Express API) and either **Vercel / Cloudflare Pages** or the same Oracle VM for the Next.js frontend.

---

## 1. Choose Your Architecture

### Option A: Split Deployment (Recommended)
- **Frontend (`frontend/`)**: **Cloudflare Pages** (Free, unlimited bandwidth)
  - Serves all 27 static Next.js routes from `frontend/out` via global edge CDN with automatic HTTPS, `_headers` security/cache rules, and `_redirects`.
- **Backend (`backend/`)**: Oracle Cloud Always Free VM (`VM.Standard.A1.Flex`, Ubuntu 24.04 ARM64)
  - Up to **4 OCPUs, 24 GB RAM, 200 GB boot volume, and 10 TB/month free outbound transfer**.
  - Runs Express, `yt-dlp`, `ffmpeg`, and `aria2c` behind **Caddy** (automatic HTTPS + SSE streaming).

### Option B: All-in-One on Oracle VM
- Run both `backend` (`:3001`) and `frontend` (`:3002`) on the Oracle VM under PM2, routed by Caddy:
  - `ytdler.live` -> `127.0.0.1:3002`
  - `api.ytdler.live` -> `127.0.0.1:3001`

---

## 2. Provision the Oracle Cloud VM

1. In Oracle Cloud Console, go to **Compute -> Instances -> Create Instance**.
2. **Image**: Canonical Ubuntu 24.04 (aarch64 / ARM64).
3. **Shape**: `VM.Standard.A1.Flex` (Ampere ARM) - allocate up to 4 OCPUs and 24 GB RAM (Always Free eligible). Avoid the 1 GB AMD Micro shape because `ffmpeg` muxing benefits heavily from A1 CPU and RAM.
4. **Boot Volume**: 100 GB to 200 GB (Always Free includes 200 GB total block storage).
5. **Networking**: Ensure **Assign a public IPv4 address** is enabled.
6. **SSH Key**: Download the private key or upload your public key.

### Open Firewall Ports (80 and 443 only)
1. **Oracle VCN Security List**:
   - Open your instance's **Subnet -> Default Security List -> Ingress Rules**.
   - Add Ingress Rule: Source `0.0.0.0/0`, Protocol `TCP`, Destination Port `80`.
   - Add Ingress Rule: Source `0.0.0.0/0`, Protocol `TCP`, Destination Port `443`.
   - Keep port `3001` closed to the public internet (Caddy proxies to it locally).
2. **DNS Records (Cloudflare)**:
   - Add an `A` record for `api.ytdler.live` pointing to your Oracle VM's public IPv4 address with **Proxy status: DNS only (grey cloud)**.
   - Important: Keep Cloudflare orange-cloud proxy **OFF** on `api.ytdler.live` because Cloudflare's free proxy enforces a 100-second timeout that can interrupt large 4K downloads or long SSE streams. Caddy on Oracle handles Let's Encrypt HTTPS directly.

---

## 3. Quick One-Command Backend Setup on Oracle VM

SSH into your Oracle VM, clone the repository, and run the automated setup script:

```bash
ssh ubuntu@<YOUR_ORACLE_PUBLIC_IP>
git clone https://github.com/nimtruly/ytdler.git
cd ytdler
bash deploy/setup-oracle.sh
```

The script automatically opens ports 80/443 in `iptables`, installs Node.js 20, `ffmpeg`, `aria2`, `python3`, `pm2`, `caddy`, and the matching `yt-dlp` binary, builds `backend`, writes `backend/.env`, starts PM2 using `backend/ecosystem.config.js`, configures Caddy for `api.ytdler.live` with `flush_interval -1`, and adds the weekly `yt-dlp -U` cron job.

If you prefer manual step-by-step installation, follow Sections 3b through 5 below.

---

## 3b. Manual System Dependencies on the VM

SSH into your Oracle VM:

```bash
ssh ubuntu@<YOUR_ORACLE_PUBLIC_IP>
```

Open ports 80/443 in the Ubuntu firewall (`iptables` on OCI images blocks ports by default):

```bash
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

Install Node.js 20, `ffmpeg`, `aria2`, `python3`, `git`, and `caddy`:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git ffmpeg aria2 python3 ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https

# Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# PM2 process manager
sudo npm install -g pm2

# Caddy (automatic Let's Encrypt HTTPS)
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install -y caddy
```

---

## 4. Clone, Configure, and Build the Backend

```bash
git clone https://github.com/nimtruly/ytdler.git
cd ytdler/backend
npm ci
npm run build
```

Download the latest Linux `yt-dlp` binary into `backend/bin/yt-dlp`:

```bash
mkdir -p bin
curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux_aarch64 -o bin/yt-dlp
chmod +x bin/yt-dlp
./bin/yt-dlp --version
```

> Note: If you chose an x86_64/AMD VM instead of ARM64, use `yt-dlp_linux` instead of `yt-dlp_linux_aarch64`.

Create `backend/.env`:

```env
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://ytdler.live
CORS_ORIGIN=https://ytdler.live,https://www.ytdler.live
TRUST_PROXY=1
YT_DLP_CONCURRENT_FRAGMENTS=8
YT_DLP_HTTP_CHUNK_SIZE=10M
DOWNLOAD_CACHE_MAX_MB=2048
```

> Important: Set `TRUST_PROXY=1` so the per-IP rate limiter reads real client IPs from Caddy's `X-Forwarded-For` header instead of `127.0.0.1`. Set `FRONTEND_URL` to your exact frontend origin (no trailing slash).

Start the backend with PM2 and enable startup on reboot:

```bash
pm2 start dist/index.js --name ytdler-backend --cwd /home/ubuntu/ytdler/backend
pm2 save
pm2 startup
```

Run the `sudo env PATH=...` command printed by `pm2 startup`.

Verify the backend locally on the VM:

```bash
curl -s http://127.0.0.1:3001/health
```

---

## 5. Configure Caddy Reverse Proxy (HTTPS + SSE)

Edit `/etc/caddy/Caddyfile`:

```bash
sudo nano /etc/caddy/Caddyfile
```

### For Option A (Backend API only on Oracle VM)

```caddyfile
api.ytdler.live {
    reverse_proxy 127.0.0.1:3001 {
        # Required for real-time Server-Sent Events (SSE) download progress
        flush_interval -1
    }
}
```

### For Option B (Both Frontend and Backend on Oracle VM)

First build and start the frontend under PM2:

```bash
cd /home/ubuntu/ytdler/frontend
echo "NEXT_PUBLIC_API_URL=https://api.ytdler.live" > .env.local
echo "NEXT_PUBLIC_SITE_URL=https://ytdler.live" >> .env.local
npm ci
npm run build
pm2 start npm --name ytdler-frontend -- start
pm2 save
```

Then configure `/etc/caddy/Caddyfile`:

```caddyfile
ytdler.live {
    reverse_proxy 127.0.0.1:3002
}

api.ytdler.live {
    reverse_proxy 127.0.0.1:3001 {
        flush_interval -1
    }
}
```

Reload Caddy:

```bash
sudo systemctl reload caddy
sudo systemctl status caddy
```

Caddy automatically provisions and renews Let's Encrypt TLS certificates.

---

## 6. Deploy the Frontend (Option A: Cloudflare Pages)

1. Open **Cloudflare Dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git** and select `nimtruly/ytdler`.
2. Configure Build Settings:
   - **Production branch**: `main`
   - **Root directory**: `frontend`
   - **Build command**: `npm run build`
   - **Build output directory**: `out`
3. Add Environment Variables:
   - `NEXT_PUBLIC_API_URL` = `https://api.ytdler.live`
   - `NEXT_PUBLIC_SITE_URL` = `https://ytdler.live`
   - `NODE_VERSION` = `20`
4. Click **Save and Deploy**. Cloudflare automatically reads `frontend/public/_headers` (security + immutable cache rules) and `frontend/public/_redirects` (308 redirects).
5. In the Pages project, open **Custom domains** and attach `ytdler.live` (and `www.ytdler.live`).
6. Confirm `CORS_ORIGIN` in `backend/.env` includes `https://ytdler.live,https://www.ytdler.live` and reload PM2 if edited:
   ```bash
   pm2 reload ytdler-backend --update-env
   ```

---

## 7. Keep `yt-dlp` Auto-Updated (Recommended)

YouTube changes its JS player frequently. Add a weekly cron job to keep `yt-dlp` current:

```bash
crontab -e
```

Add this line (runs every Sunday at 04:00):

```cron
0 4 * * 0 /home/ubuntu/ytdler/backend/bin/yt-dlp -U >> /home/ubuntu/ytdlp-update.log 2>&1
```

---

## 8. Troubleshooting Cloud IP Bot Checks

YouTube occasionally challenges datacenter IPs (including some Oracle Cloud regions) with `"Sign in to confirm you're not a bot"`.

1. Test extraction directly on your VM first:
   ```bash
   /home/ubuntu/ytdler/backend/bin/yt-dlp --dump-single-json --skip-download --no-playlist "https://www.youtube.com/watch?v=dQw4w9WgXcQ" > /dev/null && echo "OK"
   ```
2. If your region works, no extra setup is needed.
3. If YouTube blocks the datacenter IP:
   - Run a YouTube PO token provider alongside `yt-dlp` (for example `bgutil-ytdlp-pot-provider`), which generates proof-of-origin tokens automatically without requiring account cookies.

---

## 9. Updating Your Deployment

```bash
cd /home/ubuntu/ytdler
git pull origin main

# Rebuild and reload backend
cd backend
npm ci
npm run build
pm2 reload ytdler-backend

# If hosting frontend on Oracle VM (Option B)
cd ../frontend
npm ci
npm run build
pm2 reload ytdler-frontend
```
