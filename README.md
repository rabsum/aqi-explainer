# aqi-explainer

Timely problem-solver: explain Air Quality Index readings and what actions to take.

## Live demo

After publishing, the site is served from GitHub Pages (GitHub Actions source).

## Development

```bash
test -f index.html && grep -qi '<title>' index.html && for f in *.js; do node --check "$f" || exit 1; done
```

The starter scaffold has been replaced with a functional AQI calculator that:

* Reads six pollutant inputs (PM2.5, PM10, NO2, O3, CO, SO2)
* Computes sub‑indices using the CPCB breakpoint tables
* Shows the overall AQI category, health advice, primary pollutant and a sub‑index chart
* Handles loading states and basic error feedback

## License

MIT