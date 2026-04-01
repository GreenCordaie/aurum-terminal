# Cloudflare Tunnel Setup (Public Testing URL)

To expose your Aurum Terminal instance to a public URL for trial and testing:

## 1. Install cloudflared
Download the `cloudflared` executable for Windows:
[Download link](https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.msi)
Or use winget:
```bash
winget install Cloudflare.cloudflared
```

## 2. Generate a Temporary URL
Run the following command in your terminal to get a free, random `.trycloudflare.com` domain:
```bash
cloudflared tunnel --url http://localhost
```
_Note: The `start.bat` script already attempts to do this automatically if cloudflared is installed._

## 3. Persistent Tunnel (Optional)
For a permanent domain (e.g., `test.aurum.exchange`):
1. Login: `cloudflared tunnel login`
2. Create tunnel: `cloudflared tunnel create aurum-test`
3. Map domain: `cloudflared tunnel route dns aurum-test test.aurum.exchange`
4. Run: `cloudflared tunnel run aurum-test`

---
**Warning**: This exposes your local environment to the internet. Ensure your `.env.prod` secrets are secure.
