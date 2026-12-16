import { expect, it } from "vitest";

import { hazardName, quakePlace } from "../src/lib/lang";

it("shows hazards in English without touching the Indonesian ones", () => {
  expect(hazardName("Gempa M3,8", "id")).toBe("Gempa M3,8");
  expect(hazardName("Gempa M3,8: Pusat gempa", "en")).toBe("Earthquake M3.8: Pusat gempa");
  expect(hazardName("Kekeringan (peringatan hijau)", "en")).toBe("Drought (green alert)");
  expect(quakePlace("Pusat gempa berada di laut 33 km utara Ruteng Manggarai NTT", "en")).toBe("epicentre at sea, 33 km north of Ruteng Manggarai NTT");
  expect(quakePlace("49 km BaratDaya PARIAMAN-SUMBAR", "en")).toBe("49 km southwest of PARIAMAN-SUMBAR");
});
