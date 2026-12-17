module.exports={
  "brand": "Listenline",
  "title": "Audiobook speed calculator",
  "tag": "Listening planner / Borrowed books",
  "intro": "Find the daily listening time you need before your loan expires. Compare speeds against the time you actually have.",
  "theme": "5741a1 edeaff f7f6fc 262141",
  "art": "<path d=\"M2 22V15a14 14 0 0128 0v7h-4v-7a10 10 0 00-20 0v7z\"/><rect x=\"2\" y=\"16\" width=\"8\" height=\"13\" rx=\"4\"/><rect x=\"22\" y=\"16\" width=\"8\" height=\"13\" rx=\"4\"/>",
  "fields": "<div class=\"row \"><div><label for=\"hr\">Hours left at 1×</label><input id=\"hr\" inputmode=\"numeric\" value=\"11\"></div><div><label for=\"min\">Minutes left</label><input id=\"min\" inputmode=\"numeric\" value=\"30\"></div></div>\n<div class=\"row \"><div><label for=\"speed\">Playback speed</label><input id=\"speed\" inputmode=\"decimal\" value=\"1.5\"></div><div><label for=\"days\">Listening days</label><input id=\"days\" inputmode=\"numeric\" value=\"7\"></div></div>\n<div><label for=\"budget\">Minutes available each day</label><input id=\"budget\" inputmode=\"numeric\" value=\"60\"></div>\n<p class=\"hint\">Count only days you can listen before the exact return time. Leave out any days you plan to skip.</p>",
  "button": "Plan my listening",
  "result": "Your daily target",
  "notes": [
    [
      "Is the player already showing adjusted time?",
      "Use the remaining duration at normal speed. If your player changes the time remaining when you adjust speed, switch back to 1× first."
    ],
    [
      "How much time should I set aside?",
      "Divide remaining minutes by playback speed and available days. Daily targets round up to the next minute. Breaks and rewinds take extra time."
    ]
  ]
}
