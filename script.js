"use strict";

/*
  ATMOS WEATHER DASHBOARD
  API: Open-Meteo Geocoding + Forecast
  No API key is required for the free, non-commercial API.
*/

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

const $ = (selector) => document.querySelector(selector);

const searchForm = $("#search-form");
const cityInput = $("#city-input");
const searchButton = $("#search-button");
const statusBox = $("#status");
const statusText = $("#status-text");
const weatherContent = $("#weather-content");
const errorPanel = $("#error-panel");
const retryButton = $("#retry-button");

let lastSearchedCity = "Chennai";
let requestController = null;

const weatherDescriptions = {
  0: ["Clear sky", "☀️"],
  1: ["Mainly clear", "🌤️"],
  2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Foggy", "🌫️"],
  48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"],
  53: ["Drizzle", "🌦️"],
  55: ["Heavy drizzle", "🌧️"],
  56: ["Freezing drizzle", "🌧️"],
  57: ["Freezing drizzle", "🌧️"],
  61: ["Light rain", "🌦️"],
  63: ["Moderate rain", "🌧️"],
  65: ["Heavy rain", "🌧️"],
  66: ["Freezing rain", "🌧️"],
  67: ["Heavy freezing rain", "🌧️"],
  71: ["Light snow", "🌨️"],
  73: ["Snow", "🌨️"],
  75: ["Heavy snow", "❄️"],
  77: ["Snow grains", "🌨️"],
  80: ["Rain showers", "🌦️"],
  81: ["Moderate showers", "🌧️"],
  82: ["Heavy showers", "⛈️"],
  85: ["Snow showers", "🌨️"],
  86: ["Heavy snow showers", "❄️"],
  95: ["Thunderstorm", "⛈️"],
  96: ["Thunderstorm with hail", "⛈️"],
  99: ["Heavy thunderstorm", "⛈️"]
};

function getWeatherInfo(code) {
  return weatherDescriptions[code] || ["Weather conditions", "🌡️"];
}

function setLoading(isLoading, message = "Getting the latest weather…") {
  statusBox.classList.toggle("visible", isLoading);
  statusText.textContent = message;
  searchButton.disabled = isLoading;
  searchButton.querySelector("span:first-child").textContent =
    isLoading ? "Loading…" : "Search";
  searchButton.style.opacity = isLoading ? "0.7" : "1";
}

function showError(title, message) {
  setLoading(false);
  weatherContent.hidden = true;
  errorPanel.hidden = false;
  $("#error-title").textContent = title;
  $("#error-message").textContent = message;
}

function hideError() {
  errorPanel.hidden = true;
}

function formatWindDirection(degrees) {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return directions[Math.round(degrees / 45) % 8] || "—";
}

function formatHour(isoString) {
  const date = new Date(isoString);
  return date.toLocaleTimeString([], { hour: "numeric" });
}

function formatDay(isoString, index) {
  if (index === 0) return "Today";
  if (index === 1) return "Tomorrow";
  return new Date(isoString + "T12:00:00").toLocaleDateString([], {
    weekday: "short"
  });
}

function getUvLabel(value) {
  if (value <= 2) return "Low UV";
  if (value <= 5) return "Moderate UV";
  if (value <= 7) return "High UV";
  if (value <= 10) return "Very high UV";
  return "Extreme UV";
}

function getOutlook(code, temp, wind) {
  const [description] = getWeatherInfo(code);
  if (code >= 95) return "Stormy skies are expected. Keep an eye on changing conditions.";
  if (code >= 61 && code <= 82) return "Wet weather is around. Consider carrying an umbrella if you're heading out.";
  if (code >= 71 && code <= 86) return "Snowy conditions are possible. Dress warmly and take care outdoors.";
  if (temp >= 32) return "It's a hot one. Stay hydrated and look for some shade during the warmest hours.";
  if (temp <= 10) return "It's chilly outside. A warm layer will make your day more comfortable.";
  if (wind >= 30) return "Breezy conditions today. Secure loose items and plan outdoor activities accordingly.";
  return `${description} conditions make for a ${temp >= 24 ? "warm" : "comfortable"} day. Check the forecast before heading out.`;
}

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Weather service returned an error (${response.status}). Please try again.`);
  }
  return response.json();
}

async function searchWeather(city) {
  const query = city.trim();

  if (!query) {
    showError("Enter a city name", "Type a city in the search box, then press Search.");
    cityInput.focus();
    return;
  }

  lastSearchedCity = query;

  if (requestController) requestController.abort();
  requestController = new AbortController();
  const { signal } = requestController;

  hideError();
  weatherContent.hidden = true;
  setLoading(true, `Finding ${query}…`);

  try {
    const geoParams = new URLSearchParams({
      name: query,
      count: "1",
      language: "en",
      format: "json"
    });

    const geoData = await fetchJson(`${GEOCODING_URL}?${geoParams}`, signal);

    if (!geoData.results || geoData.results.length === 0) {
      showError("We couldn't find that city", `No location matched “${query}”. Check the spelling or try a nearby larger city.`);
      return;
    }

    const place = geoData.results[0];
    setLoading(true, `Getting live conditions for ${place.name}…`);

    const weatherParams = new URLSearchParams({
      latitude: place.latitude,
      longitude: place.longitude,
      current: [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "is_day",
        "precipitation",
        "weather_code",
        "wind_speed_10m",
        "wind_direction_10m"
      ].join(","),
      hourly: [
        "temperature_2m",
        "precipitation_probability",
        "weather_code"
      ].join(","),
      daily: [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "uv_index_max"
      ].join(","),
      forecast_days: "5",
      timezone: "auto",
      wind_speed_unit: "kmh"
    });

    const weatherData = await fetchJson(`${FORECAST_URL}?${weatherParams}`, signal);

    if (!weatherData.current || !weatherData.daily || !weatherData.hourly) {
      throw new Error("The weather service returned incomplete data. Please try again.");
    }

    renderWeather(place, weatherData);
    setLoading(false);
    weatherContent.hidden = false;
    weatherContent.scrollIntoView({ behavior: "smooth", block: "start" });

  } catch (error) {
    if (error.name === "AbortError") return;
    console.error("Weather lookup failed:", error);

    const isNetworkError = error instanceof TypeError;
    showError(
      isNetworkError ? "Connection problem" : "Unable to load weather",
      isNetworkError
        ? "Check your internet connection and try again. The weather service may be temporarily unavailable."
        : error.message
    );
  }
}

function renderWeather(place, data) {
  const current = data.current;
  const daily = data.daily;
  const hourly = data.hourly;
  const [description, icon] = getWeatherInfo(current.weather_code);
  const temp = Math.round(current.temperature_2m);
  const humidity = current.relative_humidity_2m;
  const wind = current.wind_speed_10m;
  const uv = daily.uv_index_max?.[0] ?? 0;

  $("#location-name").textContent = place.name;
  const locationParts = [place.admin1, place.country].filter(Boolean);
  $("#location-subtitle").textContent = locationParts.join(", ") || "Selected location";

  $("#weather-description").textContent = description;
  $("#temperature").textContent = temp;
  $("#condition-icon").textContent = icon;
  $("#feels-like").textContent = `${Math.round(current.apparent_temperature)}°C`;
  $("#humidity").innerHTML = `${Math.round(humidity)}<small>%</small>`;
  $("#wind-speed").innerHTML = `${Math.round(wind)}<small> km/h</small>`;
  $("#wind-direction").textContent = `${formatWindDirection(current.wind_direction_10m)} wind`;
  $("#precipitation").innerHTML = `${Number(current.precipitation).toFixed(1)}<small> mm</small>`;
  $("#uv-index").textContent = Number(uv).toFixed(1);
  $("#uv-level").textContent = getUvLabel(uv);
  $("#today-high").textContent = `${Math.round(daily.temperature_2m_max[0])}°`;
  $("#today-low").textContent = `${Math.round(daily.temperature_2m_min[0])}°`;
  $("#outlook-copy").textContent = getOutlook(current.weather_code, temp, wind);

  $("#humidity-bar").style.width = `${Math.max(0, Math.min(100, humidity))}%`;
  $("#wind-bar").style.width = `${Math.max(0, Math.min(100, wind / 80 * 100))}%`;
  $("#precipitation-bar").style.width = `${Math.max(0, Math.min(100, current.precipitation / 10 * 100))}%`;
  $("#uv-bar").style.width = `${Math.max(0, Math.min(100, uv / 11 * 100))}%`;

  $("#sun-status").textContent = current.is_day ? "☀ Daytime" : "☾ Nighttime";

  const localNow = new Date(current.time);
  $("#local-date").textContent = localNow.toLocaleString([], {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit"
  });
  $("#updated-time").textContent = localNow.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit"
  });

  renderHourly(hourly, current.time);
  renderDaily(daily);
}

function renderHourly(hourly, currentTime) {
  const container = $("#hourly-list");
  container.replaceChildren();

  let startIndex = hourly.time.findIndex(time => time >= currentTime);
  if (startIndex < 0) startIndex = 0;

  const fragment = document.createDocumentFragment();

  for (let i = startIndex; i < Math.min(startIndex + 8, hourly.time.length); i++) {
    const card = document.createElement("article");
    card.className = "hour-card";

    const time = document.createElement("span");
    time.className = "hour-time";
    time.textContent = i === startIndex ? "Now" : formatHour(hourly.time[i]);

    const icon = document.createElement("span");
    icon.className = "hour-icon";
    icon.textContent = getWeatherInfo(hourly.weather_code[i])[1];

    const temperature = document.createElement("strong");
    temperature.textContent = `${Math.round(hourly.temperature_2m[i])}°`;

    const rain = document.createElement("small");
    rain.textContent = `${hourly.precipitation_probability[i] ?? 0}% rain`;

    card.append(time, icon, temperature, rain);
    fragment.appendChild(card);
  }

  container.appendChild(fragment);
}

function renderDaily(daily) {
  const container = $("#daily-list");
  container.replaceChildren();

  const fragment = document.createDocumentFragment();

  daily.time.forEach((date, index) => {
    const row = document.createElement("div");
    row.className = "day-row";

    const day = document.createElement("span");
    day.className = "day-name";
    day.textContent = formatDay(date, index);

    const condition = document.createElement("span");
    condition.className = "day-condition";

    const icon = document.createElement("span");
    icon.textContent = getWeatherInfo(daily.weather_code[index])[1];

    const label = document.createElement("span");
    label.textContent = getWeatherInfo(daily.weather_code[index])[0];

    condition.append(icon, label);

    const rain = document.createElement("span");
    rain.className = "day-rain";
    rain.textContent = `UV ${Number(daily.uv_index_max[index] ?? 0).toFixed(1)}`;

    const temperatures = document.createElement("span");
    temperatures.className = "day-temperatures";

    const high = document.createElement("strong");
    high.textContent = `${Math.round(daily.temperature_2m_max[index])}°`;

    const low = document.createElement("span");
    low.textContent = `${Math.round(daily.temperature_2m_min[index])}°`;

    temperatures.append(high, low);
    row.append(day, condition, rain, temperatures);
    fragment.appendChild(row);
  });

  container.appendChild(fragment);
}

function updateTopDate() {
  $("#top-date").textContent = new Date().toLocaleDateString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

searchForm.addEventListener("submit", event => {
  event.preventDefault();
  searchWeather(cityInput.value);
});

document.querySelectorAll("[data-city]").forEach(button => {
  button.addEventListener("click", () => {
    const city = button.dataset.city;
    cityInput.value = city;
    searchWeather(city);
  });
});

retryButton.addEventListener("click", () => {
  searchWeather(lastSearchedCity);
});

updateTopDate();
searchWeather("Chennai");
