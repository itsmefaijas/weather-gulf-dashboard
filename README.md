# Gulf Weather Dashboard

Weather for Oman, the UAE and the Gulf that puts heat and sun first. Pick one of 22 cities (Muscat, Sohar, Salalah, Sur, Nizwa, Ibri, Duqm, Khasab, Dubai, Abu Dhabi, Sharjah, Al Ain, Fujairah, Ras Al Khaimah, Riyadh, Jeddah, Dammam, Doha, Kuwait City, Manama, plus Kochi and Kozhikode), search for any town, or use your location.

**Live demo:** https://itsmefaijas.github.io/weather-gulf-dashboard/

## Features

- Now: temperature, feels like, humidity, dew point and today's UV level
- Heat warning in four levels from the "feels like" temperature, with plain advice
- Air quality (US AQI, PM2.5) and desert dust, with the dustiest level in the next 24 hours
- Sea temperature and wave height for places on the coast
- Wind speed, direction, gusts and pressure; sunrise, sunset and hours of daylight
- The cooler, low-UV daylight hours left today, and when rain is next likely
- A chart of temperature and feels like for the next 24 hours, hour by hour cards and a 7-day forecast
- Outdoor work planner: set the highest "feels like" and UV you accept and how long you need, and get the windows over the next days
- Search any town, save your places (star), and compare them side by side in one request
- Share a short summary on WhatsApp or copy it
- °C or °F; your place, units and planner settings are remembered; refreshes every 30 minutes
- Works offline with the last forecasts you loaded
- No API key and no sign-up: data comes from the free [Open-Meteo](https://open-meteo.com/) forecast API, straight from your browser

## How it works

`weather.js` builds the Open-Meteo requests (forecast, air quality, marine and place search, all free and without a key), turns the responses into simple objects, maps WMO weather codes to text and icons, finds planner windows and draws the chart as SVG. The tests use saved sample responses, so they run without internet.

## Run locally

Open `index.html`. Tests: `node --test`.

## Credits and license

Weather, air quality, marine and place data by Open-Meteo.com, under CC BY 4.0. Code: MIT © Faijas · AutoTechServe
