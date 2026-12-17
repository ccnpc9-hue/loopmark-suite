module.exports={
  "brand": "Framewise",
  "title": "Picture hanging calculator",
  "tag": "Gallery walls / Single row",
  "intro": "Space different frame widths evenly and get each hook position from the left edge of your wall.",
  "theme": "98502a f8e9d9 faf7f1 372d25",
  "art": "<path fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" d=\"M2 5h11v21H2zM18 9h12v15H18z\"/>",
  "fields": "<div class=\"row \"><div><label for=\"wall\">Wall width</label><input id=\"wall\" inputmode=\"decimal\" value=\"120\"></div><div><label for=\"unit\">Unit</label><select id=\"unit\"><option>in</option><option>cm</option></select></div></div>\n<div><label for=\"widths\">Frame widths · left to right</label><input id=\"widths\" inputmode=\"text\" value=\"18, 24, 16, 20\"></div>\n<p class=\"hint\">Enter up to 16 widths separated by commas. Use decimals for fractions.</p>\n<div><label for=\"hooks\">Hook offsets from each left edge (optional)</label><input id=\"hooks\" inputmode=\"text\" value=\"\"></div>\n<p class=\"hint\">Leave blank for centered hooks. For off-center hooks enter one distance per frame, e.g. 8, 12, 7, 10.</p>\n<div><label for=\"mode\">Spacing</label><select id=\"mode\"><option>Equal gaps including ends</option><option>Fixed end margins</option></select></div>\n<div><label for=\"margin\">Each end margin · fixed mode only</label><input id=\"margin\" inputmode=\"decimal\" value=\"6\"></div>",
  "button": "Map my wall",
  "result": "Hanging plan",
  "notes": [
    [
      "Where do I mark the wall?",
      "Measure every mark from the same left edge to avoid adding rounding errors. The table gives horizontal positions for one hanging point per frame. Height is up to you."
    ],
    [
      "How are the gaps calculated?",
      "For equal spacing, subtract all frame widths from the wall width and divide by the number of frames plus one. Fixed margins leave only the internal gaps to divide."
    ]
  ]
}
