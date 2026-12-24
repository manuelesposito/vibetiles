=== Vibetiles ===
Contributors: manuelesposito
Tags: style sharing, typography, fonts, dark mode, styles
Requires at least: 6.6
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 0.60.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Design your site on the live page: colours, fonts, sizes, light and dark. Save styles, share them, and paste in styles from other sites.

== Description ==

Vibetiles puts a small button on your site. Press it and a panel opens, on the real page, with dials for colours, fonts, text sizes, line spacing, light and dark. Turn a dial and the page changes in front of you. When it looks right, save it as a style.

The panel works on block themes. It does not touch your theme's design: until you move a dial, the page is exactly what your theme draws, and the Original tile gives that back at any time.

**For you, the owner:**

* Dials for the page colour, the text ink and the accent, in light and dark.
* A font library of more than 80 open licensed faces, fetched only when you pick one and then served from your own site.
* Text sizes, line spacing, and a dial per kind of text: headings, reading text, quotes, small print, the interface.
* Save any state of the dials as a style, publish the ones you like, and set one as the site's default.

**Share styles between sites:**

Every style you build can travel. Copy it as a link, and anyone with the plugin pastes that link into their own panel: the whole style arrives, ready to use and to change. Turn on "Everyone can copy styles" and your visitors get a Copy style button too, so a style they like on your site can be on theirs a minute later. No account, no download, no marketplace: a style is just a link, so styles can be passed around by email, in a post or in a chat.

**For your readers:**

A reader gets a smaller panel: reading size, light and dark, and the styles you chose to publish. You decide how much of it they see, or you hide the button for readers entirely. A reader's choices are saved in their own browser and never sent anywhere.

**Beta.** The plugin is in daily use on [elmastudio.de/en](https://elmastudio.de/en) and is being improved all the time. If something looks wrong on your theme, please say so in the support forum; reports about specific themes are the most useful thing you can send.

== Installation ==

1. In your WordPress admin, go to Plugins, Add New, and search for "Vibetiles". Or upload the plugin zip there.
2. Activate the plugin.
3. Open your site while you are logged in. Press the Vibetiles button on the page (or Alt+D) and the panel opens.

Nothing on your site changes until you move a dial.

== External services ==

The plugin's font library is not inside the plugin, because that would make it a very large download. When you, the site owner, pick a font for the first time, your server fetches that font's files and its licence text once from jsDelivr (cdn.jsdelivr.net), an open source CDN, and stores them in your own uploads folder. From then on the font is served by your site.

* What is sent: the request for the font file itself. No personal data, no content of your site.
* When: only when a logged in administrator picks a font that is not yet on the site. Visitors never trigger it and their browsers never connect to jsDelivr.
* The addresses are pinned to exact versions and listed in the plugin file font-files.json.

jsDelivr terms of service: https://www.jsdelivr.com/terms
jsDelivr privacy policy: https://www.jsdelivr.com/terms/privacy-policy

No other outside service is used. The plugin has no analytics, no accounts and it does not phone home.

== Frequently Asked Questions ==

= Does it work with my theme? =

The panel is at home in Architrave, the block theme it was made with, which is free on wordpress.org. On other block themes it is tested on Twenty Twenty-Five. It should work on other themes too; if something does not look right on yours, please tell us in the support forum.

= Will it change how my site looks the moment I activate it? =

No. It adds the small button, and nothing else changes until you move a dial. The Original tile always returns the theme's own design.

= Where are my readers' settings stored? =

In their own browsers only. The plugin stores one thing on your server: the styles you publish, in a single WordPress option.

= Does the other person need the plugin to use a style I share? =

Yes. A style link opens in Vibetiles, so the site it is pasted into needs the plugin too. The theme there can be a different one: the style carries colours, fonts and sizes, and the panel applies them to whatever theme the site uses.

= Is it safe to paste a style someone sent me? =

Yes. A style is only design settings: colours, fonts, sizes and switches. When you paste one, the panel reads it through a list of allowed settings and drops everything else, including any value that could carry code. A pasted style is also only yours until you choose to show it to everyone.

= What happens when I uninstall it? =

The fetched fonts and the published styles are deleted. Your theme is exactly as it was.

= Why do some names in the code say "architrave"? =

The panel grew inside the Architrave theme before it became this plugin, and the internal names stayed so that saved styles keep working. They are used as a unique prefix throughout.

= Where is the source code? =

The readable source and the build scripts are at https://github.com/manuelesposito/vibetiles. Some shipped files are generated by those scripts; the repository holds what they are generated from.

== Credits ==

Lucide icons, https://lucide.dev
Copyright (c) Lucide Contributors 2022
Portions Copyright (c) 2013-2022 Cole Bemis, as part of Feather (MIT License)
License: ISC License; the full ISC and MIT notices are in LUCIDE-LICENSE.txt.

The bundled fonts are under the SIL Open Font License 1.1; each one's licence is in the fonts folder beside it. The fonts the library fetches on demand bring their licence with them into the uploads folder.

== Screenshots ==

1. The readers' panel on an article: text size, light or dark, and the styles the site shows.
2. The owner's window: the styles, which of them readers see, and the default.
3. Colour: a palette for the style, each with a light and a dark side.
4. Type: the reading and interface fonts, and every text role's face and weight.
5. Layout: space, line length and the widths of the article's parts.
6. On a phone the panel is a sheet from below.

== Changelog ==

= 0.60.0 =

* With the Architrave theme 1.7.0 and its frame on, the Layout page can show or hide the search, Settings, the share buttons, comments, the Contents button, the focus button, the author, the previous and next post, and Jetpack's related posts.
* With the Architrave theme 1.7.0 and its frame on, the Layout page can set the site title's font and size.
* With the Architrave theme 1.7.0 and its frame on, the Layout page can set what readers see: light, dark, or their own system's choice.

= 0.59.3 =

* The Original tile shows your theme's own colours, without a purple line.
* The note after saving a style fits a small window instead of being cut off.
* Long words fit their buttons in the readers' window.

= 0.59.2 =

* Saving or removing a style never undoes the change before it, also on a site whose settings table has lost its unique key.

= 0.59.1 =

* With the Architrave theme, your site is back to full speed sooner after an update: opening any page of the dashboard is enough. Before, you had to open the site itself while logged in.

= 0.59.0 =

* A simpler window. It opens on one Design page with the settings used most, in five groups: Colour, Type, Space and Shape, Pictures, and Links and Buttons. The settings that left the window stay in your saved styles.
* Changed look: the Original style is now neutral. Without an accent colour of your own, links and buttons take the text colour, and pictures have no frame. Pick an accent, or turn Frame on, to have them back. Styles you saved before keep their look.
* Design beside a live preview of your site, at desktop, tablet or phone width, light or dark.
* On a phone the window opens on a short list of pages, with larger buttons.
* Sliders can be dragged in Safari, and the knob follows your finger or pointer.
* Save As, Drafts, Undo and Versions are easier to follow. A style is kept on your site from its first save, and drafts are never sent to readers.
* Search the settings with Cmd+K or Ctrl+K, and use the whole window with the keyboard.
* A new Settings window for readers, with text size on a slider.
* Readers no longer download the owner's window with the page.
* Many fixes for other block themes, Twenty Twenty-Five among them.

= 0.58.16 =

* The Purple colour and the Original style use the new, easier-to-read violet in dark mode.

= 0.58.15 =

* Remove Unused Fonts no longer fails when the file system reports a font file that is already gone.
* Faces that ship with the plugin no longer offer a download that cannot work.
* Fonts still install on servers where file locking is not available.

= 0.58.14 =

* Font installs and Remove Unused Fonts now share one lock, so simultaneous requests no longer leave a face out of fonts.css. The stylesheet is replaced atomically, and failed writes are reported.
* Font downloads no longer follow redirects and are capped at 1 MiB per font file and 64 KiB per licence.
* Both the owner's panel and the new window queue font requests and keep their installed-font list in sync.

= 0.58.13 =

* The design button docks in a theme's spot beside the theme's own design square even when nothing else stands in that row (Architrave 1.5.33 can hide its More button).

= 0.58.12 =

* A stopped preview link is never kept by a page cache.
* On other themes, posts that a Query Loop, infinite scroll or a load-more button brings in take the reader's sizes and spacing too.

= 0.58.11 =

* When your sign-in runs out, changes wait in the browser and the window says so, instead of retrying for ever.
* Copying says Could not copy when the clipboard refuses.
* Publishing a style already on the site under a new name renames it.
* Smaller fixes: a dragged tile no longer stays lifted, the readers' copy switch reads "false" as off, and style names in the old menu are plain text.

= 0.58.10 =

* The stored first paint accepts only the colour rules the plugin itself writes.
* Undo and Redo put back only the style the step belongs to, so edits to other styles stay.
* When the browser refuses to store changes, the edit stays on the page instead of vanishing.

= 0.58.9 =

* On other themes, every setting of a copy of Original now reaches the page: cards, quotes, tags, buttons, picture frames, lines, corners and colours.
* A copy of Original looks exactly like Original until you change it, and changing one colour moves only what that colour paints.

= 0.58.8 =

* Saves from the same window wait for each other. An edit to another style no longer blocks a pending save.
* Published copies of Original and copies opened from a style link keep the active theme’s reading face on guest themes.

= 0.58.7 =

* Viewing an older version keeps it out of autosave. Pending edits still save when you switch styles.
* Shared previews keep browser storage separate from other tabs. Remove from Site saves a local copy before it removes the published style.

= 0.58.6 =
* On other themes, a style made from Original looks the same to readers as it did to you. Once published, it had been drawn as a full style: different sizes, different button corners, and a different reading font from the one you had chosen.
* The Lucide and Feather licence notices ship with the plugin.
* Uninstalling also removes the stored first paint, its stamp and a pending clean-up job, and removes the fetched fonts even where WordPress cannot open the file system.

= 0.58.5 =

* Keep simultaneous publishes and save each style with its version history. Stale saves refresh the panel, and database failures report an error.

= 0.58.4 =
* An old style whose dark ground came with a colour that was not a colour no longer stops the panel: colours are checked before old styles are read into the current colour names, as well as after.

= 0.58.3 =
* A style's colours must be real colours. A style link, a pasted style, a published style or a preview whose colour held anything other than a hex colour could carry its own CSS onto the page; such a value is now dropped, in the panel and on the server. A style link with a broken escape no longer stops the panel; the page opens as it would without the link.

= 0.58.2 =
* Outlined and Raised fields now rest one rung off their ground, like Filled fields do, so the search field and the comment form show on dark styles and dark rails instead of melting into them. The line and the shadow come on top of that rung.

= 0.58.1 =
* Colour on hover fades the picture look in and out over a quarter second instead of switching it in one frame. Black & white, Sepia, Sun-warmed and Dim in the dark fade; the two-colour looks and Grain, which have no in-between, still lift at once.

= 0.58.0 =
* The page paints the site's default style with no script run: the server prints the style's stamp, captured once in the owner's browser, and the design engine loads deferred. Pages paint sooner, about a second on a phone. Without a stamp the engine loads as before.

= 0.57.1 =
* A style link with ?ldp-try in the address opens the try mode for the site owner too: the page wears the style, nothing is kept. Before, Try it on a gallery pasted the style into the owner's own list.

= 0.57.0 =
* Five starter styles come with the plugin (Book, Soft, Still, Essay, Clear) and are given once to a site that has none. Every one of them can be removed; Original stays. Restore Starter Styles in the More menu brings the removed ones back.

= 0.56.10 =
* Make Default moves the Default badge at once; the save follows.

= 0.56.9 =
* Pressing Undo several times in a row no longer closes the panel.

= 0.56.8 =
* A menu, a field or a quiet button on the inverted rail takes the rail's own colours. The style's card colour stays on the paper, where the card is.

= 0.56.7 =
* A drop cap is drawn only where the first paragraph has room for it: at least two lines more than the cap is tall. A short opening keeps its first letter plain.

= 0.56.2 =
* Try mode: a page can offer "Try it on this page", and a visitor tries the panel without anything being saved.
* The writing on a filled button is chosen by its fill, so it always reads.

= 0.55.21 =
* The pick tool: point at any text on the page and the panel opens its row. It finds dates, captions, cards and small print too.
* A click on a colour swatch copies its hex value.
* Reset Style puts sizes and colours back for good, also for a style that began on a preset.
* The fonts line counts what readers download.
* The picture frame reaches every picture in a post, on any theme, and follows the night dimming.
* No glass over the page while it changes. The Buttons page points at the real page.
* The old name is gone from every file.

= 0.54.0 =
* Button and Settings share one section. The Default badge follows the window.

= 0.53.1 =
* Reader counting removed. Button, Original Style and Settings moved into the Styles page.

= 0.52.0 =
* The plugin is called Vibetiles; it was Live Design Panel. Saved styles carry over.

= 0.51.0 =
* The Readers page moved into Styles.

= 0.50.1 =
* Every switch in the panel pressed in a sweep, and the bugs it found fixed.

= 0.49.2 =
* Original sits with the other styles. Default is a badge and no longer jumps first.
* A highlighter colour of your own is kept.

= 0.48.0 =
* The six base styles stay on the site and cannot be removed.

= 0.47.0 =
* The highlighter no longer draws a bar under titles.

= 0.46.0 =
* Light and dark each keep their own colours; the "Same colours" switch is gone.

= 0.45.0 =
* Light and dark stay on the Colour page. A one-moon switch tried in 0.44.0 was taken back.

= 0.43.0 =
* The panel speaks English only; the German translation was removed.

= 0.42.1 =
* Every surface in three words. Corners & Lines from nine rows to six.
* Appearance is picked the Mac way.

= 0.41.0 =
* One quote look for all six base styles, a step larger, with more air.

= 0.40.0 =
* Four quote looks, each doing what it says.

= 0.39.0 =
* The Quotes settings reach quote posts. Quotes are always italic.

= 0.38.3 =
* Reset Style on every style, grey when there is nothing to reset.
* Coloured Text colours the text in all six base styles.

= 0.37.0 =
* Five colour sets of six, in an order that never moves.

= 0.36.0 =
* The six base styles' colours tuned style by style.

= 0.35.0 =
* Colour names. One recipe for the six base styles.

= 0.34.1 =
* Reset Style. Undo no longer closes the window.

= 0.33.0 =
* Every style ticks its colours. Colour presets slimmed from 32 to 22.

= 0.32.2 =
* Space is set by its job, in whole steps on one scale.
* A renamed style keeps its name; a page takes the site's newer version before it saves.

= 0.31.4 =
* A style on the site saves itself; there is no Publish step. A removed style's leftovers are cleared.
* A link card no longer fills with the link colour.

= 0.30.1 =
* Appearance shown as pictures, on top of Colour.

= 0.29.1 =
* The panel reworked the Apple way. No grey left behind after a tap.

= 0.28.0 =
* The old panel pages' styles removed.

= 0.27.0 =
* The AI helper speaks the panel's own words.

= 0.26.0 =
* The two fonts sit under their roles.

= 0.25.0 =
* Line spacing in plain words. The readers' panel cleaned out.

= 0.24.0 =
* Pictures: one key per row.

= 0.23.0 =
* Buttons named as design systems name them: primary, secondary, tertiary.

= 0.22.0 =
* Corners and lines in CSS's words. One set of words for the surfaces.

= 0.21.0 =
* The layout in WordPress's words. Line length on every theme.

= 0.20.0 =
* Seven colours named for their job. The dark ground is a colour.

= 0.19.0 =
* Seven type roles. The site name follows Headings.

= 0.18.0 =
* No Effects page. The site name has its own settings.

= 0.17.0 =
* Original alone: Instrument and its effects removed. 94 settings.

= 0.16.0 =
* The clean-up: fourteen styles out. Two styles, 151 settings.

= 0.15.58 =
* Eleven styles: Tube, Brochure, Terminal, Arcade, Matrix, Blueprint, Book, Gallery, Poster, Aperitivo, Risograph.
* A change of look much faster. The Effects page sorted. Every setting pressed in every style.

= 0.14.3 =
* Every effect with its strength and colour.

= 0.13.1 =
* The extras. The moving light follows the corners.

= 0.12.16 =
* Ready for wordpress.org: the readme, the keyboard check, the readers' window with Done, a sliding switch and A buttons.
* The AI can publish, on WordPress and on a site that is only files.
* The button stays in the header. Light and dark in one step.

= 0.12.0 =
* First public release.

== Upgrade Notice ==

= 0.52.0 =
The plugin is now called Vibetiles. Saved styles carry over.

= 0.12.0 =
First public release.
