#!/usr/bin/env bash
# Mengelola portal Pendidikan Kimia di VPS. Dijalankan sebagai root.
#   pkim siapkan      menyiapkan pengguna, folder, program, dan pengaturan (sekali di awal, aman diulang)
#   pkim perbarui     memasang rilis terbaru dari cabang "rilis" di GitHub
#   pkim mundur       kembali ke rilis sebelumnya
#   pkim admin ...    membuat admin, atau link password baru: --nama "..." --email ... [--dosen]
#   pkim cadangkan    mencadangkan sekarang
#   pkim status       keadaan layanan, rilis, cadangan, dan RAM
set -euo pipefail
umask 022

AKAR=${PKIM_AKAR:-/www/pkim}
UNIT=${PKIM_UNIT:-/etc/systemd/system}
PERINTAH=${PKIM_PERINTAH:-/usr/local/bin/pkim}
REPO=git@github.com:fikriymnn/unban_proj.git
DOMAIN=selmi.fztama.my.id
PORT=4010
NODE_VERSI=v24.24.0
NODE_SHA=e18f625c59096773a08eabc889e41a9b44a265478ca3ad36441b66f8216dde17
RESTIC_VERSI=0.20.0
RESTIC_SHA=0ccd9fa7885074a24603b051e01bf9bd8b5e45d6a1791e9d9887e9e9372107f7
RILIS_DISIMPAN=3

gagal() { echo "GAGAL: $*" >&2; exit 1; }
tahap() { printf '\n== %s\n' "$*"; }
[ "$(id -u)" = 0 ] || [ -n "${PKIM_AKAR:-}" ] || gagal "jalankan sebagai root"
export PATH="$AKAR/alat/node/bin:$PATH"

# Menjalankan perintah sebagai pkim dengan pengaturan API. Password tidak lewat argumen
sebagai_pkim() ( set -a; . "$AKAR/rahasia/api.env"; set +a; export HOME="$AKAR/sementara" npm_config_cache="$AKAR/sementara/npm"; runuser -u pkim -- "$@" )
sehat() {
  for _ in $(seq 1 "${PKIM_TUNGGU:-30}"); do
    curl -fs -m 3 "http://127.0.0.1:$PORT/api/v1/kesehatan" >/dev/null 2>&1 && return 0
    sleep 1
  done
  return 1
}
aktifkan() { ln -sfn "$1" "$AKAR/kini"; pasang_unit; systemctl restart pkim-api; }
pasang_unit() {
  install -m 644 "$AKAR"/kini/pasang/pkim-*.service "$AKAR"/kini/pasang/pkim-*.timer "$UNIT/"
  install -m 755 "$AKAR/kini/pasang/pkim.sh" "$PERINTAH.baru" && mv -f "$PERINTAH.baru" "$PERINTAH"
  systemctl daemon-reload
}
ambil() { # alamat, sha256, tujuan
  curl -fsSL --retry 3 -o "$3" "$1"
  echo "$2  $3" | sha256sum -c - >/dev/null || gagal "file $1 tidak cocok dengan checksum resminya"
}

siapkan() {
  tahap "Memeriksa server"
  [ "$(uname -m)" = x86_64 ] || gagal "butuh x86_64"
  local glibc; glibc=$(getconf GNU_LIBC_VERSION | cut -d' ' -f2)
  [ "$(printf '2.28\n%s\n' "$glibc" | sort -V | head -1)" = 2.28 ] || gagal "glibc $glibc terlalu lama, Node 24 butuh 2.28"
  if ss -ltn | grep -q ":$PORT " && ! systemctl is-active -q pkim-api; then gagal "port $PORT sudah dipakai program lain"; fi

  tahap "Memasang LibreOffice Writer dan huruf"
  if ! command -v soffice >/dev/null || ! command -v git >/dev/null || ! command -v xz >/dev/null || ! command -v bzip2 >/dev/null; then
    if command -v apt-get >/dev/null; then
      apt-get update -q
      DEBIAN_FRONTEND=noninteractive apt-get install -y -q --no-install-recommends --no-upgrade libreoffice-writer-nogui fonts-liberation fonts-crosextra-carlito fonts-crosextra-caladea git xz-utils bzip2 curl
    elif command -v dnf >/dev/null; then
      dnf install -y libreoffice-writer liberation-fonts google-carlito-fonts git xz bzip2 curl
    else gagal "pengelola paket tidak dikenali"; fi
  fi

  tahap "Membuat pengguna dan folder"
  id pkim >/dev/null 2>&1 || useradd --system --user-group --home-dir "$AKAR" --no-create-home --shell /usr/sbin/nologin pkim
  mkdir -p "$AKAR"/{rilis,alat,status,data,rahasia,cadangan,sementara}
  chmod 755 "$AKAR" "$AKAR"/{rilis,alat,status}
  chmod 700 "$AKAR"/{data,rahasia,cadangan,sementara}
  chown pkim:pkim "$AKAR"/{data,sementara}

  tahap "Memasang Node $NODE_VERSI dan restic $RESTIC_VERSI"
  if [ "$("$AKAR/alat/node/bin/node" -v 2>/dev/null || true)" != "$NODE_VERSI" ]; then
    ambil "https://nodejs.org/dist/$NODE_VERSI/node-$NODE_VERSI-linux-x64.tar.xz" "$NODE_SHA" "$AKAR/alat/node.tar.xz"
    rm -rf "$AKAR/alat/node.baru"; mkdir "$AKAR/alat/node.baru"
    tar -xJf "$AKAR/alat/node.tar.xz" -C "$AKAR/alat/node.baru" --strip-components=1 --no-same-owner
    rm -rf "$AKAR/alat/node" "$AKAR/alat/node.tar.xz"; mv "$AKAR/alat/node.baru" "$AKAR/alat/node"
  fi
  if ! "$AKAR/alat/restic" version 2>/dev/null | grep -q "restic $RESTIC_VERSI "; then
    ambil "https://github.com/restic/restic/releases/download/v$RESTIC_VERSI/restic_${RESTIC_VERSI}_linux_amd64.bz2" "$RESTIC_SHA" "$AKAR/alat/restic.bz2"
    bunzip2 -f "$AKAR/alat/restic.bz2"; chmod 755 "$AKAR/alat/restic"
  fi

  tahap "Mengisi pengaturan"
  if [ ! -f "$AKAR/rahasia/api.env" ]; then
    local db pengguna sandi kode
    echo "Buat dulu database baru di aaPanel (menu Databases, izin akses: Local server)."
    read -rp "Nama database: " db
    read -rp "Nama pengguna database: " pengguna
    read -rsp "Password database (tidak ditampilkan): " sandi; echo
    [[ $db =~ ^[A-Za-z0-9_]+$ && $pengguna =~ ^[A-Za-z0-9_]+$ ]] || gagal "nama hanya boleh huruf, angka, dan garis bawah"
    kode=$(SANDI="$sandi" node -p 'encodeURIComponent(process.env.SANDI).replace(/[!\x27()*]/g, (c) => "%" + c.charCodeAt(0).toString(16))')
    ( umask 077
      cat > "$AKAR/rahasia/api.env.baru" <<ISI
NODE_ENV=production
API_PORT=$PORT
APP_URL=https://$DOMAIN
DATABASE_URL=mysql://$pengguna:$kode@127.0.0.1:3306/$db
BETTER_AUTH_SECRET=$(openssl rand -hex 32)
STORAGE_DIR=$AKAR/data
SOFFICE_BIN=$(readlink -f "$(command -v soffice)")
WEB_DIST=$AKAR/kini/apps/web/dist
CADANGAN_STATUS=$AKAR/status/cadangan.json
TAMPIL_DI_GOOGLE=tidak
ISI
    )
    MYSQL_PWD="$sandi" "$(mariadb_bin)/mariadb" --no-defaults -h127.0.0.1 -u"$pengguna" "$db" -e "SELECT 1" >/dev/null || { rm -f "$AKAR/rahasia/api.env.baru"; gagal "database tidak bisa dibuka, periksa nama dan passwordnya"; }
    mv "$AKAR/rahasia/api.env.baru" "$AKAR/rahasia/api.env"
  fi
  if [ ! -f "$AKAR/rahasia/cadangan.env" ]; then
    ( umask 077
      cat > "$AKAR/rahasia/cadangan.env" <<ISI
CADANGAN_DIR=$AKAR/cadangan
CADANGAN_KUNCI=$(openssl rand -hex 32)
RESTIC_BIN=$AKAR/alat/restic
RESTIC_CACHE_DIR=$AKAR/cadangan/cache
MARIADB_BIN=$(mariadb_bin)
CADANGAN_LUAR=
CADANGAN_LUAR_ID=
CADANGAN_LUAR_RAHASIA=
ISI
    )
  fi
  [ -f "$AKAR/rahasia/github" ] || ssh-keygen -q -t ed25519 -N "" -C "pkim-vps" -f "$AKAR/rahasia/github"
  echo "github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl" > "$AKAR/rahasia/github_dikenal"

  # Kunci untuk GitHub Actions. Hanya bisa menjalankan "pkim perbarui", tidak bisa membuka terminal
  if [ ! -f "$AKAR/rahasia/actions" ]; then
    ssh-keygen -q -t ed25519 -N "" -C "pkim-actions" -f "$AKAR/rahasia/actions"
  fi
  local izin=${PKIM_IZIN:-/root/.ssh/authorized_keys}
  mkdir -p "$(dirname "$izin")"; chmod 700 "$(dirname "$izin")"; touch "$izin"; chmod 600 "$izin"
  if ! grep -qF "$(cut -d' ' -f2 "$AKAR/rahasia/actions.pub")" "$izin"; then
    [ -z "$(tail -c1 "$izin")" ] || echo >> "$izin"
    echo "restrict,command=\"$PERINTAH perbarui\" $(cat "$AKAR/rahasia/actions.pub")" >> "$izin"
  fi

  tahap "Selesai. Yang perlu Anda lakukan"
  echo "1. Pasang rilis pertama: pkim perbarui"
  echo "2. Simpan salinan CADANGAN_KUNCI dari $AKAR/rahasia/cadangan.env di pengelola password, di luar VPS"
  echo "3. Isi secret VPS_SSH_KEY di GitHub dengan isi $AKAR/rahasia/actions, supaya push berikutnya terpasang sendiri"
  install -m 755 "$0" "$PERINTAH.baru" && mv -f "$PERINTAH.baru" "$PERINTAH"
}
mariadb_bin() {
  local d
  for d in /www/server/mysql/bin /usr/bin; do [ -x "$d/mariadb-dump" ] && { echo "$d"; return; }; done
  gagal "mariadb-dump tidak ditemukan"
}

perbarui() {
  if command -v flock >/dev/null; then
    exec 9>"$AKAR/rilis/.kunci"
    flock -w 900 9 || gagal "pemasangan lain masih berjalan"
  fi
  [ -f "$AKAR/rahasia/api.env" ] || gagal "jalankan pkim siapkan dulu"
  local lama baru sha
  lama=$(readlink "$AKAR/kini" || true)
  baru="$AKAR/rilis/$(date +%Y%m%d-%H%M%S)"

  tahap "Mengambil rilis dari GitHub"
  GIT_SSH_COMMAND="ssh -i $AKAR/rahasia/github -o IdentitiesOnly=yes -o UserKnownHostsFile=$AKAR/rahasia/github_dikenal -o StrictHostKeyChecking=yes" \
    git clone -q --depth 1 --branch rilis "${PKIM_REPO:-$REPO}" "$baru" || gagal "rilis tidak bisa diambil, periksa deploy key di GitHub"
  sha=$(cat "$baru/RILIS"); rm -rf "$baru/.git"
  if [ -n "$lama" ] && [ "$(cat "$lama/RILIS")" = "$sha" ] && [ "${1:-}" != --paksa ]; then
    rm -rf "$baru"; echo "Sudah memakai rilis terbaru ($sha)"; return
  fi
  trap 'rm -rf "$baru"; echo "GAGAL sebelum rilis baru dipakai. Portal tetap memakai versi sebelumnya" >&2' EXIT

  tahap "Memasang paket"
  chown -R pkim:pkim "$baru"
  ( cd "$baru"; sebagai_pkim npm ci --omit=dev --no-audit --no-fund --loglevel=error )

  if [ -n "$lama" ]; then
    tahap "Mencadangkan sebelum database diubah"
    systemctl start pkim-cadangan || gagal "cadangan gagal, lihat: journalctl -u pkim-cadangan -n 30"
  fi
  tahap "Menyesuaikan database"
  ( cd "$baru/apps/api"; sebagai_pkim ../../node_modules/.bin/prisma migrate deploy )
  # Kode milik root, jadi API tidak bisa mengubah programnya sendiri
  chown -R root:root "$baru"; chmod -R go-w "$baru"
  trap - EXIT

  tahap "Menyalakan rilis baru"
  aktifkan "$baru"
  if ! sehat; then
    journalctl -u pkim-api -n 20 --no-pager || true
    if [ -n "$lama" ]; then
      aktifkan "$lama"; sehat || gagal "rilis baru dan lama sama-sama tidak menjawab"
      gagal "rilis baru tidak menjawab, portal dikembalikan ke rilis sebelumnya"
    fi
    gagal "API tidak menjawab"
  fi
  systemctl enable -q pkim-api pkim-cadangan.timer
  systemctl start pkim-cadangan.timer
  if [ -n "$lama" ] && ! cat "$lama"/pasang/nginx*.conf | cmp -s - <(cat "$baru"/pasang/nginx*.conf); then
    echo "Pengaturan Nginx berubah. Periksa dan muat ulang: nginx -t && nginx -s reload"
  fi
  [ -z "$lama" ] || echo "$lama" > "$AKAR/rilis/.sebelumnya"
  ls -1d "$AKAR"/rilis/[0-9]* | sort -r | tail -n +$((RILIS_DISIMPAN + 1)) | while read -r d; do
    [ "$d" = "$lama" ] || [ "$d" = "$baru" ] || rm -rf "$d"
  done
  echo "Rilis $sha aktif"
}

mundur() {
  local kini sebelum
  kini=$(readlink "$AKAR/kini"); sebelum=$(cat "$AKAR/rilis/.sebelumnya" 2>/dev/null || true)
  [ -n "$sebelum" ] && [ -d "$sebelum" ] && [ "$sebelum" != "$kini" ] || gagal "tidak ada rilis sebelumnya"
  aktifkan "$sebelum"
  sehat || gagal "rilis sebelumnya tidak menjawab, lihat: journalctl -u pkim-api -n 50"
  echo "$kini" > "$AKAR/rilis/.sebelumnya"
  echo "Kembali ke rilis $(cat "$sebelum/RILIS"). Database tidak ikut mundur"
}

status() {
  echo "Rilis     : $(cat "$AKAR/kini/RILIS" 2>/dev/null || echo "belum ada")"
  echo "API       : $(systemctl is-active pkim-api || true), $(PKIM_TUNGGU=1 sehat && echo menjawab || echo "tidak menjawab")"
  echo "RAM API   : $(($(systemctl show -p MemoryCurrent --value pkim-api | grep -E '^[0-9]+$' || echo 0) / 1048576)) MB, puncak $(($(systemctl show -p MemoryPeak --value pkim-api 2>/dev/null | grep -E '^[0-9]+$' || echo 0) / 1048576)) MB"
  echo "Cadangan  : $(cat "$AKAR/status/cadangan.json" 2>/dev/null || echo "belum pernah")"
  systemctl list-timers pkim-cadangan.timer --no-pager | sed -n 2p
  du -sh "$AKAR/data" "$AKAR/cadangan" 2>/dev/null || true
  free -h
}

case "${1:-}" in
  siapkan) siapkan ;;
  perbarui) perbarui "${2:-}" 2>&1 ;;
  mundur) mundur ;;
  admin) shift; cd "$AKAR/kini/apps/api"; sebagai_pkim node dist/perintah/buat-admin.mjs "$@" ;;
  cadangkan) systemctl start pkim-cadangan && cat "$AKAR/status/cadangan.json" && echo ;;
  status) status ;;
  *) sed -n '2,9s/^# \{0,1\}//p' "$0" ;;
esac
