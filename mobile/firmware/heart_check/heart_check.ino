// Heart sensor check for the CAPartner cap (MAX30102 on SDA P21, SCL P22).
// Shows the sensor's live values, so you can see why no heart rate is sent.
// Upload it, open Tools > Serial Monitor at 115200 baud, then hold a fingertip
// still on the sensor (light pressure) for 20 seconds.
//
// How to read it (the cap firmware needs IR above 50000 to count beats):
//   IR stays low, RED goes high with a finger -> the board's two LEDs are
//                                 swapped; tell Claude, the firmware can use RED.
//   IR and RED both stay low   -> the sensor is not touching the skin, or the
//                                 LEDs are not lighting (look for a faint red glow).
//   IR is high, but no "BEAT"  -> hold still with lighter pressure; beats need
//                                 a calm signal.
//   "BEAT" lines with a BPM    -> the sensor works; the problem is elsewhere.
// When finished, upload capartner_cap again.

#include <Wire.h>
#include <MAX30105.h>
#include <heartRate.h>

MAX30105 sensor;
unsigned long lastBeatMs = 0;
unsigned long lastPrintMs = 0;

void setup() {
  Serial.begin(115200);
  delay(500);
  Wire.begin(21, 22);
  Wire.setClock(100000);
  if (!sensor.begin(Wire, I2C_SPEED_STANDARD)) {
    Serial.println("MAX30102 NOT FOUND. Check VIN to 5V, SDA to P21, SCL to P22.");
    while (true) delay(1000);
  }
  sensor.setup();  // the same settings as the cap firmware
  sensor.setPulseAmplitudeRed(0x0A);
  sensor.setPulseAmplitudeGreen(0);
  Serial.println("MAX30102 found. Hold a fingertip still on it.");
  Serial.printf("Part ID: 0x%02X (0x15 = MAX30102/MAX30105)\n", sensor.readPartID());
}

void loop() {
  long ir = sensor.getIR();
  long red = sensor.getRed();

  if (ir >= 50000 && checkForBeat(ir)) {
    unsigned long now = millis();
    float bpm = 60000.0 / (now - lastBeatMs);
    lastBeatMs = now;
    Serial.printf("BEAT  %.0f BPM\n", bpm);
  }

  if (millis() - lastPrintMs >= 500) {
    lastPrintMs = millis();
    Serial.printf("IR %7ld   RED %7ld   %s\n", ir, red,
                  ir >= 50000 ? "on skin" : "IR too low: firmware sees no skin");
  }
}
