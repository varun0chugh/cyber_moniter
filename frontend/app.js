const API_BASE = '/api';
const WS_URL = 'ws://' + window.location.host + '/ws';

// Auth Check
const token = localStorage.getItem('token');
if (!token) {
    window.location.href = '/login.html';
}

// State
let lastAlertId = 0;

// DOM Elements
const logFeed = document.getElementById('log-feed');
const alertsContainer = document.getElementById('alerts-container');
const rpmEl = document.getElementById('stats-rpm');
const bandwidthEl = document.getElementById('stats-bandwidth');
const threatsEl = document.getElementById('stats-threats');
const statusText = document.querySelector('.status-text');
const dot = document.querySelector('.dot');

// Formatter
const timeFormatter = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
});

function updateTime() {
    document.getElementById('time-display').textContent = timeFormatter.format(new Date());
}

// Stats polling (separate from logs/alerts stream)
async function fetchStats() {
    try {
        const response = await fetch(`${API_BASE}/stats`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.status === 401) {
            window.location.href = '/login.html';
            return;
        }
        if (!response.ok) return;
        const stats = await response.json();

        rpmEl.innerText = stats.rpm;
        bandwidthEl.innerText = (stats.bandwidth_bytes / 1024 / 1024).toFixed(2) + ' MB';
    } catch (e) {
        console.error("Stats error", e);
    }
}

// WebSocket Connection
function connectWebSocket() {
    const ws = new WebSocket(WS_URL);

    ws.onmid = () => {
        console.log("WS Connected");
        statusText.innerText = "SYSTEM ONLINE";
        dot.className = "dot pulse-green";
        const loading = document.querySelector('.loading-entry');
        if (loading) loading.textContent = "System Connected. Monitoring Traffic...";
    };

    ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);

        if (msg.type === 'log') {
            prependLog(msg.data);
        } else if (msg.type === 'alert') {
            prependAlert(msg.data);
        }
    };

    ws.onclose = () => {
        console.log("WS Disconnected");
        statusText.innerText = "OFFLINE";
        dot.className = "dot"; // Remove pulse
        setTimeout(connectWebSocket, 3000); // Reconnect
    };

    ws.onerror = (err) => {
        console.error("WS Error", err);
        ws.close();
    };
}

function prependLog(log) {
    // Limits
    if (logFeed.children.length > 50) logFeed.lastElementChild.remove();

    // Remove loading
    const loading = document.querySelector('.loading-entry');
    if (loading) loading.remove();

    const div = document.createElement('div');
    div.className = `log-entry ${log.is_anomaly ? 'anomaly' : ''}`;

    const statusClass = log.status_code >= 500 ? 'status-code-500' :
        log.status_code >= 400 ? 'status-code-400' : 'status-code-200';

    const time = new Date(log.timestamp).toLocaleTimeString();

    div.innerHTML = `
        <span>${time}</span>
        <span>${log.method}</span>
        <span>${log.path}</span>
        <span class="${statusClass}">${log.status_code}</span>
        <span>${log.source_ip}</span>
    `;

    logFeed.insertBefore(div, logFeed.firstChild);
}

// Initial Alert Fetch (to populate history)
async function fetchRecentAlerts() {
    try {
        const response = await fetch(`${API_BASE}/alerts/poll?last_id=0`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) return;
        const data = await response.json();
        data.alerts.forEach(prependAlert);
        threatsEl.innerText = data.alerts.length;
    } catch (e) { console.error(e); }
}

function prependAlert(alert) {
    const div = document.createElement('div');
    div.className = 'alert-item';

    const time = new Date(alert.timestamp).toLocaleTimeString();
    let [desc, aiSummary] = alert.description.split('\n\n');
    aiSummary = aiSummary || '';

    div.innerHTML = `
        <div class="alert-header">
            <span class="alert-badge">${alert.severity}</span>
            <span class="alert-time">${time}</span>
        </div>
        <div class="alert-body">
            ${desc}
            ${aiSummary ? `<div class="ai-summary"><span class="ai-icon">✨</span>${aiSummary}</div>` : ''}
        </div>
    `;

    alertsContainer.insertBefore(div, alertsContainer.firstChild);
}

// Init
setInterval(updateTime, 1000);
setInterval(fetchStats, 3000); // Keep polling stats as they are aggregate
updateTime();
fetchRecentAlerts();
connectWebSocket();
