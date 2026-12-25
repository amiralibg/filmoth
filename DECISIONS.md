# Decisions

## It runs on the person's own computer (2026-12-25)

A visitor's browser cannot open another site and photograph it. That leaves two routes.

| | A command, `npx filmoth yoursite.com` | A hosted version |
| --- | --- | --- |
| Cost per film | nothing | two to three minutes of a multi-core machine |
| Needs | Node 20 and Chrome | a queue, limits per visitor, storage, abuse handling |
| Risk | none to us | people point it at private addresses, so it needs network isolation |
| Who can use it | people who can open a terminal | everyone |

The first version is the command. The first audience is makers on Twitter, who have a terminal open anyway, and a free tool with a bill per film does not stay free. The landing page says plainly that it cannot film from the browser, and hands over the command.

After filming, the command opens **the cutting room**, a page served from the same computer, so changing the film needs no terminal and no JSON. `film.json` stays readable for people who prefer that.

A hosted version could come later as a queue with a daily cap. It would need: requests refused for private, loopback and link-local addresses after DNS lookup and again on every redirect, a separate network for the browser, one job per visitor, and films deleted after a day.

## Chrome is the camera and, if needed, the encoder

We use the Chrome that is already installed, so there is no browser download. ffmpeg is used when it is present. When it is not, Chrome's own encoders write the H.264 and AAC. Chrome on Linux may not have an AAC encoder. In that case the command says so and suggests ffmpeg or `--music none`.

## The page's clock is ours while filming

A screenshot takes about 50 ms, so filming a moving page in real time stutters. `src/clock.js` replaces the page's timers, animation frames, dates and CSS animations with a clock that moves one frame at a time.

## Music is computed

`src/score.js` writes the drums, bass, tune and effects from arithmetic. There are no samples, so there is no licence to clear and no claim on the video. The site's address seeds the key and the tune. Every cut lands on a beat because scene lengths are counted in beats.

## Fonts: one open question

The film is set in the site's own fonts, which are downloaded to the person's computer for that film only and never shipped by us. Most webfont licences cover a website. Some charge separately for video or broadcast use. The site's owner already holds the licence, so the choice is theirs, and the landing page tells them to check. Someone filming a site they do not own may not have that right.

Our own page sets Persian in Estedad, Latin in Figtree and the logo in Funnel Display, all under the SIL Open Font License. The licences are next to the files. Our copy of Estedad holds only the Persian and basic Latin letters, in weights 400 to 800.

## Four styles, one set of footage

A style (`cli/stage/styles.js`) decides the ground, how type arrives, how pictures are framed, the tempo and the music. It never touches the words, colours or order, so a person can try all four on the same footage and keep their edits. Scenes they switched by hand stay as they left them. Adding a fifth style means one entry in that file and its look in `stage.js`.

## The credit

The last card carries a small "made with filmoth", in Persian when the filmed site is Persian. It is on by default because it is how people find the tool. One checkbox or `--no-credit` removes it, with no payment and no nagging.

## The name

Filmoth: film and moth. On 2026-12-25 npm and GitHub returned 404 for it, the .com registry had no record of it, and .dev, .app, .film, .video and .sh had no DNS delegation. A web search found no product with the name. Nothing is registered. The page lives at `https://filmoth.amiralibg.xyz`, set in `site/vite.config.js`.

## The look

The page and the cutting room are neutral. Their one colour, `--film`, is the accent of whichever film is on screen, because taking a site's colour is what the tool does. The moth is rendered in Blender (`art/`), so he has fur and light instead of outlines, and the browser only draws ready frames.

## Everything a person reads is Persian

The tool is made for Persian Twitter, so the page, the cutting room and the terminal are Persian. The readme is English first, with `README.fa.md` beside it. The voice is spoken Persian and says "to". Code, comments and command options stay in English, because options are typed. Text uses plain punctuation only: no arrows, brackets, dashes, emoji or vowel marks.

The moth is called Shapur, from shaparak, the Persian word for moth. His first name, Otto, is spelled the same as "iron" in Persian. File names and ids in the code still say otto.

Most terminals print Persian letters unjoined and from the wrong side. `cli/src/farsi.js` joins and turns the text for them, and leaves it alone in the few that do it themselves. `FILMOTH_RTL=terminal` or `FILMOTH_RTL=filmoth` overrides the guess.

The page reads right to left. The timeline in the cutting room runs left to right, like every video player.
