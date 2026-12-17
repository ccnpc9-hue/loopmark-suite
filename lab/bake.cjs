module.exports={
  "brand": "Crumbscale",
  "title": "Cake pan converter",
  "tag": "Recipe scaling / Layer cakes",
  "intro": "Switch pan shapes, sizes and units while keeping the same batter depth. Scale your ingredients and divide the batch by pan.",
  "theme": "993e4d fce6e3 fff8f2 492831",
  "art": "<path d=\"M1 16L23 3l8 13zM1 19h30v4H1zm0 7h30v4H1z\"/>",
  "fields": "<div class=\"row three\"><div><label for=\"0shape\">Recipe pans</label><select id=\"0shape\"><option>Round</option><option>Rectangle</option></select></div><div><label for=\"0n\">Quantity</label><input id=\"0n\" inputmode=\"numeric\" value=\"2\"></div><div><label for=\"0unit\">Unit</label><select id=\"0unit\"><option>in</option><option>cm</option></select></div></div>\n<div class=\"row \"><div><label for=\"0width\">Diameter or length</label><input id=\"0width\" inputmode=\"decimal\" value=\"8\"></div><div><label for=\"0side\">Width if rectangular</label><input id=\"0side\" inputmode=\"decimal\" value=\"8\"></div></div>\n<div class=\"row three\"><div><label for=\"1shape\">New pans</label><select id=\"1shape\"><option>Round</option><option>Rectangle</option></select></div><div><label for=\"1n\">Quantity</label><input id=\"1n\" inputmode=\"numeric\" value=\"1\"></div><div><label for=\"1unit\">Unit</label><select id=\"1unit\"><option>in</option><option>cm</option></select></div></div>\n<div class=\"row \"><div><label for=\"1width\">Diameter or length</label><input id=\"1width\" inputmode=\"decimal\" value=\"10\"></div><div><label for=\"1side\">Width if rectangular</label><input id=\"1side\" inputmode=\"decimal\" value=\"8\"></div></div>\n<div><label for=\"ingredients\">Original ingredients · optional</label><textarea spellcheck=\"false\" id=\"ingredients\" rows=\"4\">240 g flour\n180 g sugar\n3 eggs\n120 ml milk</textarea></div>\n<p class=\"hint\">One amount first per line. Use decimals, e.g. 1.5 cups flour.</p>\n<div><label for=\"batter\">Original total batter weight in grams (optional)</label><input id=\"batter\" inputmode=\"decimal\" value=\"960\"></div>",
  "button": "Scale recipe",
  "result": "Scaled recipe",
  "notes": [
    [
      "What does the multiplier mean?",
      "The multiplier is the combined base area of the new pans divided by that of the recipe pans. For two 8-inch rounds to one 10-inch round, use 100 ÷ 128 of the recipe."
    ],
    [
      "What about fractional eggs?",
      "Beat the eggs and weigh the amount you need. Measure pans across the inside base. This estimate assumes straight sides and enough pan height. It does not calculate baking time."
    ]
  ]
}
