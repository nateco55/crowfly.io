# crowfly.io

Guess the USA town from crow-fly hints. Drop a pin on an illustrated map, get five guesses, and win by landing within **30 miles** of the town border.

## Play locally

```bash
python3 -m http.server 8765
```

Open [http://localhost:8765](http://localhost:8765).

Map tiles load from Esri Physical. City names are drawn from the local label list. State outlines load from US states GeoJSON.

## Current rules

- Brand: **crowfly.io**
- Pixel titles (`Press Start 2P`), background `#006c90`
- Daily towns come from the creator spreadsheet. Scheduled January 2027 dates use Michigan time (`America/Detroit`). Before those dates, Daily draws from the undated towns.
- Unlimited shuffles the same town list. Unlimited stays open during beta until that switch is turned off.
- Hints: clue → population → clue → clue → miles from a major city
- End of round: a movie quote, then the wind blows it away and the score appears
- Past pins show miles-away labels
- Daily streak and average guesses stay on this device, with no login
