module.exports={
  "brand": "Rowpair",
  "title": "Compare two lists",
  "tag": "Spreadsheet tools / Reconciliation",
  "intro": "Find missing items and extra copies, even when a value appears in both lists. See the exact source rows to check.",
  "theme": "116753 e0f4eb f3f7f6 172f2c",
  "art": "<path d=\"M1 3h13v7H1zm17 0h13v7H18zM1 13h13v7H1zm17 0h13v7H18zM1 23h13v7H1z\"/><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" d=\"M18 26l4 4 8-9\"/>",
  "fields": "<div class=\"row \"><div><label for=\"left\">List A</label><textarea spellcheck=\"false\" id=\"left\" rows=\"7\">Paper\nInk\nInk\nTape\nClip</textarea></div><div><label for=\"right\">List B</label><textarea spellcheck=\"false\" id=\"right\" rows=\"7\">ink\nPaper\nTape\nTape\nPen</textarea></div></div>\n<p class=\"hint\">One item per line. Blank rows count toward line numbers but are not compared.</p>\n<div class=\"row \"><div><label for=\"a\">A starts at row</label><input id=\"a\" inputmode=\"numeric\" value=\"1\"></div><div><label for=\"b\">B starts at row</label><input id=\"b\" inputmode=\"numeric\" value=\"1\"></div></div>\n<label><input id=\"ignore\" type=\"checkbox\" checked>Ignore case</label><label><input id=\"trim\" type=\"checkbox\" checked>Trim outer spaces</label>",
  "button": "Compare rows",
  "result": "Unmatched rows",
  "notes": [
    [
      "How do duplicates match?",
      "Each occurrence in A pairs with the earliest unused match in B. If A has three copies and B has one, you will see the last two rows from A. Order does not need to match."
    ],
    [
      "Working from a spreadsheet?",
      "Paste a single column from each sheet. If the data begins at A7, set the starting row to 7. Each side supports up to 20,000 lines. The text download includes every unmatched row."
    ]
  ]
}
