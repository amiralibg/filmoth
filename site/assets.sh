#!/bin/zsh
# Builds the page's pictures and small films from real output. Usage: ./assets.sh <folder with the rendered films> [films, to leave the posters alone]
F=$1; O=public; T=$(mktemp -d)
webp(){ node -e 'const [i,o,q,w,h]=process.argv.slice(1);let s=require("sharp")(i);if(w)s=s.resize(+w,h?+h:null,{fit:"cover"});s.webp({quality:+q}).toFile(o)' "$@"; }
still(){ ffmpeg -v error -y -ss $4 -i "$2" -frames:v 1 -vf "scale=${3}:flags=lanczos" $T/$1.png; webp $T/$1.png $O/films/$1.webp 80; }
film(){ # id file second-of-the-poster
  [ -f "$F/$2" ] || return; ffmpeg -v error -y -i "$F/$2" -vf scale=1280:720:flags=lanczos -c:v libx264 -preset slow -crf 27 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart $O/films/$1.mp4; still $1 "$F/$2" 1280:720 $3; webp $T/$1.png $O/films/$1-s.webp 78 176 100; }
poster(){ # the four posters never play sound, so it is left out. Keep them at 60 frames: Chrome slows the whole page down to a 30 frame video
  [ -f "$F/$2" ] || return; ffmpeg -v error -y -i "$F/$2" -an -vf scale=608:1080:flags=lanczos -c:v libx264 -preset slow -crf 29 -profile:v high -pix_fmt yuv420p -movflags +faststart $O/films/$1.mp4; still $1 "$F/$2" 608:1080 $3; }
P=pofaki.amiralibg.xyz
film bun bun.sh-comic-wide.mp4 6; film pofaki $P-blockbuster-wide.mp4 4.6; film unstream unstream.amiralibg.xyz-quiet-wide.mp4 2.4; film ghostty ghostty.org-midnight-wide.mp4 4.6; film wake wake.amiralibg.xyz-blockbuster-wide.mp4 4.6
[ "$2" = films ] && exit
poster style-bold $P-blockbuster-tall.mp4 1.4; poster style-calm $P-quiet-tall.mp4 1.8; poster style-comic $P-comic-tall.mp4 1.4; poster style-night $P-midnight-tall.mp4 1.8
webp $F/$P/shots/hero.jpg $O/img/pofaki-page.webp 84 1440
ls -la $O/films $O/img | awk '{print $5,$9}'
