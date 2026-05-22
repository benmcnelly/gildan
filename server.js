const express = require('express');
const path = require('path');
const app = express();

// Heroku dynamically assigns a port via process.env.PORT
const PORT = process.env.PORT || 8000;

// Serve static assets (HTML, CSS, JS, images, SVG) from the current folder
app.use(express.static(__dirname));

// Fallback all other routes to index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Mockup Studio serving on port ${PORT}`);
});
