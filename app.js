/**
 * Event & Calendar Reminder App Logic (Multi-Page Version)
 * 
 * - Modular, Vanilla JS
 * - Dark Mode integration securely tied to localStorage
 * - Integrated Intersection Observer for scroll animations
 */

// --- DATA LAYER (Firebase Ready) ---

async function fetchEventsFromDB() {
    const data = localStorage.getItem('calendar_events');
    return data ? JSON.parse(data) : [];
}

async function saveEventToDB(event) {
    const currentEvents = await fetchEventsFromDB();
    currentEvents.push(event);
    localStorage.setItem('calendar_events', JSON.stringify(currentEvents));
}

async function deleteEventFromDB(id) {
    let currentEvents = await fetchEventsFromDB();
    currentEvents = currentEvents.filter(e => e.id !== id);
    localStorage.setItem('calendar_events', JSON.stringify(currentEvents));
}

// --- UTILS ---

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function hexToRgba(hex, alpha) {
    let r = 0, g = 0, b = 0;
    if (hex.length === 4) {
      r = parseInt(hex[1] + hex[1], 16);
      g = parseInt(hex[2] + hex[2], 16);
      b = parseInt(hex[3] + hex[3], 16);
    } else if (hex.length === 7) {
      r = parseInt(hex.substring(1, 3), 16);
      g = parseInt(hex.substring(3, 5), 16);
      b = parseInt(hex.substring(5, 7), 16);
    }
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function toISODateString(dateObj) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function parseLocalDate(dateStr) {
    return new Date(dateStr + "T00:00:00");
}

function calculateDaysDiff(eventDateStr) {
    const eventDate = parseLocalDate(eventDateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffTime = eventDate - today;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function getBadgeInfo(daysDiff) {
    if (daysDiff < 0) return { text: `${Math.abs(daysDiff)} days ago`, class: 'past' };
    if (daysDiff === 0) return { text: 'Today!', class: 'today' };
    if (daysDiff === 1) return { text: 'Tomorrow', class: 'tomorrow' };
    return { text: `${daysDiff} days left`, class: 'upcoming' };
}

// --- THEME LOGIC ---

function initThemeToggle() {
    const themeToggle = document.getElementById('theme-toggle');
    if (!themeToggle) return;
    
    const sunIcon = themeToggle.querySelector('.sun-icon');
    const moonIcon = themeToggle.querySelector('.moon-icon');

    // Migrate any initial state set by head script from HTML to body element
    if (document.documentElement.classList.contains('dark-mode')) {
        document.body.classList.add('dark-mode');
        document.documentElement.classList.remove('dark-mode');
    }

    // Set initial icon state
    if (document.body.classList.contains('dark-mode')) {
        sunIcon.style.display = 'none';
        moonIcon.style.display = 'inline';
    } else {
        sunIcon.style.display = 'inline';
        moonIcon.style.display = 'none';
    }

    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        
        if (isDark) {
            sunIcon.style.display = 'none';
            moonIcon.style.display = 'inline';
        } else {
            sunIcon.style.display = 'inline';
            moonIcon.style.display = 'none';
        }
    });
}


// --- ANIMATION OBSERVER ---

function initScrollAnimations() {
    const observerOptions = {
        root: null, 
        rootMargin: '0px 0px -50px 0px', 
        threshold: 0.1 
    };

    const observer = new IntersectionObserver((entries, observer) => {
        const visibleEntries = entries.filter(entry => entry.isIntersecting);
        visibleEntries.forEach((entry, index) => {
            if (entry.target.classList.contains('reveal-show')) return;
            setTimeout(() => {
                entry.target.classList.add('reveal-show');
                observer.unobserve(entry.target);
            }, index * 40); 

        });
    }, observerOptions);

    document.querySelectorAll('.reveal-hidden').forEach(el => observer.observe(el));
    window.animationObserver = observer;

    // Dedicated Calendar Animations Observer with slower stagger
    window.calendarObserver = new IntersectionObserver((entries, observer) => {
        const visibleEntries = entries.filter(entry => entry.isIntersecting);
        visibleEntries.forEach((entry, index) => {
            if (entry.target.classList.contains('cell-show')) return;
            setTimeout(() => {
                entry.target.classList.remove('cell-hidden');
                entry.target.classList.add('cell-show');
                observer.unobserve(entry.target);
            }, index * 80); 
        });
    }, { root: null, rootMargin: '0px', threshold: 0.05 });
}

function observeNewElements(container) {
    if (!window.animationObserver) return;
    container.querySelectorAll('.reveal-hidden').forEach(el => {
        window.animationObserver.observe(el);
    });
}

/// --- FIREFLY ANIMATION ENGINE ---
function initFireflies() {
    const canvas = document.createElement('canvas');
    canvas.id = 'firefly-canvas';
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.zIndex = '-1';
    canvas.style.pointerEvents = 'none';
    document.body.prepend(canvas);

    const ctx = canvas.getContext('2d');
    let width, height;
    
    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    let mouse = { x: null, y: null };
    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });
    window.addEventListener('mouseout', () => {
        mouse.x = null;
        mouse.y = null;
    });

    class Firefly {
        constructor() {
            this.x = Math.random() * width;
            this.y = Math.random() * height;
            this.angle = Math.random() * Math.PI * 2;
            this.speed = Math.random() * 0.4 + 0.1;
            this.size = Math.random() * 1.5 + 0.5;
            this.baseAlpha = Math.random() * 0.5 + 0.2;
            this.phase = Math.random() * Math.PI * 2;
            this.phaseSpeed = Math.random() * 0.02 + 0.005;
            this.colorType = Math.random() > 0.5 ? 0 : 1;
        }

        update() {
            this.y -= this.speed * 0.4;
            this.x += Math.cos(this.angle) * this.speed * 0.8;
            this.angle += (Math.random() - 0.5) * 0.04;

            if (mouse.x !== null && mouse.y !== null) {
                const dx = mouse.x - this.x;
                const dy = mouse.y - this.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 150) {
                    const force = (150 - dist) / 150;
                    this.x -= (dx / dist) * force * 0.5;
                    this.y -= (dy / dist) * force * 0.5;
                }
            }

            if (this.y < -50) this.y = height + 50;
            if (this.x < -50) this.x = width + 50;
            if (this.x > width + 50) this.x = -50;
            
            this.phase += this.phaseSpeed;
        }

        draw(isDark) {
            const currentAlpha = this.baseAlpha + Math.sin(this.phase) * 0.3;
            if (currentAlpha <= 0) return;
            
            let colorStr;
            if (isDark) {
                colorStr = this.colorType === 0 ? `94, 234, 212` : `252, 211, 77`;
            } else {
                colorStr = this.colorType === 0 ? `13, 148, 136` : `124, 58, 237`;
            }
            
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${colorStr}, ${currentAlpha})`;
            ctx.fill();
            
            const glowFactor = isDark ? 0.8 : 0.4; 
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size * 4, 0, Math.PI * 2);
            const gradient = ctx.createRadialGradient(this.x, this.y, this.size, this.x, this.y, this.size * 4);
            gradient.addColorStop(0, `rgba(${colorStr}, ${currentAlpha * glowFactor})`);
            gradient.addColorStop(1, `rgba(${colorStr}, 0)`);
            ctx.fillStyle = gradient;
            ctx.fill();
        }
    }

    const fireflies = [];
    for (let i = 0; i < 50; i++) {
        fireflies.push(new Firefly());
    }

    function animate() {
        ctx.clearRect(0, 0, width, height);
        const isDark = document.body.classList.contains('dark-mode');
        
        for (const f of fireflies) {
            f.update();
            f.draw(isDark);
        }
        requestAnimationFrame(animate);
    }
    animate();
}

// --- SHARED UI LOGIC ---

async function renderSharedEventList(containerId, messageId, titleId, events, filterDate = null) {
    const container = document.getElementById(containerId);
    const message = document.getElementById(messageId);
    const title = document.getElementById(titleId);
    if (!container || !message) return;

    container.innerHTML = '';

    let filteredEvents = events;
    if (filterDate) {
        filteredEvents = events.filter(e => e.date === filterDate);
        if (title) {
            const displayDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).format(parseLocalDate(filterDate));
            title.textContent = `Events for ${displayDate}`;
        }
    } else {
        if (title) title.textContent = 'Upcoming Events';
    }

    if (filteredEvents.length === 0) {
        container.classList.add('hidden');
        message.classList.remove('hidden');
        return;
    }

    container.classList.remove('hidden');
    message.classList.add('hidden');

    filteredEvents.sort((a, b) => new Date(a.date) - new Date(b.date));

    filteredEvents.forEach(event => {
        const daysDiff = calculateDaysDiff(event.date);
        const badgeInfo = getBadgeInfo(daysDiff);

        const card = document.createElement('div');
        card.className = 'event-card reveal-hidden';
        card.style.setProperty('--event-color', event.color);

        const dateFormatted = new Intl.DateTimeFormat('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }).format(parseLocalDate(event.date));

        let descHTML = '';
        if (event.desc) {
            descHTML = `<div class="event-desc">${event.desc}</div>`;
        }

        card.innerHTML = `
            <div class="event-card-content">
                <div class="event-title">${event.title}</div>
                <div class="event-date">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                    &nbsp;${dateFormatted}
                </div>
                ${descHTML}
                <div class="badges">
                    <span class="badge ${badgeInfo.class}">${badgeInfo.text}</span>
                </div>
            </div>
            <button class="btn-delete" data-id="${event.id}" title="Delete event">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 6h18"></path>
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 2-2 1-2-1V6"></path>
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                </svg>
            </button>
        `;

        card.querySelector('.btn-delete').addEventListener('click', async (e) => {
            const id = e.currentTarget.getAttribute('data-id');
            await deleteEventFromDB(id);
            const updatedEvents = await fetchEventsFromDB();
            renderSharedEventList(containerId, messageId, titleId, updatedEvents, filterDate);
            if (document.body.className.includes('page-calendar')) {
                await initCalendar(filterDate, updatedEvents);
            }
        });

        container.appendChild(card);
    });

    observeNewElements(container);
}


// --- DASHBOARD LOGIC ---
async function initDashboard() {
    const events = await fetchEventsFromDB();
    await renderSharedEventList('events-container', 'no-events-message', 'events-list-title', events);
}


// --- CALENDAR LOGIC ---

let currentDate = new Date();
let selectedFilterDate = null;

async function initCalendar(forcedFilterDate = null, forcedEvents = null) {
    let events = forcedEvents || await fetchEventsFromDB();
    if (forcedFilterDate) selectedFilterDate = forcedFilterDate;

    const btnPrevMonth = document.getElementById('prev-month');
    const btnNextMonth = document.getElementById('next-month');
    const btnClearFilter = document.getElementById('clear-filter');

    if (!btnPrevMonth.dataset.initialized) {
        btnPrevMonth.addEventListener('click', () => {
            currentDate.setMonth(currentDate.getMonth() - 1);
            renderCalendarGrid(events);
        });
        btnNextMonth.addEventListener('click', () => {
            currentDate.setMonth(currentDate.getMonth() + 1);
            renderCalendarGrid(events);
        });
        btnClearFilter.addEventListener('click', () => {
            selectedFilterDate = null;
            renderCalendarGrid(events);
            renderSharedEventList('events-container', 'no-events-message', 'events-list-title', events, null);
            btnClearFilter.classList.add('hidden');
        });
        btnPrevMonth.dataset.initialized = 'true';
    }

    renderCalendarGrid(events);
    renderSharedEventList('events-container', 'no-events-message', 'events-list-title', events, selectedFilterDate);
    
    if (selectedFilterDate) {
        btnClearFilter.classList.remove('hidden');
    } else {
        btnClearFilter.classList.add('hidden');
    }
}

function renderCalendarGrid(events) {
    const calendarBody = document.getElementById('calendar-body');
    const currentMonthYearHeader = document.getElementById('current-month-year');
    const btnClearFilter = document.getElementById('clear-filter');
    calendarBody.innerHTML = '';
    
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    currentMonthYearHeader.textContent = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(currentDate);

    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayStr = toISODateString(new Date());

    for (let i = 0; i < firstDayIndex; i++) {
        const cell = document.createElement('div');
        cell.className = 'calendar-cell empty';
        calendarBody.appendChild(cell);
    }

    for (let i = 1; i <= daysInMonth; i++) {
        const cellDate = new Date(year, month, i);
        const cellDateStr = toISODateString(cellDate);
        
        const cell = document.createElement('div');
        cell.className = 'calendar-cell';
        cell.dataset.date = cellDateStr; 
        
        // Fix: Use dedicated span for date text to prevent overwrite issues
        const dateSpan = document.createElement('span');
        dateSpan.className = 'date-text';
        dateSpan.innerText = i;
        cell.appendChild(dateSpan);
        console.log(`Rendering date: ${i} for cell ${cellDateStr}`); // Added temporary debugging constraint

        if (cellDateStr === todayStr) {
            cell.classList.add('today');
        }

        if (selectedFilterDate === cellDateStr) {
            cell.classList.add('selected');
        }

        const dayEvents = events.filter(e => e.date === cellDateStr);

        if (dayEvents.length > 0) {
            cell.classList.add('has-events');
            const firstColor = dayEvents[0].color;
            cell.style.setProperty('--event-bg', hexToRgba(firstColor, 0.15));
            cell.style.setProperty('--event-border', hexToRgba(firstColor, 0.5));
            cell.style.setProperty('--event-hover-bg', hexToRgba(firstColor, 0.25));
            cell.style.setProperty('--event-hover-border', hexToRgba(firstColor, 0.8));
            
            const daysDiff = calculateDaysDiff(cellDateStr);
            if (daysDiff >= 1 && daysDiff <= 2) {
                cell.classList.add('upcoming-event-cell');
                cell.style.setProperty('--upcoming-color', hexToRgba(firstColor, 0.4));
            }
            
            const dotsContainer = document.createElement('div');
            dotsContainer.className = 'event-dots';
            const dotsToShow = dayEvents.slice(0, 4);
            dotsToShow.forEach(ev => {
                const dot = document.createElement('div');
                dot.className = 'dot';
                dot.style.backgroundColor = ev.color;
                dotsContainer.appendChild(dot);
            });
            cell.appendChild(dotsContainer);
        }

        cell.addEventListener('click', () => {
            if (selectedFilterDate === cellDateStr) {
                selectedFilterDate = null;
                btnClearFilter.classList.add('hidden');
            } else {
                selectedFilterDate = cellDateStr;
                btnClearFilter.classList.remove('hidden');
            }
            renderCalendarGrid(events);
            renderSharedEventList('events-container', 'no-events-message', 'events-list-title', events, selectedFilterDate);
        });

        // Initialize animation state and observe
        cell.classList.add('cell-hidden');
        if (window.calendarObserver) {
            window.calendarObserver.observe(cell);
        }

        calendarBody.appendChild(cell);
    }
}


/// --- ACTIVE NAV TRACKER ---
function setupNavObserver() {
    const sections = document.querySelectorAll('.spa-section');
    const navLinks = document.querySelectorAll('.nav-links a');
    
    // Smooth scroll for nav clicks
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const attr = link.getAttribute('href');
            if (attr && attr.startsWith('#')) {
                e.preventDefault();
                const target = document.querySelector(attr);
                if (target) target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.id;
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${id}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }, { threshold: 0.5 }); // Fire when element covers 50% viewport

    sections.forEach(sec => observer.observe(sec));
}

// --- ADD EVENT LOGIC SPA REFACTOR ---
async function initAddEvent() {
    const form = document.getElementById('add-event-form');
    const dateInput = document.getElementById('event-date');
    const titleInput = document.getElementById('event-title');
    const descInput = document.getElementById('event-desc');

    const customRadio = document.getElementById('custom-color-radio');
    const customPicker = document.getElementById('custom-color-picker');
    if (customPicker && customRadio) {
        customPicker.addEventListener('input', () => customRadio.checked = true);
        customPicker.addEventListener('click', () => customRadio.checked = true);
    }

    dateInput.min = toISODateString(new Date());

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const title = titleInput.value.trim();
        const date = dateInput.value;
        const desc = descInput.value.trim();
        const colorInput = document.querySelector('input[name="event-color"]:checked');
        let color = colorInput ? colorInput.value : '#60a5fa';

        if (color === 'custom') {
            const customInput = document.getElementById('custom-color-picker');
            if (customInput) color = customInput.value;
        }

        if (!title || !date) return;

        const newEvent = { id: generateId(), title, date, desc, color };
        await saveEventToDB(newEvent);
        
        // Give feedback
        const successMsg = document.getElementById('form-success');
        successMsg.classList.remove('hidden');
        titleInput.value = '';
        descInput.value = '';
        
        // Refresh local memory and arrays
        await initDashboard();
        await initCalendar(selectedFilterDate);

        setTimeout(() => successMsg.classList.add('hidden'), 2500);
        document.getElementById('dashboard').scrollIntoView({behavior: 'smooth'});
    });
}

// --- PAGE INITIALIZATION ROUTER ---

document.addEventListener('DOMContentLoaded', async () => {
    // Single Page Initialization
    initThemeToggle();
    initFireflies();
    initScrollAnimations();
    setupNavObserver();
    
    // We bind everything immediately since it's all in DOM
    await initDashboard();
    await initCalendar();
    await initAddEvent();
});
