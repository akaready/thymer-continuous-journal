# Continuous Journal

Scroll through your **Thymer Journal** as one continuous page. Finish yesterday’s checklist, compare notes from last week, or start writing under today’s date without leaving the Journal.

<img src="./continuous-journal.png" width="100%" alt="Thymer’s Continuous view showing several days of Blue Hour photography notes and tasks">

## 📦 Install

1. Open **Plugins → Add plugin → Install from URL** in Thymer.
2. Paste `https://github.com/akaready/thymer-continuous-journal` and choose **Load Plugin → Install**.
3. Open your Journal and select **Continuous** next to **Day**.

Choose **Day** to switch back. Your view preference is saved. Check for new versions under **Plugins → Check for updates**.

<details>
<summary>Plugins Manager and manual installation</summary>

In <a href="https://github.com/ahpatel/thymer-plugins-manager">Thymer Plugins Manager</a>, install from the same repository URL to receive update notifications.

For a manual install, create a **global plugin**. Paste <a href="./plugin.json"><code>plugin.json</code></a> into Configuration and <a href="./plugin.js"><code>plugin.js</code></a> into Custom Code. Leave the Journal collection’s built-in code in place.

</details>

## 📖 Reading and writing

Click a line or the space beside it to put the cursor there. You can leave several dates expanded as you move around. Only one day has the editing caret at a time.

While Continuous is active, the window title stays on **Journal** and your workspace name. Recently viewed days and images stay available as you scroll back. Smaller windows keep fewer previews in memory.

Nested outlines start folded in previews. When you leave a day, its preview keeps the sections you had open in the editor. Click the chevron beside a parent line to show or hide its children. Columns follow Thymer’s layout and stack on phones. Long transcripts load in sections as you scroll.

- **Check off a task** directly in a preview. Scheduled tasks update the original task, and the arrow beside one takes you to its source.
- **Follow a link** from a preview, or click a day’s backlink count to open its references in Thymer.
- **Collapse a day** by clicking its title again or pressing **Esc** in the editor. By default, its text, tasks, and images remain visible in preview.
- **Visit a blank date** with the arrow keys. Press **Enter** to reveal the day, then **↓** to start writing. Browsing alone leaves the date unwritten.
- **Open View options** from **…** beside **Continuous** to change date order, writing space, and backlink visibility as you read.
- **Choose a date range** in that same menu. Limit past and future days separately. Pick 7, 14, or 30 days, type a number, or adjust by one day or one week. Zero hides that direction. The range follows today and keeps the day you’re editing open.
- **Write below a day** with one click or tap in the gap under its title or last note, even when the day is collapsed. The cursor lands on the last blank line or starts one new line. Use **Add space below each day** for a larger target.
- **Fold Upcoming** by clicking anywhere on its heading when today’s editor is open. The section appears when Thymer has results to show.

The view uses your existing journal pages. Images load as you scroll nearby. The native editor shows full attachments, live queries, and other interactive blocks.

## ⌨️ Keyboard shortcuts

| Key | Action |
| --- | --- |
| ↑ / ↓ | Move between titles and editable lines. Press ↓ on an expanded date to enter its editor. |
| Enter / Space or ⌘/ (Ctrl+/) | Toggle the selected date or Upcoming. |
| ⌘↑ / ⌘↓ or Ctrl+↑ / Ctrl+↓ | Fold or unfold the selected date or Upcoming. |
| ← / → on a title | Fold or unfold the selected date or Upcoming. |
| Esc while editing | Return to the preview. |
| Ctrl+J (also ⌘J on Mac) | Open today and place the caret in the editor, ready to type. |
| Ctrl+[ / Ctrl+] | Move to the previous or next visible date. |

Opening a date with the keyboard keeps the cursor on its title. Press **↓** to start typing or pasting. From today’s first line, press **↑** to select Upcoming when it’s visible. Press **↑** again for the date title. Month dividers and embedded query results are skipped.

## 🎛️ Make it yours

Open the command palette and choose **Plugin: Continuous Journal**.

| Setting | What it changes |
| --- | --- |
| **Newest first** or **Oldest first** | Puts earlier dates below or above the current day. |
| **Show view menu beside Continuous** | Show or hide the toolbar menu. The same controls are always available in settings. |
| **Limit past days** and **Limit future days** | Both start off. When enabled, the starting values are 14 days before today and 7 days after. |
| **Show empty past days** and **Show empty future days** | Choose independently which gaps appear in the scroll. |
| **Day heading size** | Choose H1, H2, H3, or H4 for full-size date titles. H1 is largest and H2 is the default. Compact dates keep their smaller size. |
| **Custom gap below heading** | Set the space between a full-size date title and its first line. Use a preset (0, 10, or 20px) or enter your own value. |
| **Between days** | Choose no extra separation, a blank line, or a thin divider. This changes the view without adding lines to your entries. |
| **Month markers** | Choose single or double lines, left, center, or right alignment, and a text size in pixels. A month marker replaces the usual separator at a month boundary. |
| **Compact empty days** | Uses smaller titles for unwritten days. On by default. |
| **Compact collapsed days** | Reduce a populated day to just its title when you collapse it. Off by default. |
| **Highlight rows on hover** | Add a background when you hover over a date or preview line. Off by default. |
| **Always show today** | Keep today in the list even when it has no notes. |
| **Show images in previews** | Turn off to show filenames instead. |
| **Show backlinks** | Show day and line backlink counts. On compact days with no notes, the day count sits beside the date. |
| **Show Upcoming on today’s page** | Choose whether to include the section. |
| **Add space below each day** | Enlarge the existing writing area by 25, 50, or 100 pixels or enter a custom height. The normal gap stays clickable when this is off. |
| **Remember scroll position** | Return to your reading position when reopening the same journal page on this device. |

Under **Shortcuts**, change the date bindings or assign keys to **Toggle journal view**, **Toggle Upcoming**, and **Toggle backlinks**. These shortcuts start unassigned. Settings take effect immediately. Use the device controls in the panel header to share settings across devices or return to your shared preferences.

## 🔗 Works with

<a href="https://github.com/akaready/thymer-collection-icons">Collection Icons</a> and <a href="https://github.com/akaready/thymer-collection-colors">Collection Colors</a> can give preview links the same icons and colors as editor links. Use Collection Icons **1.2.10** or later for preview styling. <a href="https://github.com/akaready/thymer-journal-day-shortcuts">Journal Day Shortcuts</a> also works with the Journal toolbar. All three are optional.

## 🛠️ Troubleshooting

If you don’t see the switch, check that the plugin is enabled, then reopen a Journal day. If you report a problem in <a href="https://github.com/akaready/thymer-continuous-journal/issues">GitHub Issues</a>, include your Thymer platform, plugin version, and what you clicked or pressed. Please redact private entries from screenshots.

## 📊 Anonymous Usage Counter

The plugin sends its slug to <a href="https://www.goatcounter.com/">GoatCounter</a> once on installation and once per active day. It does not include journal text, images, dates, or workspace identifiers in those events. See the <a href="https://thymer-plugins.goatcounter.com">public dashboard</a>.

To opt out, enable Do Not Track or run `localStorage.setItem('tps-telemetry-opt-out','1')` in the console.

## 🤍 Support

Continuous Journal is free for <a href="./LICENSE">non-commercial use</a>. If it’s useful, star the repo, share feedback, or <a href="https://buymeacoffee.com/akaready">buy me a coffee</a>.

Made for the Thymer community by <a href="https://akaready.com">@akaready</a>.
