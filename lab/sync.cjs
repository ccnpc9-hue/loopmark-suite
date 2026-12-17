module.exports={
  "brand": "Cuecheck",
  "title": "SRT subtitle sync",
  "tag": "Subtitle timing / Drift correction",
  "intro": "Fix subtitles that drift out of sync using two matching lines. Check a third line in the middle before downloading.",
  "theme": "3855ac e9efff f4f6fc 182543",
  "art": "<rect x=\"1\" y=\"5\" width=\"30\" height=\"22\" rx=\"5\"/><path stroke=\"white\" stroke-width=\"2\" d=\"M6 16h8m3 0h9M6 21h20\"/>",
  "fields": "<div><label for=\"srt\">Subtitle text · paste numbered SRT</label><textarea spellcheck=\"false\" id=\"srt\" rows=\"5\">1\n00:00:10,000 --> 00:00:12,000\nReady?\n\n2\n00:05:10,000 --> 00:05:13,000\nTake a look.\n\n3\n00:10:10,000 --> 00:10:11,500\nHere we go.</textarea></div>\n<p class=\"hint\">Match a cue number to the moment its dialogue starts in the video. Use HH:MM:SS.mmm or seconds.</p>\n<div class=\"row \"><div><label for=\"first\">Early cue #</label><input id=\"first\" inputmode=\"numeric\" value=\"1\"></div><div><label for=\"ta\">Actual start</label><input id=\"ta\" inputmode=\"text\" value=\"00:00:11.000\"></div></div>\n<div class=\"row \"><div><label for=\"last\">Late cue #</label><input id=\"last\" inputmode=\"numeric\" value=\"3\"></div><div><label for=\"tb\">Actual start</label><input id=\"tb\" inputmode=\"text\" value=\"00:10:13.000\"></div></div>\n<div class=\"row \"><div><label for=\"mid\">Check cue #</label><input id=\"mid\" inputmode=\"numeric\" value=\"2\"></div><div><label for=\"tc\">Actual start</label><input id=\"tc\" inputmode=\"text\" value=\"00:05:12.000\"></div></div>\n<p class=\"hint\">The middle check is optional. Clear both check fields to skip it.</p>",
  "button": "Preview timing",
  "result": "Timing report",
  "notes": [
    [
      "Why use two cues?",
      "A constant delay moves every subtitle by the same amount. Two anchors also correct gradual changes in speed. Choose cues as far apart as possible."
    ],
    [
      "What if the middle is wrong?",
      "A check more than 250 ms off is flagged for review. A missing scene or ad break can cause a sudden jump. Use matching cuts or fix each section separately. Keep your original file."
    ]
  ]
}
