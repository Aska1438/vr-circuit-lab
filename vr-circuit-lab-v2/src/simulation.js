/**
 * Цахилгаан хэлхээний тооцоолол ба симуляцийн логик
 * Удирдамжийн Алхам 8, 9, 10, 11 болон Нэмэлт даалгаврууд
 */

export const resistorValue = 10; // Ω
export const lampResistance = 20; // Ω
export const minVoltage = 0;
export const maxVoltage = 12;
export const voltageStep = 1;

/**
 * Алхам 9: Хүчдэл, гүйдэл, чадал тооцох
 * @param {number} voltage - 0..12 V
 * @param {boolean} switchOn - true (ON) / false (OFF)
 * @param {boolean} faultMode - Хэвийн бус төлөв (богино холболт/хэт ачаалал: R_нийт = 5Ω)
 */
export function calculateCircuit(voltage, switchOn, faultMode = false) {
  const R = resistorValue;
  const Rlamp = lampResistance;

  if (!switchOn || voltage <= 0) {
    return {
      current: 0,
      power: 0,
      brightness: 0,
      lampStatus: "Унтарсан",
      isAbnormal: false
    };
  }

  // Хэвийн үед R_нийт = 10 + 20 = 30 Ω, хэвийн бус үед 5 Ω (хэт гүйдэл)
  const totalResistance = faultMode ? 5 : R + Rlamp;
  const current = voltage / totalResistance;
  const power = current * current * Rlamp;
  const brightness = Math.min(power / 3.2, 1);

  // Хэвийн дээд гүйдэл 12V / 30Ω = 0.40 A. 0.45 A-аас давбал хэвийн бус анхааруулга
  const isAbnormal = faultMode || current > 0.45;

  let lampStatus = "Унтарсан";
  if (isAbnormal) {
    lampStatus = "Хэт ачаалал!";
  } else if (power > 0 && power <= 0.3) {
    lampStatus = "Бүдэг";
  } else if (power <= 1.0) {
    lampStatus = "Дунд";
  } else if (power <= 2.2) {
    lampStatus = "Тод";
  } else {
    lampStatus = "Маш тод";
  }

  return {
    current,
    power,
    brightness,
    lampStatus,
    isAbnormal
  };
}
