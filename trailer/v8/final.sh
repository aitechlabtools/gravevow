# Une imagen y sonido (sin recodificar la imagen) y saca máster, versión web, póster y fondo.
set -e; cd /tmp/v8; mkdir -p sale
ln2() { J=$(ffmpeg -hide_banner -i $1 -af loudnorm=I=-15:TP=-1.5:LRA=14:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p'); g() { echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }; echo "$1 antes: $(g input_i) LUFS, pico $(g input_tp)"; ffmpeg -y -loglevel error -i $1 -af "loudnorm=I=-15:TP=-1.5:LRA=14:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -c:a pcm_s24le $2; }
ln2 mezcla.wav mez.wav
ffmpeg -y -loglevel error -i mudo.mp4 -i mez.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -t 78 -movflags +faststart -metadata title="Gravevow · Tráiler alpha" sale/Gravevow_trailer_v13_sin_subtitulos_1080p.mp4
# El máster lleva los subtítulos grabados; en la web van aparte (.vtt), por encima del fundido de los bordes
python3 subs.py sale/Gravevow_trailer_v13_sin_subtitulos_1080p.mp4 sale/Gravevow_trailer_v13_master_1080p.mp4
ffmpeg -y -loglevel error -i mudo.mp4 -i mez.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 24 -g 60 -pix_fmt yuv420p -c:a aac -b:a 160k -t 78 -movflags +faststart sale/gravevow-trailer.mp4
ffmpeg -y -loglevel error -ss 6.6 -i mudo.mp4 -frames:v 1 pos.png
convert pos.png -quality 84 -define webp:method=6 sale/poster.webp;
ls -la sale; ffmpeg -hide_banner -i sale/gravevow-trailer.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:|LRA:" | tail -3
