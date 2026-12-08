// Pre-built multi-stroke vector sequences mapped into the 720x450 Scribble canvas

function strokeRect(x, y, w, h, color, size) {
  return [
    { x0: x, y0: y, x1: x + w, y1: y, color, size, isEraser: false },
    { x0: x + w, y0: y, x1: x + w, y1: y + h, color, size, isEraser: false },
    { x0: x + w, y0: y + h, x1: x, y1: y + h, color, size, isEraser: false },
    { x0: x, y0: y + h, x1: x, y1: y, color, size, isEraser: false },
  ];
}

function strokeCircle(cx, cy, rx, ry, steps, color, size) {
  const out = [];
  for (let i = 0; i < steps; i++) {
    const a0 = (i / steps) * Math.PI * 2;
    const a1 = ((i + 1) / steps) * Math.PI * 2;
    out.push({
      x0: Math.round(cx + Math.cos(a0) * rx),
      y0: Math.round(cy + Math.sin(a0) * ry),
      x1: Math.round(cx + Math.cos(a1) * rx),
      y1: Math.round(cy + Math.sin(a1) * ry),
      color,
      size,
      isEraser: false,
    });
  }
  return out;
}

function strokePolyline(pts, color, size) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    out.push({
      x0: pts[i][0],
      y0: pts[i][1],
      x1: pts[i + 1][0],
      y1: pts[i + 1][1],
      color,
      size,
      isEraser: false,
    });
  }
  return out;
}

const BOT_STROKE_LIBRARY = {
  HOUSE: [
    ...strokeRect(240, 210, 240, 170, "#1E1E24", 8),
    ...strokePolyline([[220, 210], [360, 100], [500, 210]], "#FF6B6B", 10),
    ...strokeRect(328, 285, 64, 95, "#118AB2", 7),
    ...strokeRect(262, 238, 48, 48, "#FFD166", 6),
    ...strokeRect(410, 238, 48, 48, "#FFD166", 6),
    ...strokePolyline([[428, 154], [428, 112], [456, 112], [456, 176]], "#1E1E24", 7),
  ],
  SUN: [
    ...strokeCircle(360, 225, 76, 76, 18, "#FFD166", 12),
    ...strokePolyline([[360, 115], [360, 75]], "#F97316", 9),
    ...strokePolyline([[360, 335], [360, 375]], "#F97316", 9),
    ...strokePolyline([[250, 225], [210, 225]], "#F97316", 9),
    ...strokePolyline([[470, 225], [510, 225]], "#F97316", 9),
    ...strokePolyline([[282, 147], [254, 119]], "#FF6B6B", 8),
    ...strokePolyline([[438, 147], [466, 119]], "#FF6B6B", 8),
    ...strokePolyline([[282, 303], [254, 331]], "#FF6B6B", 8),
    ...strokePolyline([[438, 303], [466, 331]], "#FF6B6B", 8),
  ],
  CAT: [
    ...strokeCircle(360, 235, 86, 74, 18, "#1E1E24", 8),
    ...strokePolyline([[290, 182], [272, 108], [330, 165]], "#FF6B6B", 8),
    ...strokePolyline([[430, 182], [448, 108], [390, 165]], "#FF6B6B", 8),
    ...strokeCircle(328, 220, 10, 10, 8, "#1E1E24", 6),
    ...strokeCircle(392, 220, 10, 10, 8, "#1E1E24", 6),
    ...strokePolyline([[352, 244], [368, 244], [360, 255], [352, 244]], "#FF6B6B", 6),
    ...strokePolyline([[240, 232], [298, 240]], "#1E1E24", 5),
    ...strokePolyline([[240, 258], [298, 254]], "#1E1E24", 5),
    ...strokePolyline([[480, 232], [422, 240]], "#1E1E24", 5),
    ...strokePolyline([[480, 258], [422, 254]], "#1E1E24", 5),
    ...strokePolyline([[442, 290], [520, 315], [545, 258]], "#1E1E24", 8),
  ],
  TREE: [
    ...strokeRect(334, 248, 52, 142, "#1E1E24", 9),
    ...strokeCircle(360, 170, 96, 82, 16, "#16A34A", 12),
    ...strokeCircle(295, 200, 60, 52, 12, "#06D6A0", 10),
    ...strokeCircle(425, 200, 60, 52, 12, "#06D6A0", 10),
    ...strokeCircle(335, 165, 10, 10, 6, "#FF6B6B", 8),
    ...strokeCircle(395, 195, 10, 10, 6, "#FF6B6B", 8),
  ],
  CAR: [
    ...strokePolyline([[175, 295], [175, 235], [245, 235], [290, 170], [440, 170], [490, 235], [555, 235], [555, 295], [175, 295]], "#118AB2", 9),
    ...strokePolyline([[265, 232], [300, 182], [360, 182], [360, 232]], "#1E1E24", 6),
    ...strokePolyline([[372, 182], [430, 182], [472, 232], [372, 232]], "#1E1E24", 6),
    ...strokeCircle(255, 305, 36, 36, 12, "#1E1E24", 9),
    ...strokeCircle(475, 305, 36, 36, 12, "#1E1E24", 9),
    ...strokeCircle(542, 255, 10, 10, 6, "#FFD166", 7),
  ],
  PIZZA: [
    ...strokePolyline([[235, 125], [485, 125], [360, 375], [235, 125]], "#FFD166", 10),
    ...strokePolyline([[235, 125], [360, 108], [485, 125]], "#F97316", 14),
    ...strokeCircle(335, 185, 18, 18, 10, "#FF6B6B", 8),
    ...strokeCircle(395, 200, 16, 16, 10, "#FF6B6B", 8),
    ...strokeCircle(358, 272, 17, 17, 10, "#FF6B6B", 8),
  ],
  ROCKET: [
    ...strokePolyline([[320, 315], [320, 155], [360, 82], [400, 155], [400, 315], [320, 315]], "#1E1E24", 9),
    ...strokePolyline([[320, 260], [272, 330], [320, 315]], "#FF6B6B", 8),
    ...strokePolyline([[400, 260], [448, 330], [400, 315]], "#FF6B6B", 8),
    ...strokeCircle(360, 200, 24, 24, 12, "#118AB2", 8),
    ...strokePolyline([[336, 322], [350, 378], [362, 342], [374, 384], [388, 322]], "#F97316", 10),
  ],
  FISH: [
    ...strokeCircle(330, 225, 108, 66, 18, "#118AB2", 9),
    ...strokePolyline([[436, 225], [516, 165], [516, 285], [436, 225]], "#06D6A0", 9),
    ...strokePolyline([[310, 160], [348, 118], [375, 164]], "#06D6A0", 7),
    ...strokeCircle(266, 212, 10, 10, 8, "#1E1E24", 6),
    ...strokePolyline([[235, 242], [268, 250]], "#1E1E24", 6),
    ...strokeCircle(198, 172, 10, 10, 8, "#118AB2", 5),
    ...strokeCircle(175, 134, 14, 14, 8, "#118AB2", 5),
  ],
  SAILBOAT: [
    ...strokePolyline([[210, 295], [510, 295], [472, 355], [248, 355], [210, 295]], "#1E1E24", 9),
    ...strokePolyline([[355, 295], [355, 95]], "#1E1E24", 8),
    ...strokePolyline([[355, 108], [475, 268], [355, 268]], "#FF6B6B", 8),
    ...strokePolyline([[348, 130], [250, 268], [348, 268]], "#FFD166", 8),
    ...strokePolyline([[175, 378], [245, 362], [315, 382], [385, 362], [455, 382], [530, 365]], "#118AB2", 7),
  ],
  CROWN: [
    ...strokePolyline([[215, 310], [190, 165], [280, 232], [360, 135], [440, 232], [530, 165], [505, 310], [215, 310]], "#FFD166", 11),
    ...strokeRect(215, 310, 290, 42, "#1E1E24", 8),
    ...strokeCircle(280, 331, 9, 9, 8, "#FF6B6B", 7),
    ...strokeCircle(360, 331, 10, 10, 8, "#06D6A0", 7),
    ...strokeCircle(440, 331, 9, 9, 8, "#118AB2", 7),
  ],
  SUNFLOWER: [
    ...strokePolyline([[360, 235], [360, 405]], "#16A34A", 10),
    ...strokePolyline([[360, 345], [420, 305], [385, 360]], "#06D6A0", 8),
    ...strokeCircle(360, 175, 36, 36, 12, "#1E1E24", 9),
    ...strokeCircle(360, 118, 20, 20, 8, "#FFD166", 8),
    ...strokeCircle(414, 152, 20, 20, 8, "#FFD166", 8),
    ...strokeCircle(414, 204, 20, 20, 8, "#FFD166", 8),
    ...strokeCircle(360, 232, 20, 20, 8, "#FFD166", 8),
    ...strokeCircle(306, 204, 20, 20, 8, "#FFD166", 8),
    ...strokeCircle(306, 152, 20, 20, 8, "#FFD166", 8),
  ],
  GUITAR: [
    ...strokeCircle(360, 318, 66, 56, 14, "#F97316", 9),
    ...strokeCircle(360, 240, 48, 42, 12, "#F97316", 9),
    ...strokeCircle(360, 265, 22, 22, 10, "#1E1E24", 7),
    ...strokePolyline([[352, 198], [352, 72], [368, 72], [368, 198]], "#1E1E24", 7),
    ...strokeRect(342, 50, 36, 28, "#FFD166", 6),
  ],
  APPLE: [
    ...strokeCircle(334, 245, 76, 88, 16, "#FF6B6B", 10),
    ...strokeCircle(386, 245, 76, 88, 16, "#FF6B6B", 10),
    ...strokePolyline([[360, 155], [368, 105]], "#1E1E24", 9),
    ...strokePolyline([[366, 126], [422, 102], [404, 148], [366, 126]], "#16A34A", 8),
  ],
  UMBRELLA: [
    ...strokePolyline([[200, 230], [230, 155], [295, 115], [360, 105], [425, 115], [490, 155], [520, 230], [200, 230]], "#7C3AED", 10),
    ...strokePolyline([[360, 105], [360, 345], [342, 372], [316, 355]], "#1E1E24", 9),
    ...strokePolyline([[360, 86], [360, 105]], "#1E1E24", 8),
  ],
  CLOCK: [
    ...strokeCircle(360, 225, 118, 118, 22, "#1E1E24", 10),
    ...strokeCircle(360, 225, 10, 10, 8, "#FF6B6B", 8),
    ...strokePolyline([[360, 225], [360, 145]], "#1E1E24", 9),
    ...strokePolyline([[360, 225], [425, 248]], "#118AB2", 8),
    ...strokePolyline([[360, 115], [360, 130]], "#1E1E24", 6),
    ...strokePolyline([[360, 320], [360, 335]], "#1E1E24", 6),
    ...strokePolyline([[250, 225], [265, 225]], "#1E1E24", 6),
    ...strokePolyline([[455, 225], [470, 225]], "#1E1E24", 6),
  ],
  SNOWMAN: [
    ...strokeCircle(360, 330, 68, 60, 14, "#118AB2", 8),
    ...strokeCircle(360, 232, 50, 44, 12, "#118AB2", 8),
    ...strokeCircle(360, 152, 36, 34, 12, "#118AB2", 8),
    ...strokeRect(328, 92, 64, 30, "#1E1E24", 7),
    ...strokePolyline([[308, 122], [412, 122]], "#1E1E24", 9),
    ...strokePolyline([[360, 156], [404, 162], [360, 168]], "#F97316", 6),
    ...strokePolyline([[310, 228], [248, 195]], "#1E1E24", 6),
    ...strokePolyline([[410, 228], [472, 195]], "#1E1E24", 6),
  ],
  CASTLE: [
    ...strokeRect(215, 200, 290, 165, "#1E1E24", 8),
    ...strokeRect(185, 145, 58, 220, "#1E1E24", 8),
    ...strokeRect(477, 145, 58, 220, "#1E1E24", 8),
    ...strokePolyline([[175, 145], [214, 92], [253, 145]], "#FF6B6B", 8),
    ...strokePolyline([[467, 145], [506, 92], [545, 145]], "#FF6B6B", 8),
    ...strokeRect(326, 275, 68, 90, "#FFD166", 7),
    ...strokePolyline([[285, 200], [285, 178], [320, 178], [320, 200], [360, 200], [360, 178], [395, 178], [395, 200]], "#1E1E24", 7),
  ],
  MOUNTAIN: [
    ...strokePolyline([[130, 365], [265, 145], [405, 365]], "#1E1E24", 10),
    ...strokePolyline([[310, 365], [465, 118], [595, 365]], "#1E1E24", 10),
    ...strokePolyline([[226, 208], [265, 192], [304, 208]], "#118AB2", 7),
    ...strokePolyline([[420, 192], [465, 174], [510, 192]], "#118AB2", 7),
    ...strokeCircle(190, 128, 36, 36, 12, "#FFD166", 8),
  ],
  BALLOON: [
    ...strokeCircle(360, 175, 76, 94, 18, "#FF6B6B", 10),
    ...strokePolyline([[348, 270], [372, 270], [360, 258], [348, 270]], "#FF6B6B", 7),
    ...strokePolyline([[360, 274], [345, 315], [378, 355], [352, 405]], "#1E1E24", 6),
  ],
  VOLCANO: [
    ...strokePolyline([[170, 365], [305, 175], [415, 175], [550, 365], [170, 365]], "#1E1E24", 10),
    ...strokePolyline([[332, 175], [318, 265]], "#FF6B6B", 9),
    ...strokePolyline([[362, 175], [372, 295]], "#F97316", 9),
    ...strokePolyline([[388, 175], [418, 255]], "#FF6B6B", 9),
    ...strokeCircle(355, 118, 34, 22, 10, "#1E1E24", 6),
    ...strokeCircle(382, 82, 24, 18, 8, "#1E1E24", 6),
  ],
};

export const BOT_DRAWABLE_WORDS = Object.keys(BOT_STROKE_LIBRARY);

/**
 * Returns a full vector stroke list for any word in BOT_DRAWABLE_WORDS.
 * Falls back to a clean playful mystery sketch if an unlisted word is passed.
 */
export function getScribbleBotStrokes(word) {
  const upper = String(word ?? "").trim().toUpperCase();
  if (BOT_STROKE_LIBRARY[upper]) {
    return BOT_STROKE_LIBRARY[upper];
  }
  return BOT_STROKE_LIBRARY.HOUSE;
}
