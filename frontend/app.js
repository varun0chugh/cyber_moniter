const API_BASE = '/api';

// State
let lastLogId = 0;
let lastAlertId = 0;

// DOM Elements
const logFeed = document.getElementById('log-feed');
const alertsContainer = document.getElementById('alerts-container');
const rpmEl = document.getElementById('stats-rpm');
const bandwidthEl = document.getElementById('stats-bandwidth');
const threatsEl = document.getElementById('stats-threats');

// Formatter
const timeFormatter = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
});

function updateTime() {
    document.getElementById('time-display').textContent = timeFormatter.format(new Date());
}

async function fetchLogs() {
    try {
        const response = await fetch(`${API_BASE}/logs/poll?last_id=${lastLogId}`);
        if (!response.ok) return;

        const data = await response.json();
        const logs = data.logs;

        if (logs.length > 0) {
            // Remove initial loading state if present
            const loading = document.querySelector('.loading-entry');
            if (loading) loading.remove();

            logs.forEach(log => {
                prependLog(log);
                if (log.id > lastLogId) lastLogId = log.id;
            });

            // Limit feed size
            while (logFeed.children.length > 50) {
                logFeed.lastElementChild.remove();
            }
        }
    } catch (e) {
        console.error("Polling error", e);
    }
}

function prependLog(log) {
    const div = document.createElement('div');
    div.className = `log-entry ${log.is_anomaly ? 'anomaly' : ''}`;

    // Status color logic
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

async function fetchAlerts() {
    try {
        const response = await fetch(`${API_BASE}/alerts/poll?last_id=${lastAlertId}`);
        if (!response.ok) return;

        const data = await response.json();
        const alerts = data.alerts;

        if (alerts.length > 0) {
            alerts.forEach(alert => {
                prependAlert(alert);
                if (alert.id > lastAlertId) lastAlertId = alert.id;
            });

            // Update Threat Counter
            const currentThreats = parseInt(threatsEl.innerText);
            threatsEl.innerText = currentThreats + alerts.length;
        }
    } catch (e) {
        console.error("Alert polling error", e);
    }
}

function prependAlert(alert) {
    const div = document.createElement('div');
    div.className = 'alert-item';

    const time = new Date(alert.timestamp).toLocaleTimeString();

    // Check if description has AI split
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

async function fetchStats() {
    try {
        const response = await fetch(`${API_BASE}/stats`);
        if (!response.ok) return;
        const stats = await response.json();

        rpmEl.innerText = stats.rpm;
        bandwidthEl.innerText = (stats.bandwidth_bytes / 1024 / 1024).toFixed(2) + ' MB';
    } catch (e) {
        console.error("Stats error", e);
    }
}

// Init
setInterval(updateTime, 1000);
setInterval(fetchLogs, 1000);
setInterval(fetchAlerts, 2000);
setInterval(fetchStats, 3000);
updateTime();
