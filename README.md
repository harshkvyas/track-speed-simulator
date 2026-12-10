# Track Speed Simulator

Compare estimated flying laps at Monza, Silverstone, and Suzuka with the same adjustable vehicle assumptions. The browser displays an estimated time, peak and average speed, a speed-colored circuit map, and a speed profile along the lap.

[Try the live demo](https://harshkapilvyas-portfolio.vercel.app/engineering/track-speed-simulator/index.html)

## Run locally

```sh
python3 -m http.server 8000 --directory site
```

Open [localhost:8000](http://localhost:8000). The simulator is static and runs in your browser.

```sh
node --test model.test.mjs
```

## How the lap is calculated

The app projects and resamples the circuit centerline at roughly 10-meter intervals. It estimates curvature from the circle through three local points. Lateral grip caps speed at each sample using v² × curvature ≤ grip × g. A forward pass limits acceleration and a backward pass leaves enough distance to brake before the next slow point. Each segment contributes its length divided by the mean of its endpoint speeds to the lap time.

The model uses a flat centerline, fixed grip, fixed longitudinal limits, and a configured top speed. It omits gradient, banking, weather, combined tire loads, gearing, aerodynamic forces and an optimized racing line. Use the results to compare scenarios.

## Circuit data

The three GeoJSON traces come from [Tomislav Bacinger’s f1-circuits](https://github.com/bacinger/f1-circuits/tree/fda4a2f74728fa033c81ba8d3b628966a4a095d2) at that pinned revision. The upstream [MIT notice](site/data/LICENSE.md) is included.
