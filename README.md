# Atmos — Weather Dashboard (Thiranex Task 4)

A responsive real-time weather dashboard built with HTML, CSS, and vanilla JavaScript.

## Features

- Search for a city anywhere in the world.
- Uses the Fetch API with `async`/`await`.
- Uses Open-Meteo Geocoding to turn a city name into coordinates.
- Uses Open-Meteo Forecast API for current, hourly, and five-day weather.
- Displays temperature, feels-like temperature, humidity, wind speed/direction, precipitation, and UV index.
- Handles unknown cities, HTTP errors, network failures, and cancelled searches.
- Shows loading feedback and popular-city shortcuts.
- Responsive layout for mobile and desktop.
- No API key required for Open-Meteo's free non-commercial access.

## Files

- `index.html` — page structure
- `style.css` — responsive visual design
- `script.js` — API requests, JSON processing, rendering, and error handling

## Run locally

Open the project folder in VS Code and use the Live Server extension, or serve the folder with any local static web server. You can also open `index.html` directly in a modern browser, but a local server is recommended.

## Deploy with GitHub Pages

1. Create a GitHub repository, for example `thiranex-task-4-weather-dashboard`.
2. Upload `index.html`, `style.css`, `script.js`, and this README to the repository root.
3. Open **Settings → Pages**.
4. Select **Deploy from a branch**, choose `main` and `/(root)`, then save.
5. Wait for deployment and open the Pages URL.

Keep the three source files in the repository root and preserve their exact lowercase filenames.

## API endpoints used

- Geocoding: `https://geocoding-api.open-meteo.com/v1/search`
- Forecast: `https://api.open-meteo.com/v1/forecast`

Weather data is provided by [Open-Meteo](https://open-meteo.com/). Review its terms and attribution requirements before using this project commercially.
