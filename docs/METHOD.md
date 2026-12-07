# 계산 방법 / Calculation method

## 1. 계수 출처

- 한국환경산업기술원 「환경성적표지 평가계수」(2021. 8. 2. 제정), 탄소발자국 열(kg CO₂ eq.)
- 공공데이터포털 15120968, 원본: https://api.ecosq.or.kr/open-api/rest/downloadEvlCffcntFile.do
- 적용 계수 24개: `data/keiti_factors_used.csv` (대분류·구분·항목·단위·값)

## 2. 기준 시나리오

분리배출 없이 종량제 봉투로 배출됐을 때의 처리 방법. 소각(기본값) 또는 매립 중 선택. 품목마다 해당 소재의 소각·매립 계수를 적용.

## 3. 폐기물

| 품목 | 재활용 | 소각 | 매립 |
|---|---|---|---|
| 혼합 플라스틱 | 혼합폐플라스틱 재활용 | 혼합폐플라스틱 소각 | 혼합폐플라스틱 매립 |
| 캔·비철금속 | 폐비철금속 재활용 | 폐금속 소각 | 폐금속 매립 |
| 종이 | 폐지 재활용 | 폐지 소각 | 폐지 매립 |
| 골판지 | 폐골판지 재활용 | 폐지 소각 ※ | 폐지 매립 ※ |
| 유리병 | 폐유리 재활용 | 폐유리 소각 | 폐유리 매립 |
| 음식물 | 음식물류폐기물 재활용 | 유기성폐기물 소각 | 유기성 폐기물 매립 |
| 일반(혼합) 쓰레기 | 해당 없음 | 생활폐기물 소각 | 생활폐기물 위생매립 |

※ 평가계수 표에 골판지 소각·매립 항목이 없어 폐지 계수 적용.

- 배출 = 무게(kg) × 실제 처리 계수
- 저감 = 무게 × (기준 시나리오 계수 − 실제 처리 계수)
- 재활용으로 대체되는 신재 생산은 빼지 않음(보수적 산정). 따라서 기준 시나리오가 매립이면 일부 품목의 저감이 음수로 나올 수 있으며, 계산기는 그대로 표시함.

## 4. 일회용품 대체

- 회피 배출 = 개수 × 실측 개당 무게(kg) × (소재 생산 계수 + 기준 시나리오의 혼합폐플라스틱 처리 계수)
- 소재 생산 계수: PET = 폴리에틸렌 테레프탈레이트, PP = 폴리프로필렌, PS = 폴리스티렌
- 세척 배출 = 세척 전력(kWh) × 전기 + 세척 용수(m³) × 하수 처리
- 순 저감 = 회피 배출 − 세척 배출
- 개당 무게는 실제 제품을 계량한 값만 입력. 기본값을 두지 않음.
- 종이컵은 평가계수 표에 해당 소재 계수가 없어 제외.

## 5. 에너지·운송

- 행사 전력 = kWh × 전기
- 폐기물 운송 = 측정 폐기물 전체(ton) × 처리시설까지 거리(km) × 트럭(ton·km)
- 발전기 연료는 아직 미포함

## 6. 합계

- 총 배출량 = 폐기물 처리(실제) + 세척 + 행사 전력 + 폐기물 운송
- 저감량 = 폐기물 저감 + 일회용품 순 저감
- 관객 1인당 = 각 값 ÷ 관객 수

---

## English summary

- **Factors**: KEITI Environmental Declaration evaluation factors (2021-08-02), carbon footprint column, dataset 15120968. 24 factors, extracted by `tools/extract_factors.py`.
- **Baseline**: what would have happened to the same weight without on-site sorting (incineration by default, or landfill), using the material-specific factor.
- **Waste**: emissions = kg × actual-route factor; reduction = kg × (baseline factor − actual factor). No credit for avoided virgin material. Cardboard uses waste-paper rows for incineration and landfill because the table has none of its own.
- **Single-use replaced**: count × measured unit weight × (material production + baseline plastic disposal) − (washing kWh × electricity + washing m³ × sewage treatment). Unit weights must be measured; there are no defaults. Paper cups are excluded.
- **Energy and hauling**: kWh × electricity; total waste tonnes × km × truck ton·km. Generator fuel not yet included.
