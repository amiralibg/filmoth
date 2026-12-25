# Filmoth

[فارسی](README.fa.md) | [filmoth.amiralibg.xyz](https://filmoth.amiralibg.xyz)

**Your website, now a major motion picture.**

```
npx filmoth yoursite.com
```

![A browser window with an address bar. A fluffy moth sits on it while a launch film plays underneath.](docs/page.webp)

Shapur, a moth, opens your site in Chrome on your computer and cuts a launch film in your own fonts, colours and words. It has music, runs at 60 frames a second and takes two or three minutes to make. There is no account, nothing is uploaded and no AI is involved: fixed rules turn what is on the page into a shot list.

You need Node 20 and Google Chrome. If ffmpeg is installed he uses it.

The page, the cutting room and the terminal messages are in Persian. The films are in the language of the site, whatever that is.

## The cutting room

When the filming is done, an editor opens in your browser. Switch the style, change the words, drag scenes around, swap the colours or the music, then save an MP4.

![The cutting room: styles on one side, the film in the middle, a timeline below](docs/app.webp)

## Four styles

Blockbuster, quiet, comic and midnight, all from the same footage.

![One site in four styles](docs/styles.webp)

## Commands

```
filmoth yoursite.com                       film it, then open the cutting room
filmoth yoursite.com --style comic         blockbuster, quiet, comic, midnight or all
filmoth yoursite.com --quick               straight to an MP4
filmoth yoursite.com --quick --format all  wide, tall and square
filmoth localhost:3000                     works on a site that is not live yet
filmoth render filmoth/yoursite.com        render again after editing film.json
filmoth --help                             everything else
```

## Good to know

- He never submits a form. He closes the cookie box, scrolls, hovers over your main button and may type an example in a search field.
- There are eight pieces of music, all by named musicians who released them under CC0, so you can use your film anywhere, commercially too, with no credit. [Who made them and where they come from](cli/music/SOURCES.md). Now and then somebody files a false claim on free music. If that happens to you, that page is your answer.
- The words are set in your site's own font. Check that your font licence covers video.
- He cannot film pages behind a login or sites that turn robots away. A page with no headline and no pictures makes a dull film.
- The last card says "made with filmoth" in small letters. `--no-credit` removes it.
- Tested on macOS. Windows and Linux should work and need testers.
- If Persian letters come out backwards in your terminal, set `FILMOTH_RTL=terminal` before the command.

## How it is put together

- `cli/src/scout.js` visits the site and brings back words, fonts, colours, sections and live footage.
- `cli/src/direct.js` turns that into a shot list, saved as `film.json`.
- `cli/stage/` draws any moment of the film as a web page. The preview and the final render both use it. `styles.js` holds the four styles.
- `cli/src/score.js` lays a recording under the film. `cli/music/` holds the recordings.
- `cli/src/render.js` photographs every frame and makes the MP4.
- `cli/studio/` is the cutting room, and `site/` is the landing page.
- `art/` models the moth in Blender and packs his frames.

[DECISIONS.md](DECISIONS.md) says why it works this way.

## Working on it

```
cd cli && npm install && npm test
node bin/filmoth.js yoursite.com

cd site && npm install && npm run dev

node art/wings.mjs <out> && blender -b -P art/otto.py -- <out> all && node art/pack.mjs <out>
```

MIT licensed.
