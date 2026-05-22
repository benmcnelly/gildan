// State Management
const state = {
    selectedColor: { r: 37, g: 40, b: 42, hex: '#25282a', name: 'Black' },
    design: {
        scale: 45,      // percentage of shirt width
        yOffset: 38,    // percentage of shirt height
        xOffset: 0,     // horizontal offset
        inkColor: '#ffffff', // original or hex color
        originalSvgText: ''
    },
    shading: {
        intensity: 0.7,
        baseBrightness: 220
    },
    images: {
        tshirtTemplate: null,
        designSvg: null,
        activePaletteImg: null
    },
    ui: {
        activeTab: 'Gildan5000' // 'Gildan5000' or 'Gildan2000'
    }
};

// Popular Gildan Color Swatches for Nearest Neighbor Matching
const GILDAN_COLORS = [
    { name: 'Black', hex: '#25282a', r: 37, g: 40, b: 42 },
    { name: 'Navy', hex: '#1d2330', r: 29, g: 35, b: 48 },
    { name: 'Sport Grey', hex: '#c8c9c7', r: 200, g: 201, b: 199 },
    { name: 'Ash Grey', hex: '#d6d7d5', r: 214, g: 215, b: 213 },
    { name: 'Dark Heather', hex: '#585a5b', r: 88, g: 90, b: 91 },
    { name: 'Heather Cardinal', hex: '#87343e', r: 135, g: 52, b: 62 },
    { name: 'Heather Indigo', hex: '#3f4e5a', r: 63, g: 78, b: 90 },
    { name: 'Heather Military Green', hex: '#5c645b', r: 92, g: 100, b: 91 },
    { name: 'Heather Navy', hex: '#35434f', r: 53, g: 67, b: 79 },
    { name: 'Charcoal', hex: '#4a4d4e', r: 74, g: 77, b: 78 },
    { name: 'Red / Cherry Red', hex: '#a61c2e', r: 166, g: 28, b: 46 },
    { name: 'Cardinal Red', hex: '#7a1928', r: 122, g: 25, b: 40 },
    { name: 'Maroon', hex: '#5b1e31', r: 91, g: 30, b: 49 },
    { name: 'Royal Blue', hex: '#163c78', r: 22, g: 60, b: 120 },
    { name: 'Sapphire', hex: '#006d91', r: 0, g: 109, b: 145 },
    { name: 'Carolina Blue', hex: '#7da4c6', r: 125, g: 164, b: 198 },
    { name: 'Light Blue', hex: '#9dbadc', r: 157, g: 186, b: 220 },
    { name: 'Forest Green', hex: '#1e382b', r: 30, g: 56, b: 43 },
    { name: 'Military Green', hex: '#484d3d', r: 72, g: 77, b: 61 },
    { name: 'Irish Green', hex: '#008543', r: 0, g: 133, b: 67 },
    { name: 'Lime', hex: '#77b83d', r: 119, g: 184, b: 61 },
    { name: 'Sand', hex: '#cfc4b1', r: 207, g: 196, b: 177 },
    { name: 'Natural', hex: '#ebe5d5', r: 235, g: 229, b: 213 },
    { name: 'White', hex: '#fbfcfc', r: 251, g: 252, b: 252 },
    { name: 'Gold', hex: '#f0b323', r: 240, g: 179, b: 35 },
    { name: 'Yellow Haze', hex: '#fedb69', r: 254, g: 219, b: 105 },
    { name: 'Orange', hex: '#e85c2c', r: 232, g: 92, b: 44 },
    { name: 'Heliconia', hex: '#cf1b6a', r: 207, g: 27, b: 106 },
    { name: 'Azalea', hex: '#e183a6', r: 225, g: 131, b: 166 },
    { name: 'Purple', hex: '#3b2552', r: 59, g: 37, b: 82 },
    { name: 'Daisy', hex: '#f3c737', r: 243, g: 199, b: 55 }
];

// DOM Elements
const mockupCanvas = document.getElementById('mockupCanvas');
const mockupCtx = mockupCanvas.getContext('2d');
const paletteCanvas = document.getElementById('paletteCanvas');
const paletteCtx = paletteCanvas.getContext('2d');
const magnifier = document.getElementById('magnifier');
const canvasLoading = document.getElementById('canvasLoading');

// Sidebar Control Elements
const colorCard = document.getElementById('colorCard');
const selectedColorPreview = document.getElementById('selectedColorPreview');
const colorNameLabel = document.getElementById('colorName');
const colorHexLabel = document.getElementById('colorHex');
const colorRgbLabel = document.getElementById('colorRgb');
const colorPickerInput = document.getElementById('colorPickerInput');
const pickerHexLabel = document.querySelector('.picker-hex-label');

const designScaleSlider = document.getElementById('designScale');
const designScaleValue = document.getElementById('scaleValue');
const designYOffsetSlider = document.getElementById('designYOffset');
const designYOffsetValue = document.getElementById('yOffsetValue');
const designXOffsetSlider = document.getElementById('designXOffset');
const designXOffsetValue = document.getElementById('xOffsetValue');

const inkColorSelector = document.getElementById('inkColorSelector');
const customInkColorPicker = document.getElementById('customInkColorPicker');
const fabricTextureSlider = document.getElementById('fabricTexture');
const textureValue = document.getElementById('textureValue');

const downloadBtn = document.getElementById('downloadBtn');

const tabGildan5000 = document.getElementById('tabGildan5000');
const tabGildan2000 = document.getElementById('tabGildan2000');

// Cached Canvas for Colorized T-shirt Image Processing
let cachedTshirtCanvas = null;

// Initialize Web Application
async function init() {
    showLoading(true, 'Loading design & assets...');
    
    // Load local template and design files
    try {
        await Promise.all([
            loadTemplateImage(),
            loadSvgDesign(),
            loadPaletteImage()
        ]);
        
        setupEventListeners();
        renderPalette();
        updateColorCard();
        colorizeTshirt(); // First render
        
        showLoading(false);
    } catch (err) {
        console.error("Initialization error:", err);
        showLoading(true, 'Failed to load assets. Make sure Gildan color chart images and t-shirt template exist in the directory.');
    }
}

// 1. Asset Loaders
function loadTemplateImage() {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.src = 'tshirt_template.png';
        img.onload = () => {
            state.images.tshirtTemplate = img;
            resolve();
        };
        img.onerror = reject;
    });
}

async function loadSvgDesign() {
    const response = await fetch('vbs-shirt-2026.svg');
    if (!response.ok) {
        throw new Error('Could not fetch vbs-shirt-2026.svg');
    }
    state.design.originalSvgText = await response.text();
}

function loadPaletteImage() {
    return new Promise((resolve, reject) => {
        const img = new Image();
        // Load the active tab's palette image
        const filename = state.ui.activeTab === 'Gildan5000' 
            ? 'Gildan 5000 style Colors.jpg' 
            : 'Gildan 2000 style colors.jpg';
        
        img.src = filename;
        img.onload = () => {
            state.images.activePaletteImg = img;
            resolve();
        };
        img.onerror = reject;
    });
}

// 2. Setup Event Listeners
function setupEventListeners() {
    // Tabs
    tabGildan5000.addEventListener('click', () => switchTab('Gildan5000'));
    tabGildan2000.addEventListener('click', () => switchTab('Gildan2000'));

    // Palette Clicking
    paletteCanvas.addEventListener('mousedown', pickPaletteColor);
    paletteCanvas.addEventListener('mousemove', handlePaletteHover);
    paletteCanvas.addEventListener('mouseleave', () => magnifier.style.display = 'none');

    // Manual Color Picker
    colorPickerInput.addEventListener('input', (e) => {
        const hex = e.target.value;
        const rgb = hexToRgb(hex);
        pickerHexLabel.textContent = hex.toUpperCase();
        setSelectedColor(rgb.r, rgb.g, rgb.b, hex);
    });

    // Custom Ink Picker
    inkColorSelector.addEventListener('change', (e) => {
        const val = e.target.value;
        if (val === 'custom') {
            customInkColorPicker.click();
        } else {
            state.design.inkColor = val;
            drawCompositeMockup();
        }
    });

    customInkColorPicker.addEventListener('input', (e) => {
        state.design.inkColor = e.target.value;
        inkColorSelector.value = 'custom';
        drawCompositeMockup();
    });

    // Design Position Sliders
    designScaleSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        state.design.scale = val;
        designScaleValue.textContent = `${val}%`;
        drawCompositeMockup();
    });

    designYOffsetSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        state.design.yOffset = val;
        designYOffsetValue.textContent = `${val}%`;
        drawCompositeMockup();
    });

    designXOffsetSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        state.design.xOffset = val;
        designXOffsetValue.textContent = `${val}%`;
        drawCompositeMockup();
    });

    fabricTextureSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        state.shading.intensity = val / 100;
        textureValue.textContent = `${val}%`;
        
        // Intensity change requires re-colorizing the base fabric
        showLoading(true, 'Recalculating texture shading...');
        setTimeout(() => {
            colorizeTshirt();
            showLoading(false);
        }, 30);
    });

    // Download Mockup Button
    downloadBtn.addEventListener('click', downloadMockup);

    // Resize listener for Palette Canvas responsiveness
    window.addEventListener('resize', () => {
        renderPalette();
    });
}

// 3. Tab Switching
async function switchTab(tab) {
    if (state.ui.activeTab === tab) return;
    
    state.ui.activeTab = tab;
    if (tab === 'Gildan5000') {
        tabGildan5000.classList.add('active');
        tabGildan2000.classList.remove('active');
    } else {
        tabGildan2000.classList.add('active');
        tabGildan5000.classList.remove('active');
    }

    showLoading(true, 'Loading color chart...');
    try {
        await loadPaletteImage();
        renderPalette();
        showLoading(false);
    } catch (err) {
        showLoading(true, 'Error loading color chart.');
        console.error(err);
    }
}

// 4. Render Palette Image to Palette Canvas
function renderPalette() {
    const img = state.images.activePaletteImg;
    if (!img) return;

    const container = paletteCanvas.parentElement;
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    // We set drawing buffer size to fit the element layout
    paletteCanvas.width = containerWidth;
    paletteCanvas.height = containerHeight;

    // Calculate source and destination aspect ratios
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const canvasRatio = containerWidth / containerHeight;

    let drawW, drawH, drawX, drawY;

    // Fit image inside canvas while maintaining aspect ratio (contain)
    if (imgRatio > canvasRatio) {
        drawW = containerWidth;
        drawH = containerWidth / imgRatio;
        drawX = 0;
        drawY = (containerHeight - drawH) / 2;
    } else {
        drawH = containerHeight;
        drawW = containerHeight * imgRatio;
        drawX = (containerWidth - drawW) / 2;
        drawY = 0;
    }

    paletteCtx.clearRect(0, 0, containerWidth, containerHeight);
    
    // Fill background with elegant dark color so edges look neat
    paletteCtx.fillStyle = '#1c2129';
    paletteCtx.fillRect(0, 0, containerWidth, containerHeight);

    // Draw Gildan color chart
    paletteCtx.drawImage(img, drawX, drawY, drawW, drawH);

    // Cache metrics for magnifier coordinate matching
    state.paletteMetrics = { drawX, drawY, drawW, drawH };
}

// 5. Palette Color Selection (Eye-Dropper)
function pickPaletteColor(e) {
    const color = sampleColorAtCursor(e);
    if (!color) return;

    setSelectedColor(color.r, color.g, color.b);
}

function handlePaletteHover(e) {
    const img = state.images.activePaletteImg;
    if (!img) return;

    const rect = paletteCanvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Ensure cursor is inside the actual drawn image area
    const { drawX, drawY, drawW, drawH } = state.paletteMetrics;
    if (mouseX < drawX || mouseX > drawX + drawW || mouseY < drawY || mouseY > drawY + drawH) {
        magnifier.style.display = 'none';
        return;
    }

    // Show magnifier
    magnifier.style.display = 'block';
    
    // Position magnifier centered around cursor, shifted up slightly to avoid cursor blocking
    const magW = 90;
    const magH = 90;
    magnifier.style.left = `${mouseX - magW/2}px`;
    magnifier.style.top = `${mouseY - magH - 10}px`;

    // Magnifier Zoom effect using CSS background styling
    const zoom = 2.5;
    magnifier.style.backgroundImage = `url("${img.src}")`;
    
    // Scale factor to map client click on canvas to the natural scale of the image
    const normX = (mouseX - drawX) / drawW;
    const normY = (mouseY - drawY) / drawH;

    // Calculate background size and positions based on image aspect ratio
    const bgW = drawW * zoom;
    const bgH = drawH * zoom;
    
    // Position the background relative to the cursor inside the magnifier bubble
    const bgX = -(normX * bgW - magW/2);
    const bgY = -(normY * bgH - magH/2);

    magnifier.style.backgroundSize = `${bgW}px ${bgH}px`;
    magnifier.style.backgroundPosition = `${bgX}px ${bgY}px`;
}

function sampleColorAtCursor(e) {
    const rect = paletteCanvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Get color from canvas context buffer
    // Web browsers scale pixel coordinates based on devicePixelRatio / buffer resolution
    const bufferX = Math.floor(mouseX * (paletteCanvas.width / rect.width));
    const bufferY = Math.floor(mouseY * (paletteCanvas.height / rect.height));

    if (bufferX < 0 || bufferX >= paletteCanvas.width || bufferY < 0 || bufferY >= paletteCanvas.height) {
        return null;
    }

    const pixelData = paletteCtx.getImageData(bufferX, bufferY, 1, 1).data;
    return {
        r: pixelData[0],
        g: pixelData[1],
        b: pixelData[2]
    };
}

function setSelectedColor(r, g, b, customHex = null) {
    state.selectedColor.r = r;
    state.selectedColor.g = g;
    state.selectedColor.b = b;
    state.selectedColor.hex = customHex || rgbToHex(r, g, b);
    
    // Find Nearest Gildan Swatch Name
    state.selectedColor.name = findNearestGildanName(r, g, b);

    updateColorCard();

    // Trigger shirt fabric re-colorization (pixel loop runs here)
    showLoading(true, 'Colorizing fabric...');
    setTimeout(() => {
        colorizeTshirt();
        showLoading(false);
    }, 20);
}

// Update Active Color Display Card in the Sidebar
function updateColorCard() {
    const hex = state.selectedColor.hex;
    selectedColorPreview.style.backgroundColor = hex;
    colorNameLabel.textContent = state.selectedColor.name;
    colorHexLabel.textContent = hex.toUpperCase();
    colorRgbLabel.textContent = `rgb(${state.selectedColor.r}, ${state.selectedColor.g}, ${state.selectedColor.b})`;
    
    // Sync the inputs
    colorPickerInput.value = hex;
    pickerHexLabel.textContent = hex.toUpperCase();
}

// 6. Fabric Shading & Colorization Algorithm (Canvas JS processing)
function colorizeTshirt() {
    const img = state.images.tshirtTemplate;
    if (!img) return;

    // Set up or clear offscreen canvas
    if (!cachedTshirtCanvas) {
        cachedTshirtCanvas = document.createElement('canvas');
    }
    
    cachedTshirtCanvas.width = img.naturalWidth;
    cachedTshirtCanvas.height = img.naturalHeight;
    const tempCtx = cachedTshirtCanvas.getContext('2d');
    
    // Draw raw white-on-black mockup template
    tempCtx.drawImage(img, 0, 0);

    const imgData = tempCtx.getImageData(0, 0, cachedTshirtCanvas.width, cachedTshirtCanvas.height);
    const data = imgData.data;

    const scR = state.selectedColor.r;
    const scG = state.selectedColor.g;
    const scB = state.selectedColor.b;
    
    const baseBrightness = state.shading.baseBrightness;
    const intensity = state.shading.intensity;

    // Apply colorizing formula:
    // For shadows (brightness < baseBrightness), we multiply our selected color by scaled brightness.
    // For highlights (brightness > baseBrightness), we blend our selected color towards white.
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i+1];
        const b = data[i+2];

        // Brightness intensity of raw white fabric
        const v = (r + g + b) / 3;

        // Background mask logic (Pure solid black background removal)
        if (v < 12) {
            data[i+3] = 0; // Transparent
            continue;
        } else if (v < 25) {
            // Smooth transparency transition for clean anti-aliased shirt borders
            data[i+3] = Math.round((v - 12) / 13 * 255);
        } else {
            data[i+3] = 255;
        }

        let outR, outG, outB;

        if (v <= baseBrightness) {
            // SHADOWS: Scale color down to 0
            // Apply exponential shadow intensity for deeper folds
            const factor = Math.pow(v / baseBrightness, intensity);
            outR = scR * factor;
            outG = scG * factor;
            outB = scB * factor;
        } else {
            // HIGHLIGHTS: Interpolate selected color towards white (255)
            const factor = (v - baseBrightness) / (255 - baseBrightness);
            outR = scR + (255 - scR) * factor;
            outG = scG + (255 - scG) * factor;
            outB = scB + (255 - scB) * factor;
        }

        // Clamp values to valid byte range
        data[i] = Math.max(0, Math.min(255, Math.round(outR)));
        data[i+1] = Math.max(0, Math.min(255, Math.round(outG)));
        data[i+2] = Math.max(0, Math.min(255, Math.round(outB)));
    }

    tempCtx.putImageData(imgData, 0, 0);

    // Call layout composition to add the SVG logo overlay on top
    drawCompositeMockup();
}

// 7. Layout Composition (Draw Template + SVG Logo overlay)
function drawCompositeMockup() {
    if (!cachedTshirtCanvas) return;

    // Clear canvas
    mockupCtx.clearRect(0, 0, mockupCanvas.width, mockupCanvas.height);

    // 1. Draw solid backdrop checkboard grid or neutral light background
    // A nice studio gray background
    mockupCtx.fillStyle = '#1e2330';
    mockupCtx.fillRect(0, 0, mockupCanvas.width, mockupCanvas.height);
    
    // Draw subtle grid dots to emphasize transparency export
    mockupCtx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    const dotSize = 2;
    const dotSpacing = 24;
    for (let x = dotSpacing/2; x < mockupCanvas.width; x += dotSpacing) {
        for (let y = dotSpacing/2; y < mockupCanvas.height; y += dotSpacing) {
            mockupCtx.fillRect(x - dotSize/2, y - dotSize/2, dotSize, dotSize);
        }
    }

    // 2. Draw the colorized t-shirt template
    mockupCtx.drawImage(cachedTshirtCanvas, 0, 0, mockupCanvas.width, mockupCanvas.height);

    // 3. Draw the dynamic SVG design
    drawDesignOverlay();
}

// Fetch design SVG, swap its ink color, and render it onto the mockup
function drawDesignOverlay() {
    const svgText = state.design.originalSvgText;
    if (!svgText) return;

    let modifiedSvg = svgText;

    // If an ink color selection is chosen, swap the .cls-1 fill class
    if (state.design.inkColor !== 'original') {
        modifiedSvg = svgText.replace(
            /\.cls-1\s*\{\s*fill\s*:\s*#[a-fA-F0-9]{3,6};?\s*\}/g,
            `.cls-1 { fill: ${state.design.inkColor}; }`
        );
    }

    // Convert SVG to dataURL to render inside HTML Canvas
    const svgBlob = new Blob([modifiedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    
    const img = new Image();
    img.src = url;
    
    img.onload = function() {
        // Calculate dynamic dimensions for placing the design on chest
        // Canvas is 800x800. Center is 400.
        const scale = state.design.scale / 100;
        const width = 800 * 0.5 * scale; // Max width is 50% of canvas
        const height = width * (img.naturalHeight / img.naturalWidth);

        const xCenter = 400 + (state.design.xOffset / 100 * 400);
        const yTop = 800 * (state.design.yOffset / 100);

        const x = xCenter - (width / 2);
        const y = yTop;

        // Apply a realistic print mockup overlay
        mockupCtx.save();
        
        // Print colors look more natural on fabrics when using multiply or soft light blend modes
        // for darker colors, or keeping source color for white/light ink.
        // We will draw it with high quality
        mockupCtx.drawImage(img, x, y, width, height);
        
        mockupCtx.restore();

        // Release URL memory
        URL.revokeObjectURL(url);
    };

    img.onerror = function() {
        console.error("Error drawing SVG overlay onto mockup canvas.");
        URL.revokeObjectURL(url);
    };
}

// 8. Download / Export Composite Mockup PNG
function downloadMockup() {
    // Generate a temporary canvas for export
    // The user may want either:
    // A) The shirt on the studio grey background (matches screen)
    // B) The shirt on a completely TRANSPARENT background (perfect for crop/placement!)
    // Let's export with a TRANSPARENT background because it's a huge asset for design mockups!
    // We will draw the colorized t-shirt + design overlay on a transparent canvas!
    
    showLoading(true, 'Preparing high-res transparent export...');

    setTimeout(() => {
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = cachedTshirtCanvas.width;
        exportCanvas.height = cachedTshirtCanvas.height;
        const exportCtx = exportCanvas.getContext('2d');

        // Draw transparent colorized shirt
        exportCtx.drawImage(cachedTshirtCanvas, 0, 0);

        // Draw design overlay on high-res canvas
        const svgText = state.design.originalSvgText;
        let modifiedSvg = svgText;
        if (state.design.inkColor !== 'original') {
            modifiedSvg = svgText.replace(
                /\.cls-1\s*\{\s*fill\s*:\s*#[a-fA-F0-9]{3,6};?\s*\}/g,
                `.cls-1 { fill: ${state.design.inkColor}; }`
            );
        }

        const svgBlob = new Blob([modifiedSvg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);
        const img = new Image();
        img.src = url;

        img.onload = function() {
            const scale = state.design.scale / 100;
            const width = exportCanvas.width * 0.5 * scale;
            const height = width * (img.naturalHeight / img.naturalWidth);

            const xCenter = (exportCanvas.width / 2) + (state.design.xOffset / 100 * (exportCanvas.width / 2));
            const yTop = exportCanvas.height * (state.design.yOffset / 100);

            const x = xCenter - (width / 2);
            const y = yTop;

            exportCtx.drawImage(img, x, y, width, height);

            // Trigger actual browser download
            const dataUrl = exportCanvas.toDataURL('image/png');
            const link = document.createElement('a');
            
            const colorNameSafe = state.selectedColor.name.toLowerCase().replace(/\s+/g, '-');
            link.download = `mockup-gildan-${state.ui.activeTab.toLowerCase()}-${colorNameSafe}.png`;
            link.href = dataUrl;
            link.click();

            URL.revokeObjectURL(url);
            showLoading(false);
        };

        img.onerror = function() {
            showLoading(false);
            alert("Failed to export mockup.");
            URL.revokeObjectURL(url);
        };
    }, 100);
}

// Helpers
function showLoading(show, message = '') {
    if (show) {
        canvasLoading.querySelector('span').textContent = message;
        canvasLoading.classList.add('active');
    } else {
        canvasLoading.classList.remove('active');
    }
}

function hexToRgb(hex) {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    hex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : { r: 0, g: 0, b: 0 };
}

function rgbToHex(r, g, b) {
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// Find nearest Gildan color by Euclidean distance in 3D RGB color space
function findNearestGildanName(r, g, b) {
    let minDistance = Infinity;
    let nearestName = 'Custom Color';

    for (const color of GILDAN_COLORS) {
        const distance = Math.sqrt(
            Math.pow(r - color.r, 2) +
            Math.pow(g - color.g, 2) +
            Math.pow(b - color.b, 2)
        );

        if (distance < minDistance) {
            minDistance = distance;
            // If it's a very close match (< 15 Euclidean distance), we use the exact Gildan name.
            // Otherwise, we say "Approx. Gildan Color Name" to be honest about sampling offsets.
            if (distance < 12) {
                nearestName = color.name;
            } else {
                nearestName = `Near ${color.name}`;
            }
        }
    }

    return nearestName;
}

// Kickstart App
window.addEventListener('DOMContentLoaded', init);
