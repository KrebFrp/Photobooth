# JiggleDuo Cute Photobooth

A 4-cut pastel kawaii photobooth app with live camera filters, 20 cute stickers, custom captions, freehand doodle brushes, and QR code mobile downloads.

## Local Development

1. Start the QR share server (for scanning QR codes from phones on the same Wi-Fi):
   ```bash
   npm run share-server
   ```
2. Start the React app in a second terminal:
   ```bash
   npm start
   ```

## Local Kiosk Mode (All-in-One)

```bash
npm run build
npm run share-server
```
Open `http://localhost:4000` on the booth screen. Phones on the same Wi-Fi can scan the QR code to download their photo strip.

## Online Hosting (Works on Mobile Data & Any Wi-Fi)

Both **Render** and **Railway** configuration files (`render.yaml` and `railway.json`) are included:

1. Push this repository to GitHub.
2. Create a new Web Service on **Render** (free tier available) or **Railway** connected to your repository.
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npm run share-server`
   - **Health Check Path:** `/health`
3. Open the deployed `https://...` URL in your booth browser. Customers scanning the QR code over mobile data or any Wi-Fi will download their photo strip directly.

### Alternative: Quick Public Tunnel from Your PC
If you want to keep running locally on your PC while letting customers scan over mobile data:
```bash
npm run build
npm run share-server
```
Then expose port `4000` with a tunnel (`cloudflared tunnel --url http://localhost:4000` or `ssh -R 80:localhost:4000 nokey@localhost.run`) and paste the `https://...` URL into **Share Server Settings** inside the QR modal.
