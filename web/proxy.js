const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3001;

// Enable CORS so your frontend (port 3000) can access this proxy (port 3001)
app.use(cors());

// ── Cash/Index chart proxy ────────────────────────────────────────────────────
app.get('/proxy/groww', async (req, res) => {
    const { exchange, segment, symbol, startTimeInMillis, endTimeInMillis, intervalInMinutes } = req.query;

    // Construct the actual Groww URL
    const targetUrl = `https://groww.in/v1/api/charting_service/v2/chart/delayed/exchange/${exchange}/segment/${segment}/${symbol}?startTimeInMillis=${startTimeInMillis}&endTimeInMillis=${endTimeInMillis}&intervalInMinutes=${intervalInMinutes}`;

    try {
        const response = await fetch(targetUrl, {
            headers: {
                'Accept': 'application/json',
                'User-Agent': 'Mozilla/5.0',
            }
        });
        
        if (!response.ok) {
            return res.status(response.status).send('Error fetching from Groww');
        }

        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error("Proxy error:", error);
        res.status(500).json({ error: error.message });
    }
});

// ── FNO Options chart proxy ───────────────────────────────────────────────────
// Groww FNO endpoint:
//   https://groww.in/v1/api/stocks_fo_data/v1/charting_service/delayed/chart/exchange/{NSE|BSE}/segment/FNO/{SECURITY_DESC}
//   ?endTimeInMillis=...&intervalInMinutes=...&startTimeInMillis=...
app.get('/proxy/groww-fno', async (req, res) => {
    const { exchange, securityDesc, startTimeInMillis, endTimeInMillis, intervalInMinutes } = req.query;

    const targetUrl =
        `https://groww.in/v1/api/stocks_fo_data/v1/charting_service/delayed/chart` +
        `/exchange/${exchange}/segment/FNO/${securityDesc}` +
        `?endTimeInMillis=${endTimeInMillis}&intervalInMinutes=${intervalInMinutes}&startTimeInMillis=${startTimeInMillis}`;


    try {
        const response = await fetch(targetUrl, {
            headers: {
                'Accept': 'application/json',
                'User-Agent': 'Mozilla/5.0',
                'Referer': 'https://groww.in/',
            }
        });

        if (!response.ok) {
            const text = await response.text();
            console.error('[FNO Proxy] HTTP error', response.status, text.slice(0, 200));
            return res.status(response.status).send('Error fetching from Groww FNO');
        }

        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error('[FNO Proxy] Error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`CORS Proxy Server running on http://localhost:${PORT}`);
});