let currentQuoteIndex = 0;
let userName = 'User';

// DOM Elements
const timeEl = document.getElementById('time');
const ampmEl = document.getElementById('ampm');
const greetingEl = document.getElementById('greeting');
const dateEl = document.getElementById('date');
const quoteEl = document.getElementById('quote');
const nameModal = document.getElementById('nameModal');
const nameInput = document.getElementById('nameInput');
const saveNameBtn = document.getElementById('saveNameBtn');
const userNameEl = document.getElementById('userName');
const weatherEl = document.getElementById('weather');
const searchContainer = document.getElementById('searchContainer');
const searchInput = document.getElementById('searchInput');

// Storage helper functions with fallback to localStorage
function getStorage(key, callback) {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
      chrome.storage.sync.get([key], (result) => {
        if (chrome.runtime.lastError) {
          // Fallback to localStorage on error
          const value = localStorage.getItem(key);
          callback({ [key]: value });
        } else {
          callback(result);
        }
      });
    } else {
      // Fallback to localStorage
      const value = localStorage.getItem(key);
      callback({ [key]: value });
    }
  } catch (e) {
    // Fallback to localStorage on any error
    const value = localStorage.getItem(key);
    callback({ [key]: value });
  }
}

function setStorage(key, value, callback) {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
      chrome.storage.sync.set({ [key]: value }, () => {
        if (chrome.runtime.lastError) {
          // Fallback to localStorage on error
          localStorage.setItem(key, value);
        }
        if (callback) callback();
      });
    } else {
      // Fallback to localStorage
      localStorage.setItem(key, value);
      if (callback) callback();
    }
  } catch (e) {
    // Fallback to localStorage on any error
    localStorage.setItem(key, value);
    if (callback) callback();
  }
}

// Initialize the app
function init() {
  loadUserName();
  updateClock();
  setInterval(updateClock, 1000);

  // Shuffle quotes and start cycling
  shuffleQuotes();
  displayQuote();
  setInterval(cycleQuote, 10000); // Change quote every 10 seconds

  // Storage is async, so wait for saved locations before showing weather
  loadWeatherLocations(() => {
    renderWeatherLocations();
    fetchWeather();
    setInterval(fetchWeather, WEATHER_REFRESH);
    setInterval(renderWeatherLocations, WEATHER_REFRESH);
  });
}

// Load user name from storage
function loadUserName() {
  getStorage('userName', (result) => {
    if (result.userName) {
      userName = result.userName;
      userNameEl.textContent = userName;
    } else {
      showNameModal();
    }
  });
}

// Show name input modal
function showNameModal() {
  nameModal.classList.add('show');
  nameInput.focus();
}

// Hide name input modal
function hideNameModal() {
  nameModal.classList.remove('show');
}

// Save user name
function saveUserName() {
  const name = nameInput.value.trim();
  if (name) {
    userName = name;
    setStorage('userName', name, () => {
      hideNameModal();
      userNameEl.textContent = userName;
    });
  }
}

// Save name from inline edit
function saveInlineName() {
  const name = userNameEl.textContent.trim();
  if (name && name !== userName) {
    userName = name;
    setStorage('userName', name);
  } else if (!name) {
    userNameEl.textContent = userName;
  }
}

// Event listeners for name modal
saveNameBtn.addEventListener('click', saveUserName);
nameInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    saveUserName();
  }
});

// Event listeners for inline name editing
// Enable editing on click
userNameEl.addEventListener('click', () => {
  userNameEl.setAttribute('contenteditable', 'true');
  userNameEl.focus();
});

userNameEl.addEventListener('blur', () => {
  saveInlineName();
  userNameEl.setAttribute('contenteditable', 'false');
});

userNameEl.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    userNameEl.blur();
  }
});

// Update clock display
function updateClock() {
  const now = new Date();
  
  let hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const isAM = hours < 12;
  
  // Convert to 12-hour format
  hours = hours % 12;
  hours = hours ? hours : 12; // Handle midnight (0 -> 12)
  
  // Format: hour without leading zero, minutes and seconds with leading zeros, dot separator
  const formattedTime = `${hours}·${padZero(minutes)}·${padZero(seconds)}`;
  
  timeEl.textContent = formattedTime;
  ampmEl.textContent = isAM ? 'AM' : 'PM';
  
  updateGreeting(now.getHours());
  updateDate(now);
}

// Add leading zero to numbers
function padZero(num) {
  return num.toString().padStart(2, '0');
}

// Get time of day greeting
function getTimeOfDay(hours) {
  if (hours >= 5 && hours < 12) {
    return 'Morning';
  } else if (hours >= 12 && hours < 17) {
    return 'Afternoon';
  } else if (hours >= 17 && hours < 21) {
    return 'Evening';
  } else {
    return 'Night';
  }
}

// Update greeting text, leaving the editable name element alone
function updateGreeting(hours) {
  const prefix = `Good ${getTimeOfDay(hours)}, `;
  const prefixNode = greetingEl.firstChild;
  if (prefixNode.nodeValue !== prefix) {
    prefixNode.nodeValue = prefix;
  }
}

// Update date display
function updateDate(date) {
  const day = padZero(date.getDate());
  const month = padZero(date.getMonth() + 1);
  const year = date.getFullYear();
  dateEl.textContent = `${day}:${month}:${year}`;
}

// Shuffle quotes array
function shuffleQuotes() {
  for (let i = quotes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [quotes[i], quotes[j]] = [quotes[j], quotes[i]];
  }
}

// Display current quote
function displayQuote() {
  quoteEl.style.opacity = '0';
  setTimeout(() => {
    const [text, source] = quotes[currentQuoteIndex];
    quoteEl.textContent = `“${text}” — ${source}`;
    quoteEl.style.opacity = '0.85';
  }, 300);
}

// Cycle to next quote
function cycleQuote() {
  currentQuoteIndex = (currentQuoteIndex + 1) % quotes.length;
  displayQuote();
}

// Add transition for quote fade effect
quoteEl.style.transition = 'opacity 0.3s ease';

// Weather functionality
const WEATHER_REFRESH = 10 * 60 * 1000; // How often an open tab updates
const WEATHER_CACHE = 5 * 60 * 1000; // Reuse between tabs; shorter than the refresh so each refresh refetches
const WEATHER_MAX_STALE = 2 * 60 * 60 * 1000; // Oldest reading to show if a refresh fails
let weatherLocations = []; // Array of { name, lat, lon }
let lastKnownCoords = null; // Fallback: { lat, lon }

// Load saved weather locations and last known position, then call back
function loadWeatherLocations(callback) {
  getStorage('weatherLocations', (locationsResult) => {
    weatherLocations = parseJson(locationsResult.weatherLocations) || [];
    getStorage('lastKnownCoords', (coordsResult) => {
      lastKnownCoords = parseJson(coordsResult.lastKnownCoords);
      callback();
    });
  });
}

function parseJson(value) {
  try {
    return value ? JSON.parse(value) : null;
  } catch (e) {
    return null;
  }
}

// Save weather locations to storage
function saveWeatherLocations() {
  setStorage('weatherLocations', JSON.stringify(weatherLocations));
}

// Save last known coordinates
function saveLastKnownCoords(lat, lon) {
  lastKnownCoords = { lat, lon };
  setStorage('lastKnownCoords', JSON.stringify(lastKnownCoords));
}

// Forward geocoding: convert city name to coordinates
async function getCoordinatesFromCity(cityName) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cityName)}&limit=1`
    );
    const data = await response.json();

    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lon: parseFloat(data[0].lon),
        displayName: data[0].display_name.split(',')[0] // Take the first part of the name
      };
    }
    return null;
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  return response.json();
}

// Show weather for the current position
async function fetchWeather() {
  if (lastKnownCoords) {
    showLocalWeather(lastKnownCoords);
  }

  // Never prompt on every tab: locate automatically only if it is already
  // allowed, or if we have never asked. After that, it takes a click.
  const neverAsked = !lastKnownCoords && !localStorage.getItem('locationAsked');
  if (neverAsked || await isLocationAllowed()) {
    requestLocation();
  } else if (!lastKnownCoords) {
    showLocationMessage('Click the pin to set');
  }
}

async function isLocationAllowed() {
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status.state === 'granted';
  } catch (e) {
    return false;
  }
}

// Get the current position. May show the browser's permission prompt.
function requestLocation({ clicked = false } = {}) {
  localStorage.setItem('locationAsked', 'true');

  navigator.geolocation.getCurrentPosition(
    (position) => {
      // ~1km precision: plenty for weather, and small movements reuse the cache
      const lat = Number(position.coords.latitude.toFixed(2));
      const lon = Number(position.coords.longitude.toFixed(2));
      const moved = !lastKnownCoords || lastKnownCoords.lat !== lat || lastKnownCoords.lon !== lon;
      if (moved) saveLastKnownCoords(lat, lon);
      if (moved || clicked) showLocalWeather(lastKnownCoords);
    },
    (error) => {
      console.warn('Geolocation error:', error.message);
      const message = error.code === error.PERMISSION_DENIED
        ? 'Location blocked'
        : 'Location unavailable';
      if (!lastKnownCoords) {
        showLocationMessage(message);
      } else if (clicked) {
        weatherEl.querySelector('.card-detail').textContent = message;
      }
    },
    { timeout: 15000, maximumAge: clicked ? 0 : WEATHER_CACHE }
  );
}

function showLocationMessage(message) {
  fillWeatherCard(weatherEl, 'Your location', null);
  weatherEl.querySelector('.card-detail').textContent = message;
}

async function showLocalWeather(coords) {
  const [weather, place] = await Promise.all([
    getWeather(coords.lat, coords.lon),
    getPlaceName(coords.lat, coords.lon)
  ]);

  // The position changed while loading; the newer call will update the display
  if (coords !== lastKnownCoords) return;

  fillWeatherCard(weatherEl, place, weather);
}

// Line icons, drawn on a 24x24 grid
const CLOUD = '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 11.1 3.5 3.5 0 0 0 7 18z"/>';
const HIGH_CLOUD = '<path d="M7 15h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 8.1 3.5 3.5 0 0 0 7 15z"/>';
const WEATHER_ICONS = {
  sun: '<g stroke="#ffd166"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></g>',
  moon: '<path stroke="#c9d6ff" d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  partlyDay: `<path stroke="#ffd166" d="M5 8.5a4 4 0 0 1 5.5-3M7 1.8v1.4M1.8 8h1.4M3.3 3.3l1 1"/>${CLOUD}`,
  partlyNight: `<path stroke="#c9d6ff" d="M3.5 9.5A4.5 4.5 0 0 1 6 2.5a4 4 0 0 0 4 3"/>${CLOUD}`,
  cloud: CLOUD,
  fog: `${HIGH_CLOUD}<path d="M5 18.5h14M8 21.5h8"/>`,
  rain: `${HIGH_CLOUD}<path stroke="#7cc4ff" d="M8 18l-1 3M12.5 18l-1 3M17 18l-1 3"/>`,
  snow: `${HIGH_CLOUD}<path stroke="#dff1ff" stroke-width="2" d="M8 18.5v.01M12 18.5v.01M16 18.5v.01M10 21.5v.01M14 21.5v.01"/>`,
  storm: `${HIGH_CLOUD}<path stroke="#ffd166" d="M12.5 16l-2.5 3.5h3.5L11 23"/>`
};

// WMO weather code -> label and icon
function describeWeather(code, isDay) {
  if (code === undefined) return { label: '', icon: '' };
  if (code <= 1) return { label: 'Clear', icon: isDay ? 'sun' : 'moon' };
  if (code === 2) return { label: 'Partly cloudy', icon: isDay ? 'partlyDay' : 'partlyNight' };
  if (code === 3) return { label: 'Cloudy', icon: 'cloud' };
  if (code <= 48) return { label: 'Fog', icon: 'fog' };
  if (code <= 57) return { label: 'Drizzle', icon: 'rain' };
  if (code <= 67) return { label: 'Rain', icon: 'rain' };
  if (code <= 77) return { label: 'Snow', icon: 'snow' };
  if (code <= 82) return { label: 'Showers', icon: 'rain' };
  if (code <= 86) return { label: 'Snow showers', icon: 'snow' };
  return { label: 'Storm', icon: 'storm' };
}

// Build a card's contents once; later calls only update them
function setUpWeatherCard(card, name, button) {
  card.innerHTML = `
    <div class="card-name"></div>
    <div class="card-main">
      <span class="card-temp">--°</span>
      <svg class="card-icon" viewBox="0 0 24 24" fill="none" stroke="#e6e6e6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg>
    </div>
    <div class="card-detail">Loading...</div>
  `;
  card.querySelector('.card-name').textContent = name;
  card.appendChild(button);
}

function createCardButton(className, title, content, onClick) {
  const button = document.createElement('button');
  button.className = `card-btn ${className}`;
  button.title = title;
  button.setAttribute('aria-label', title);
  button.innerHTML = content;
  button.addEventListener('click', onClick);
  return button;
}

function fillWeatherCard(card, name, weather) {
  const { label, icon } = weather
    ? describeWeather(weather.code, weather.isDay)
    : { label: 'Unavailable', icon: '' };
  const nameEl = card.querySelector('.card-name');
  nameEl.textContent = name;
  nameEl.title = name;
  card.querySelector('.card-temp').textContent = weather ? `${weather.temp}°` : '--°';
  card.querySelector('.card-icon').innerHTML = WEATHER_ICONS[icon] || '';
  card.querySelector('.card-detail').textContent =
    [label, weather && `${weather.humidity}%`].filter(Boolean).join(' · ');
}

setUpWeatherCard(weatherEl, 'Your location', createCardButton(
  'locate-btn',
  'Update my location',
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  () => requestLocation({ clicked: true })
));

// Current weather for a position, cached so each new tab doesn't refetch it.
// Returns null if there is no usable reading.
async function getWeather(lat, lon) {
  const cacheKey = `weather:${lat},${lon}`;
  const cached = parseJson(localStorage.getItem(cacheKey));
  const age = cached ? Date.now() - cached.fetchedAt : Infinity;
  if (age < WEATHER_CACHE) return cached;

  try {
    // "current" is the reading for right now, so no timezone matching is needed
    const data = await fetchJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,is_day`
    );
    const weather = {
      temp: Math.round(data.current.temperature_2m),
      humidity: data.current.relative_humidity_2m,
      code: data.current.weather_code,
      isDay: data.current.is_day === 1,
      fetchedAt: Date.now()
    };
    localStorage.setItem(cacheKey, JSON.stringify(weather));
    return weather;
  } catch (error) {
    console.warn('Weather fetch error:', error);
    return age < WEATHER_MAX_STALE ? cached : null;
  }
}

// City name for a position. Only the latest one is cached.
async function getPlaceName(lat, lon) {
  const cached = parseJson(localStorage.getItem('place'));
  if (cached && cached.lat === lat && cached.lon === lon) return cached.name;

  try {
    // Using OpenStreetMap Nominatim for reverse geocoding (free, no API key needed)
    const { address } = await fetchJson(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10`
    );
    const name = address.city || address.town || address.village ||
                 address.county || address.state;
    if (!name) return 'Your location';
    localStorage.setItem('place', JSON.stringify({ lat, lon, name }));
    return name;
  } catch (error) {
    console.warn('Geocoding error:', error);
    return 'Your location';
  }
}

// Add a new location
async function addLocation(cityName) {
  const coords = await getCoordinatesFromCity(cityName);
  if (coords) {
    const newLocation = {
      name: coords.displayName,
      lat: coords.lat,
      lon: coords.lon
    };
    weatherLocations.push(newLocation);
    saveWeatherLocations();
    renderWeatherLocations();
    return true;
  }
  return false;
}

// Remove a location
function removeLocation(index) {
  weatherLocations.splice(index, 1);
  saveWeatherLocations();
  renderWeatherLocations();
}

// Render all weather locations
function renderWeatherLocations() {
  const container = document.getElementById('weatherLocations');
  container.replaceChildren();
  container.hidden = weatherLocations.length === 0;

  weatherLocations.forEach((location, index) => {
    const card = document.createElement('div');
    card.className = 'weather-card';
    setUpWeatherCard(card, location.name, createCardButton(
      'remove-location-btn', `Remove ${location.name}`, '&times;', () => removeLocation(index)
    ));
    container.appendChild(card);

    getWeather(location.lat, location.lon).then((weather) => {
      fillWeatherCard(card, location.name, weather);
    });
  });
}

// Add location modal handlers
const addLocationModal = document.getElementById('addLocationModal');
const addLocationInput = document.getElementById('addLocationInput');
const addLocationBtn = document.getElementById('addLocationBtn');
const addLocationConfirmBtn = document.getElementById('addLocationConfirmBtn');

function showAddLocationModal() {
  if (addLocationModal) {
    addLocationModal.classList.add('show');
    addLocationInput.value = '';
    addLocationInput.focus();
  }
}

function hideAddLocationModal() {
  if (addLocationModal) {
    addLocationModal.classList.remove('show');
  }
}

async function handleAddLocation() {
  const cityName = addLocationInput.value.trim();
  if (cityName) {
    const success = await addLocation(cityName);
    if (success) {
      hideAddLocationModal();
    } else {
      alert('Could not find location. Please try a different city name.');
    }
  }
}

// Connect the "Add" button to show modal
if (addLocationBtn) {
  addLocationBtn.addEventListener('click', showAddLocationModal);
}

// Connect the "Add" confirm button in modal
if (addLocationConfirmBtn) {
  addLocationConfirmBtn.addEventListener('click', handleAddLocation);
}

if (addLocationInput) {
  addLocationInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleAddLocation();
    }
  });
}

// Close modal on backdrop click
if (addLocationModal) {
  addLocationModal.addEventListener('click', (e) => {
    if (e.target === addLocationModal) {
      hideAddLocationModal();
    }
  });
}

// Start the app
init();

// Quick search functionality
// Press '/' to open search box
document.addEventListener('keydown', (e) => {
  // Don't trigger if user is typing in an input or contenteditable
  if (document.activeElement.tagName === 'INPUT' || 
      document.activeElement.getAttribute('contenteditable') === 'true') {
    // Handle Escape to close search
    if (e.key === 'Escape' && searchContainer.classList.contains('show')) {
      hideSearch();
    }
    return;
  }
  
  // Press '/' to open search
  if (e.key === '/') {
    e.preventDefault();
    showSearch();
  }
});

// Search input event listeners
searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const query = searchInput.value.trim();
    if (query) {
      // Search Google
      window.location.href = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    }
  } else if (e.key === 'Escape') {
    hideSearch();
  }
});

// Hide search when clicking outside
document.addEventListener('click', (e) => {
  if (searchContainer.classList.contains('show') && 
      !searchContainer.contains(e.target)) {
    hideSearch();
  }
});

function showSearch() {
  document.body.dataset.userInteracted = 'true';
  searchContainer.classList.add('show');
  searchInput.value = '';
  searchInput.focus();
}

function hideSearch() {
  searchContainer.classList.remove('show');
}
