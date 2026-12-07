# HW Carbon Counter

A carbon calculator for live events and festivals in Korea. Organizers enter the waste they weighed on site, the single-use items they replaced with reusables, and the event's electricity use. The counter returns the event's footprint, the reduction against a no-sorting baseline, and a printable report in which every number traces back to a row of Korea's official emission factor table.

행사·페스티벌용 탄소 계산기. 현장에서 계량한 폐기물, 다회용기로 대체한 일회용품, 행사 전력 사용량을 넣으면 총 배출량, 기준 시나리오 대비 저감량, 인쇄용 보고서를 만듦. 모든 수치는 한국환경산업기술원 공식 평가계수 표의 행으로 거슬러 올라갈 수 있음.

## Run it

Open `index.html` in a browser. No install, no server, no network: the page works offline, and inputs stay in the browser's local storage.

`index.html`을 브라우저로 열면 바로 사용. 설치·서버·인터넷 연결 불필요.

## Emission factors

All factors come from KEITI (Korea Environmental Industry & Technology Institute), *환경성적표지 평가계수* (Environmental Declaration evaluation factors), enacted 2021-08-02, carbon footprint column (kg CO₂ eq.). Public data portal dataset 15120968.

- `tools/extract_factors.py` downloads the official file (or reads a local copy) and writes `data/keiti_factors_used.csv` and `src/factors.js`. Factor values are never typed by hand.
- The 24 factors used are listed in `data/keiti_factors_used.csv` and inside the app under "계산 방법과 계수 출처".

```
python tools/extract_factors.py            # download and regenerate
python tools/extract_factors.py file.xls   # use a local copy
```

## Method

See [docs/METHOD.md](docs/METHOD.md). In short:

- **Waste**: reduction = emissions if the same weight followed the baseline (incineration or landfill) − emissions of the actual treatment. Avoided virgin material is not credited, so reductions are conservative.
- **Single-use replaced**: count × measured unit weight × (material production + baseline disposal) − washing electricity and water.
- **Footprint**: actual waste treatment + washing + event electricity + hauling (truck, ton·km).

## Tests

```
npm test
```

The calculation engine (`src/calc.js`) is plain JavaScript with no dependencies and runs both in the browser and in Node. Tests use the built-in `node:test` runner.

## Layout

```
index.html                  the app (UI, report, CSV/JSON export)
src/calc.js                 calculation engine
src/factors.js              generated factor table
data/keiti_factors_used.csv factors used, with their KEITI table path
tools/extract_factors.py    regenerates the two files above from the official source
test/calc.test.js           engine tests
docs/METHOD.md              calculation method (Korean and English)
```

## License

MIT, see [LICENSE](LICENSE). Emission factor values are KEITI public data (dataset 15120968) and keep their original attribution.

## Status

Pre-release, maintained by HW COMPANY (Seoul). Built with Claude Code. Planned next: generator fuel, more waste categories, and a report format aligned with Korean public-sector waste-reduction plan requirements.

준비 중인 기능: 발전기 연료, 폐기물 품목 확대, 공공기관 행사폐기물 감량계획서 양식에 맞춘 보고서.
