const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3001;

// Enable CORS so your frontend (port 3000) can access this proxy (port 3001)
app.use(cors());

app.get('/proxy/groww', async (req, res) => {
    const { exchange, segment, symbol, startTimeInMillis, endTimeInMillis, intervalInMinutes } = req.query;

    // Construct the actual Groww URL
    const targetUrl = `https://groww.in/v1/api/charting_service/v2/chart/delayed/exchange/${exchange}/segment/${segment}/${symbol}?startTimeInMillis=${startTimeInMillis}&endTimeInMillis=${endTimeInMillis}&intervalInMinutes=${intervalInMinutes}`;

    try {
        // Fetch data from Groww from the server side (bypasses browser CORS)
        const response = await fetch(targetUrl, {
            headers: { 'Accept': 'application/json' }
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

app.listen(PORT, () => {
    console.log(`CORS Proxy Server running on http://localhost:${PORT}`);
});