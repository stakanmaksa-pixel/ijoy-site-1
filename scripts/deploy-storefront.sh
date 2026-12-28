#!/usr/bin/env bash
# На хосте Docker, после git fetch origin main:
# git show "$sha:scripts/deploy-storefront.sh" | bash -s -- /opt/ijoy "$sha"
# Входной поток занят скриптом. Все дочерние команды получают /dev/null.
set -Eeuo pipefail
umask 077

# Reviewed runner with HOSTNAME=0.0.0.0. Keep the Compose/schema/build checks below.
base=ab3d28be2fc80087ca2d17047560f046bdeed8e3
site=https://xn--80aigkc3a.xn--p1ai
logo=/brand/logo-macbook.svg
tmp=
probe=
stage='подготовка'
switching=0

fail() { printf 'Остановлено. %s\n' "$*" >&2; exit 1; }
dc() { "${compose[@]}" "$@"; }
app_id() { dc ps -q app; }
active_image() { docker inspect --format '{{.Image}}' "$(app_id)"; }
uploads_id() {
  docker inspect -f '{{range .Mounts}}{{if eq .Destination "/app/public/uploads"}}{{.Type}}:{{.Source}}{{end}}{{end}}' "$1"
}
up=(up -d --no-deps --no-build --pull never --force-recreate --wait --wait-timeout 180 app)

manual_rollback() {
  printf 'Для ручного отката образа выполните на этом сервере\n'
  printf 'cd %q && docker image tag %q %q &&' "$repo" "$backup" "$tag"
  printf ' %q' "${compose[@]}" "${up[@]}"
  printf '\n'
}

finish() {
  local status=$?
  trap - EXIT
  trap '' HUP INT TERM
  set +e
  if [[ -n $probe ]]; then
    docker stop -t 5 "$probe" >/dev/null 2>&1 || printf 'Проверьте тестовый контейнер %s\n' "$probe" >&2
  fi
  if (( switching )); then
    status=1
    printf 'Проверка выпуска не завершена. Возвращаю предыдущий образ.\n' >&2
    if docker image tag "$backup" "$tag" && dc "${up[@]}" &&
       [[ $(active_image) == "$old" && $(uploads_id "$(app_id)") == "$uploads" ]]; then
      printf 'Предыдущий образ восстановлен. Проверьте %s/\n' "$site" >&2
    else
      printf 'Автоматический откат не подтверждён.\n' >&2
      manual_rollback >&2
    fi
  fi
  if (( status != 0 )); then
    printf 'Выпуск не завершён. Этап — %s. Код %s.\n' "$stage" "$status" >&2
  fi
  if [[ $tmp == /tmp/ijoy-storefront.?????????? ]]; then rm -rf -- "$tmp"; fi
  exit "$status"
}

# Конфигурация сервера может отличаться от Git. Сравниваем именно сервис app
# с работающим контейнером, сначала до сборки, затем перед переключением.
configure_compose() {
  local files file
  local -a paths
  files=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project.config_files"}}' "$cid")
  IFS=, read -ra paths <<< "${files:-$repo/docker-compose.yml}"
  compose=(docker compose -p "$project" --env-file "$repo/.env.docker")
  for file in "${paths[@]}"; do
    case "$file" in
      "$repo"/docker-compose*.yml|"$repo"/docker-compose*.yaml|"$repo"/compose*.yml|"$repo"/compose*.yaml|/opt/ijoy-https/proxy.yml) ;;
      *) fail 'У app нестандартный набор файлов Compose. Нужна проверка пути к конфигурации.' ;;
    esac
    [[ -f $file ]] || fail 'Один из действующих файлов Compose не найден.'
    compose+=(-f "$file")
  done
}

check_running() {
  local actual expected
  [[ $(app_id) == "$cid" ]] || fail 'Контейнер app изменился.'
  [[ $(docker inspect -f '{{.State.Health.Status}}' "$cid") == healthy ]] || fail 'Исходный app не healthy.'
  [[ $(docker image inspect -f '{{.Id}}' "$tag") == "$old" ]] || fail 'Тег app уже указывает на другой образ.'
  [[ -n $uploads && $(uploads_id "$cid") == "$uploads" ]] || fail 'Не подтверждено хранилище фотографий /app/public/uploads.'
  actual=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.config-hash"}}' "$cid")
  expected=$(dc config --hash=app) || fail 'Не удалось вычислить хэш сервиса app. Проверьте docker compose version.'
  [[ -n $actual && ${expected##*[[:space:]]} == "$actual" ]] ||
    fail 'Настройки app на диске не совпали с запущенным контейнером. Переключения не было. Проверьте версии Compose и параметры запуска.'
}

get_public() {
  local code
  code=$(curl -fsS --proto '=https' --connect-timeout 5 --max-time 25 --compressed \
    -H 'Cache-Control: no-cache' -o "$tmp/$2" -w '%{http_code}' "$site$1") || return 1
  [[ $code == 200 ]]
}

check_public() {
  get_public "/?release=$sha" home && grep -Fq "$logo" "$tmp/home" &&
    get_public "$logo?release=$sha" logo && cmp -s "$tmp/logo" "$tmp/src/public$logo"
}

check_http() {
  docker exec "$1" node -e '
    const assert = require("node:assert/strict");
    const fs = require("node:fs");
    const logo = process.argv[1];
    const isolated = process.argv[2] === "isolated";
    const addresses = ["127.0.0.1", require("node:os").hostname()];
    async function health(host) {
      try {
        const r = await fetch("http://" + host + ":3000/api/bot/price-import", {
          signal: AbortSignal.timeout(1500), redirect: "manual"
        });
        await r.arrayBuffer();
        return r.status;
      } catch (e) { return e.cause?.code || e.name; }
    }
    async function read(path) {
      const r = await fetch("http://127.0.0.1:3000" + path, {signal: AbortSignal.timeout(20000), redirect: "error"});
      assert.equal(r.status, 200, path);
      return Buffer.from(await r.arrayBuffer());
    }
    (async () => {
      const deadline = Date.now() + (isolated ? 45000 : 10000);
      let codes;
      do {
        codes = await Promise.all(addresses.map(health));
        if (codes.every(n => n === 405)) break;
        await new Promise(resolve => setTimeout(resolve, 600));
      } while (Date.now() < deadline);
      console.log("HTTP 127.0.0.1 / Docker:", codes.join(" / "));
      assert.deepEqual(codes, [405, 405], "Проверка двух адресов не пройдена");
      const home = await read("/");
      assert.ok(home.includes(logo), "Нет нового логотипа в HTML");
      assert.ok(home.includes("https://t.me/ijoyshop") && home.includes("tel:+79852179135"), "Нет чата или телефона магазина");
      assert.ok((await read(logo)).equals(fs.readFileSync("/app/public" + logo)), "Не совпадает SVG");
      assert.ok((await read("/home/iphone-15-pro.webp")).length > 1000, "Нет фотографии Trade-In");
      if (isolated) return;
      const catalog = await read("/catalog?category=telefony");
      assert.ok(catalog.includes(logo) && catalog.includes("data-card-photo"), "Нет товаров в каталоге телефонов");
    })().catch(e => { console.error(e.message); process.exitCode = 1; });
  ' "$logo" "$2"
}

check_browser_files() {
  local manifest="$tmp/browser.$2"
  # The script is from the exact release, outside the build context.
  docker exec -i "$1" node --input-type=module - "$2" < "$tmp/check-browser-assets.mjs" > "$manifest" || return 1
  [[ -s $manifest ]] || return 1
  printf 'JS и CSS проверены в контейнере (%s).\n' "$2"
}

check_public_files() {
  local name expected extra got meta count=0
  while IFS=$'\t' read -r name expected extra; do
    [[ -z $extra && $name =~ ^[a-zA-Z0-9_~-][A-Za-z0-9_~.-]{0,112}\.(js|css)$ && $expected =~ ^[a-f0-9]{64}$ ]] ||
      { printf 'Ошибка списка JS и CSS.\n' >&2; return 1; }
    meta=$(curl -sS --proto '=https' --connect-timeout 4 --max-time 12 --compressed --max-filesize 8388608 \
      -H 'Cache-Control: no-cache' -o "$tmp/browser.response" -w '%{http_code} %{content_type}' \
      "$site/_next/static/chunks/$name") || return 1
    if [[ $name == *.js ]]; then
      [[ $meta =~ ^200\ (application|text)/(java|ecma)script(\;|$) ]] || {
        printf 'Нет корректного JS по HTTPS. %s — HTTP %.3s\n' "$name" "$meta" >&2; return 1; }
    else
      [[ $meta =~ ^200\ text/css(\;|$) ]] || {
        printf 'Нет корректного CSS по HTTPS. %s — HTTP %.3s\n' "$name" "$meta" >&2; return 1; }
    fi
    got=$(sha256sum "$tmp/browser.response") || return 1
    [[ ${got%% *} == "$expected" ]] || {
      printf 'Не совпадает содержимое файла %s по HTTPS.\n' "$name" >&2; return 1; }
    count=$((count + 1))
  done < "$tmp/browser.live"
  (( count > 0 )) || return 1
  printf 'Сверено файлов JS и CSS по HTTPS — %s.\n' "$count"
}

check_image() {
  # Use the image CMD and its own HOSTNAME, without the shop network, ports or data.
  stage='проверка образа до переключения'
  printf 'Проверяю новый образ отдельно. Основной контейнер продолжает работать.\n'
  probe=$(docker run -d --rm --pull never --network bridge --cap-drop ALL \
    --security-opt no-new-privileges:true --memory 480m --cpus 0.75 \
    -e NEXT_TELEMETRY_DISABLED=1 -e DATABASE_URL=postgresql://offline@127.0.0.1:1/offline "$new")
  check_http "$probe" isolated || fail 'Тест нового образа не пройден. Переключения не было.'
  check_browser_files "$probe" isolated || fail 'JS или CSS нового образа не прошли проверку. Переключения не было.'
  docker stop -t 5 "$probe" >/dev/null
  probe=
  printf 'Проверены оба адреса, главная, контакты, логотип и фото.\n'
}

check_new() {
  local current
  stage='проверка контейнера и хранилища фото'
  current=$(app_id)
  [[ -n $current && $(active_image) == "$new" ]] || fail 'Сервис запустил другой образ.'
  [[ $(uploads_id "$current") == "$uploads" ]] || fail 'У нового приложения другое хранилище фотографий.'
  [[ $(docker inspect -f '{{.State.Health.Status}}' "$current") == healthy ]] || fail 'Новый app не healthy.'
  stage='проверка витрины и каталога'
  check_http "$current" live || fail 'Витрина не прошла проверку в рабочем контейнере.'
  check_browser_files "$current" live || fail 'Новый контейнер не отдаёт обязательные файлы магазина.'
  stage='проверка сайта по HTTPS'
  for attempt in 1 2 3; do
    if check_public && check_public_files; then return 0; fi
    sleep 3
  done
  fail 'Витрина, логотип, JS или CSS по HTTPS не совпадают с выпуском.'
}

sync_sources() {
  local changes branch
  # Образ уже проверен. Не трогаем чужие правки и не откатываем успешный
  # выпуск из-за локального состояния Git. Даже игнорируемые файлы защищены.
  if branch=$(git symbolic-ref --quiet --short HEAD) && [[ $branch == main ]] &&
     changes=$(git status --porcelain --untracked-files=normal) && [[ -z $changes ]] &&
     git merge-base --is-ancestor HEAD "$sha" &&
     git -c core.hooksPath=/dev/null merge --ff-only --no-overwrite-ignore --no-autostash --no-edit "$sha"; then
    printf 'Серверная main соответствует выпуску.\n'
  else
    printf 'Образ уже работает. Синхронизация Git пропущена или не завершена.\n'
    printf 'Версия в %s может отличаться. Сохраните локальные изменения перед ручной синхронизацией.\n' "$repo"
  fi
}

main() {
  [[ $# == 2 && $2 =~ ^[0-9a-f]{40}$ ]] || fail 'Нужны каталог iJoy и полный SHA коммита main.'
  cd -P -- "$1"
  repo=$PWD
  sha=$2
  for cmd in git docker curl cmp grep flock mktemp tar sha256sum; do command -v "$cmd" >/dev/null || fail "Нет программы $cmd."; done
  exec 9<"$repo"
  flock -n 9 || fail 'Выпуск уже выполняется.'
  [[ $(git rev-parse --show-toplevel) == "$repo" && -f .env.docker ]] || fail 'Проверьте каталог и наличие .env.docker.'
  git merge-base --is-ancestor "$base" "$sha" && git merge-base --is-ancestor "$sha" refs/remotes/origin/main ||
    fail 'Указанный коммит не подтверждён в истории main iJoy. Проверьте git fetch origin main.'
  git diff --quiet "$base" "$sha" -- Dockerfile docker-compose.yml prisma/schema.prisma prisma/migrations ||
    fail 'В самом выпуске изменились Dockerfile, Compose или структура базы. Нужен отдельный выпуск.'
  local changes
  changes=$(git -c core.fileMode=false diff --name-only --no-ext-diff --ignore-cr-at-eol "$sha" -- prisma/schema.prisma prisma/migrations) ||
    fail 'Не удалось проверить локальную схему и миграции.'
  if [[ -n $changes ]]; then
    printf 'Отличаются файлы базы на сервере (только имена)\n%s\n' "$changes" >&2
    fail 'Сначала нужно сверить локальные изменения Prisma. Файлы оставлены на месте.'
  fi
  if ! git diff --quiet "$sha" -- docker-compose.yml; then
    printf 'Сохраняю серверный docker-compose.yml. Проверяю настройки работающего app.\n'
  fi

  cid=$(docker ps -q --no-trunc --filter label=com.docker.compose.service=app \
    --filter "label=com.docker.compose.project.working_dir=$repo")
  [[ $cid =~ ^[0-9a-f]{64}$ ]] || fail 'В этом каталоге должен работать ровно один сервис app.'
  project=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$cid")
  tag=$(docker inspect -f '{{.Config.Image}}' "$cid")
  [[ $project =~ ^[a-z0-9][a-z0-9_-]*$ && ${tag%:latest} == "$project-app" ]] || fail 'Неожиданный проект или тег app.'
  configure_compose
  old=$(docker inspect -f '{{.Image}}' "$cid")
  uploads=$(uploads_id "$cid")
  check_running

  tmp=$(mktemp -d /tmp/ijoy-storefront.XXXXXXXXXX)
  trap finish EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM HUP
  git show "$sha:scripts/check-browser-assets.mjs" > "$tmp/check-browser-assets.mjs" || fail 'В выпуске нет проверки интерфейса.'
  [[ -s $tmp/check-browser-assets.mjs ]] || fail 'Пустой файл проверки витрины.'
  get_public / before || fail 'Публичный сайт не отвечает до выпуска.'
  stamp="$(date -u +%Y%m%dT%H%M%SZ)-${tmp##*.}"
  backup="$project-app:rollback-$stamp"
  candidate="$project-app:release-${sha:0:12}-$stamp"
  docker image tag "$old" "$backup"
  manual_rollback

  # Только файлы сборки из Git. В частности, серверные .env.docker,
  # бэкапы и содержимое тома uploads не попадают в контекст Docker.
  mkdir "$tmp/src"
  git archive --format=tar "$sha" -- Dockerfile .dockerignore package.json package-lock.json \
    next.config.ts postcss.config.mjs prisma.config.ts proxy.ts tsconfig.json prisma src public |
    (umask 022; tar -xf - -C "$tmp/src")
  [[ -s $tmp/src/public$logo ]] || fail 'В коммите нет нового знака Айджой.'
  stage='сборка образа'
  printf 'Собираю витрину %s. Пока работает прежний образ.\n' "$sha"
  docker build --target runner --label "org.opencontainers.image.revision=$sha" -t "$candidate" "$tmp/src"
  new=$(docker image inspect -f '{{.Id}}' "$candidate")
  check_image
  stage='повторная проверка текущего приложения'
  check_running
  stage='запуск и проверка Docker Compose'
  switching=1
  docker image tag "$new" "$tag"
  dc "${up[@]}"
  check_new
  switching=0
  printf 'Витрина %s/ проверена. Выпуск %s\n' "$site" "$sha"
  manual_rollback
  sync_sources
  printf 'ГОТОВО. Сайт %s/ обновлён и проверен. Выпуск %.12s\n' "$site" "$sha"
}

main "$@" </dev/null
