# Gulf Weather Dashboard

Weather for Oman, the UAE and the Gulf that puts heat and sun first. Pick a city (Muscat, Sohar, Salalah, Sur, Nizwa, Dubai, Abu Dhabi, Sharjah, Riyadh, Jeddah, Doha, Kuwait City, Manama, plus Kochi and Kozhikode) or use your location.

**Live demo:** https://itsmefaijas.github.io/weather-gulf-dashboard/

## Features

- Now: temperature, feels like, humidity, wind and today's UV level
- Heat warning in four levels from the "feels like" temperature, with plain advice
- The cooler, low-UV daylight hours left today, for deliveries, site work or a walk
- Next 24 hours (temperature, UV, chance of rain) and a 7-day forecast
- °C or °F; your city and units are remembered
- Works offline with the last forecast you loaded
- No API key and no sign-up: data comes from the free [Open-Meteo](https://open-meteo.com/) forecast API, straight from your browser

## How it works

`weather.js` builds the Open-Meteo request (`current`, `hourly` and `daily` fields with `timezone=auto`), turns the response into a simple object, and maps WMO weather codes to text and icons. The tests use a saved sample response, so they run without internet.

## Run locally

Open `index.html`. Tests: `node --test`.

## Credits and license

Weather data by Open-Meteo.com, under CC BY 4.0. Code: MIT © Faijas Thacharakkal
