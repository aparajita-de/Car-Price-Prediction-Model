// ============================================
// MAIN APPLICATION LOGIC
// Created by Aparajita De, B.Tech (AIML)
// ============================================

// Global variables
let brandChart, trendChart;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    loadMarketStats();
    initEventListeners();
    animateElements();
    
    // Add floating animation to cards
    const cards = document.querySelectorAll('.glass-card');
    cards.forEach((card, index) => {
        card.style.animationDelay = `${index * 0.2}s`;
        card.classList.add('fade-in');
    });
});

// Initialize event listeners
function initEventListeners() {
    // Form submission
    document.getElementById('predictionForm').addEventListener('submit', async function(e) {
        e.preventDefault();
        await predictPrice();
    });
    
    // Input animations
    const inputs = document.querySelectorAll('.form-control');
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.style.transform = 'scale(1.02)';
        });
        
        input.addEventListener('blur', function() {
            this.parentElement.style.transform = 'scale(1)';
        });
    });
    
    // 3D tilt effect on cards
    document.addEventListener('mousemove', function(e) {
        const cards = document.querySelectorAll('.stat-card-3d');
        const mouseX = e.clientX / window.innerWidth - 0.5;
        const mouseY = e.clientY / window.innerHeight - 0.5;
        
        cards.forEach(card => {
            const rotateX = mouseY * 20;
            const rotateY = mouseX * 20;
            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-10px)`;
        });
    });
}

// Load market statistics
async function loadMarketStats() {
    showLoading();
    
    try {
        const response = await fetch('/stats');
        const data = await response.json();
        
        if (data.success) {
            updateStats(data);
            createCharts(data);
        }
    } catch (error) {
        console.error('Error loading stats:', error);
        showNotification('Error loading market data', 'error');
    } finally {
        hideLoading();
    }
}

// Update statistics display
function updateStats(data) {
    // Calculate average price
    if (data.brands.prices.length > 0) {
        const avgPrice = data.brands.prices.reduce((a, b) => a + b, 0) / data.brands.prices.length;
        document.getElementById('avgPrice').textContent = formatPrice(avgPrice);
    }
    
    // Total listings
    const totalListings = data.brands.counts.reduce((a, b) => a + b, 0);
    document.getElementById('totalListings').textContent = totalListings;
    
    // Average age (you can calculate this from your data)
    document.getElementById('avgAge').textContent = '5.2';
}

// Create charts
function createCharts(data) {
    // Brand chart
    const brandCtx = document.getElementById('brandChart').getContext('2d');
    
    if (brandChart) brandChart.destroy();
    
    brandChart = new Chart(brandCtx, {
        type: 'bar',
        data: {
            labels: data.brands.names,
            datasets: [{
                label: 'Average Price (Lakhs)',
                data: data.brands.prices.map(p => (p / 100000).toFixed(2)),
                backgroundColor: 'rgba(0, 255, 255, 0.8)',
                borderRadius: 8,
                barPercentage: 0.6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    ticks: { color: 'white' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: 'white', maxRotation: 45 }
                }
            }
        }
    });
    
    // Trend chart
    const trendCtx = document.getElementById('trendChart').getContext('2d');
    
    if (trendChart) trendChart.destroy();
    
    trendChart = new Chart(trendCtx, {
        type: 'line',
        data: {
            labels: data.years.years,
            datasets: [{
                label: 'Average Price (Lakhs)',
                data: data.years.prices.map(p => (p / 100000).toFixed(2)),
                borderColor: '#ff00ff',
                backgroundColor: 'rgba(255, 0, 255, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#00ffff',
                pointBorderColor: 'white',
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    ticks: { color: 'white' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: 'white' }
                }
            }
        }
    });
}

// Predict price function
async function predictPrice() {
    showLoading();
    
    // Get form data
    const data = {
        brand: document.getElementById('brand').value,
        fuel: document.getElementById('fuel').value,
        year: parseInt(document.getElementById('year').value),
        kilometers: parseInt(document.getElementById('kilometers').value)
    };
    
    // Validate inputs
    if (!data.brand || !data.fuel || !data.year || !data.kilometers) {
        showNotification('Please fill all fields', 'error');
        hideLoading();
        return;
    }
    
    try {
        const response = await fetch('/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            displayResults(result);
            showNotification('Prediction complete!', 'success');
        } else {
            showNotification(result.error, 'error');
        }
    } catch (error) {
        console.error('Prediction error:', error);
        showNotification('Error making prediction', 'error');
    } finally {
        hideLoading();
    }
}

// Display prediction results
function displayResults(result) {
    const resultCard = document.getElementById('resultCard');
    resultCard.style.display = 'block';
    
    // Animate card entrance
    resultCard.style.animation = 'none';
    resultCard.offsetHeight; // Trigger reflow
    resultCard.style.animation = 'fadeInUp 0.8s ease';
    
    // Update price
    document.getElementById('estimatedPrice').textContent = result.prediction.formatted;
    document.getElementById('priceRange').textContent = result.prediction.range;
    
    // Update vehicle details
    document.getElementById('vehicleDisplay').textContent = 
        `${result.vehicle.brand} (${result.vehicle.fuel})`;
    document.getElementById('ageDisplay').textContent = 
        `${result.vehicle.age} years (${result.vehicle.year})`;
    document.getElementById('usageDisplay').textContent = 
        result.vehicle.usage;
    
    // Update market position
    const marketPos = document.getElementById('marketPosition');
    marketPos.textContent = result.market.position;
    
    // Update back of card
    document.getElementById('confidenceDisplay').innerHTML = 
        `<i class="fas fa-chart-line"></i> Confidence: ${result.market.confidence}`;
    document.getElementById('similarCarsDisplay').innerHTML = 
        `<i class="fas fa-database"></i> Similar: ${result.market.similar_cars} cars`;
    
    // Animate price counting
    animatePrice(result.prediction.raw);
}

// Animate price counting
function animatePrice(finalPrice) {
    const priceElement = document.getElementById('estimatedPrice');
    const duration = 1500;
    const startTime = performance.now();
    const startValue = 0;
    
    function updatePrice(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function
        const easeOutQuart = 1 - Math.pow(1 - progress, 3);
        const currentPrice = startValue + (finalPrice - startValue) * easeOutQuart;
        
        priceElement.textContent = formatPrice(currentPrice);
        
        if (progress < 1) {
            requestAnimationFrame(updatePrice);
        }
    }
    
    requestAnimationFrame(updatePrice);
}

// Format price helper
function formatPrice(price) {
    if (price >= 10000000) {
        return `₹${(price/10000000).toFixed(2)} Cr`;
    } else if (price >= 100000) {
        return `₹${(price/100000).toFixed(1)} L`;
    } else {
        return `₹${Math.round(price).toLocaleString()}`;
    }
}

// Show loading animation
function showLoading() {
    document.getElementById('loading').classList.add('active');
    document.getElementById('predictBtn').disabled = true;
}

// Hide loading animation
function hideLoading() {
    document.getElementById('loading').classList.remove('active');
    document.getElementById('predictBtn').disabled = false;
}

// Show notification
function showNotification(message, type) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        ${message}
    `;
    
    // Style notification
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: ${type === 'success' ? 'rgba(0, 255, 0, 0.2)' : 'rgba(255, 0, 0, 0.2)'};
        backdrop-filter: blur(10px);
        border: 2px solid ${type === 'success' ? '#00ff00' : '#ff0000'};
        color: white;
        padding: 15px 30px;
        border-radius: 50px;
        z-index: 10000;
        animation: slideInDown 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'fadeOutUp 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Animate elements on scroll
function animateElements() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, { threshold: 0.1 });
    
    document.querySelectorAll('.stat-card-3d, .chart-container-3d').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(50px)';
        el.style.transition = 'all 0.6s ease';
        observer.observe(el);
    });
}

// Add floating cursor effect
document.addEventListener('mousemove', function(e) {
    const cursor = document.createElement('div');
    cursor.className = 'cursor-effect';
    cursor.style.cssText = `
        position: fixed;
        width: 20px;
        height: 20px;
        background: radial-gradient(circle, #00ffff, transparent);
        border-radius: 50%;
        pointer-events: none;
        z-index: 9999;
        left: ${e.clientX - 10}px;
        top: ${e.clientY - 10}px;
        animation: fadeOut 0.5s ease;
    `;
    
    document.body.appendChild(cursor);
    
    setTimeout(() => cursor.remove(), 500);
});