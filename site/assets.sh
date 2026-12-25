#!/bin/zsh
# Builds the page's pictures and small films from real output. Usage: ./assets.sh <folder with the rendered films>
F=$1; O=public; T=$(mktemp -d)
webp(){ node -e 'const [i,o,q,w]=process.argv.slice(1);let s=require("sharp")(i);if(w)s=s.resize(+w);s.webp({quality:+q}).toFile(o)' "$@"; }
film(){ # id file width height
  [ -f "$2" ] || return; ffmpeg -v error -y -i "$2" -vf "scale=${3}:${4}:flags=lanczos" -c:v libx264 -preset slow -crf 27 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart $O/films/$1.mp4
  ffmpeg -v error -y -ss ${5:-4.6} -i "$2" -frames:v 1 -vf "scale=${3}:${4}:flags=lanczos" $T/$1.png; webp $T/$1.png $O/films/$1.webp 80; }
film wake $F/wake.amiralibg.xyz-blockbuster-wide.mp4 1280 720; film bun $F/bun.sh-comic-wide.mp4 1280 720 5.4; film unstream $F/unstream.amiralibg.xyz-blockbuster-tall.mp4 720 1280 2; film ghostty $F/ghostty.org-midnight-wide.mp4 1280 720; film wake-quiet $F/wake.amiralibg.xyz-quiet-square.mp4 900 900 2; film pofaki $F/pofaki.amiralibg.xyz-blockbuster-wide.mp4 1280 720
film style-bold $F/marky.amiralibg.xyz-blockbuster-wide.mp4 960 540 1.6; film style-calm $F/marky.amiralibg.xyz-quiet-wide.mp4 960 540 1.8; film style-comic $F/marky.amiralibg.xyz-comic-wide.mp4 960 540 1.4; film style-night $F/marky.amiralibg.xyz-midnight-wide.mp4 960 540 1.8
W=$F/wake.amiralibg.xyz-blockbuster-wide.mp4; i=0; for t in 0.35 1.2 2.75 3.55 5.2 6.9 8.3 11.4 23.5 25; do ffmpeg -v error -y -ss $t -i $W -frames:v 1 -vf scale=640:360 $T/s$i.png; webp $T/s$i.png $O/img/strip-$i.webp 78; i=$((i+1)); done
webp $F/wake.amiralibg.xyz/shots/hero.jpg $O/img/wake-page.webp 80 1440
ls -la $O/films $O/img | awk '{print $5,$9}'
