#!/usr/bin/env bash
# На хосте Docker, после git fetch origin main:
# git show "$sha:scripts/deploy-storefront.sh" | bash -s -- /opt/ijoy "$sha"
# Входной поток занят скриптом. Все дочерние команды получают /dev/null.
set -Eeuo pipefail
umask 077

base=169216ccc74f9c7361b6a4eff6456c966e2816cc
site=https://xn--80aigkc3a.xn--p1ai
logo=/brand/logo-macbook.svg
tmp=
switching=0

fail() { printf 'Остановлено. %s\n' "$*" >&2; exit 1; }
dc() { "${compose[@]}" "$@"; }
app_id() { dc ps -q app; }
active_image() { docker inspect --format '{{.Image}}' "$(app_id)"; }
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
  if (( switching )); then
    status=1
    printf 'Проверка выпуска не завершена. Возвращаю предыдущий образ.\n' >&2
    if docker image tag "$backup" "$tag" && dc "${up[@]}" && [[ $(active_image) == "$old" ]]; then
      printf 'Предыдущий образ восстановлен. Проверьте %s/\n' "$site" >&2
    else
      printf 'Автоматический откат не подтверждён.\n' >&2
      manual_rollback >&2
    fi
  fi
  if [[ $tmp == /tmp/ijoy-storefront.?????????? ]]; then rm -rf -- "$tmp"; fi
  exit "$status"
}

# Не подменяем параметры действующей службы при пересоздании контейнера.
# Сравниваем только хэш Compose, не выводим переменные окружения.
check_running() {
  local actual expected
  [[ $(app_id) == "$cid" ]] || fail 'Контейнер app изменился.'
  [[ $(docker inspect -f '{{.State.Health.Status}}' "$cid") == healthy ]] || fail 'Исходный app не healthy.'
  [[ $(docker image inspect -f '{{.Id}}' "$tag") == "$old" ]] || fail 'Тег app уже указывает на другой образ.'
  actual=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.config-hash"}}' "$cid")
  expected=$(dc config --hash=app)
  [[ -n $actual && ${expected##* } == "$actual" ]] || fail 'Конфигурация Compose отличается от запущенной. Проверьте проект и версию Compose.'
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

check_new() {
  local current
  current=$(app_id)
  [[ -n $current && $(active_image) == "$new" ]] || fail 'Сервис запустил другой образ.'
  [[ $(docker inspect -f '{{.State.Health.Status}}' "$current") == healthy ]] || fail 'Новый app не healthy.'
  docker exec "$current" node -e '
    const assert = require("node:assert/strict");
    const fs = require("node:fs");
    const logo = process.argv[1];
    async function read(path) {
      const r = await fetch("http://127.0.0.1:3000" + path, {signal: AbortSignal.timeout(20000), redirect: "error"});
      assert.equal(r.status, 200, path);
      return Buffer.from(await r.arrayBuffer());
    }
    (async () => {
      assert.ok((await read("/")).includes(logo), "Нет нового логотипа в HTML");
      assert.ok((await read(logo)).equals(fs.readFileSync("/app/public" + logo)), "Не совпадает SVG");
      const catalog = await read("/catalog?category=telefony");
      assert.ok(catalog.includes(logo) && catalog.includes("data-card-photo"), "Нет товаров в каталоге телефонов");
      assert.ok((await read("/home/iphone-15-pro.webp")).length > 1000, "Нет фотографии Trade-In");
    })().catch(e => { console.error(e.message); process.exitCode = 1; });
  ' "$logo"
  for attempt in 1 2 3; do
    if check_public; then return 0; fi
    sleep 3
  done
  fail 'Витрина или файл логотипа по HTTPS не совпадают с выпуском.'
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
    printf 'Автоматическая синхронизация Git пропущена или не завершена. Образ уже работает.\n'
    printf 'Перед новой сборкой сохраните свои изменения, проверьте main и выполните\n'
    printf 'git -C %q merge --ff-only --no-overwrite-ignore %q\n' "$repo" "$sha"
  fi
  printf 'Дальше обновляйте main только fast-forward и выпускайте выбранный SHA этим скриптом. Git сам по себе работающий образ не меняет.\n'
}

main() {
  [[ $# == 2 && $2 =~ ^[0-9a-f]{40}$ ]] || fail 'Нужны каталог iJoy и полный SHA коммита main.'
  cd -P -- "$1"
  repo=$PWD
  sha=$2
  for cmd in git docker curl cmp grep flock mktemp tar; do command -v "$cmd" >/dev/null || fail "Нет программы $cmd."; done
  exec 9<"$repo"
  flock -n 9 || fail 'Выпуск уже выполняется.'
  [[ $(git rev-parse --show-toplevel) == "$repo" && -f .env.docker ]] || fail 'Проверьте каталог и наличие .env.docker.'
  git merge-base --is-ancestor "$base" "$sha" && git merge-base --is-ancestor "$sha" refs/remotes/origin/main ||
    fail 'Указанный коммит не подтверждён в истории main iJoy. Проверьте git fetch origin main.'
  git diff --quiet "$base" "$sha" -- Dockerfile docker-compose.yml prisma/schema.prisma prisma/migrations &&
    git diff --quiet "$sha" -- docker-compose.yml prisma/schema.prisma prisma/migrations ||
    fail 'Для изменений Compose, схемы или миграций нужен отдельный выпуск.'

  cid=$(docker ps -q --no-trunc --filter label=com.docker.compose.service=app \
    --filter "label=com.docker.compose.project.working_dir=$repo")
  [[ $cid =~ ^[0-9a-f]{64}$ ]] || fail 'В этом каталоге должен работать ровно один сервис app.'
  project=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$cid")
  tag=$(docker inspect -f '{{.Config.Image}}' "$cid")
  [[ $project =~ ^[a-z0-9][a-z0-9_-]*$ && ${tag%:latest} == "$project-app" ]] || fail 'Неожиданный проект или тег app.'
  compose=(docker compose -p "$project" --env-file "$repo/.env.docker" -f "$repo/docker-compose.yml")
  old=$(docker inspect -f '{{.Image}}' "$cid")
  check_running

  tmp=$(mktemp -d /tmp/ijoy-storefront.XXXXXXXXXX)
  trap finish EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM HUP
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
  printf 'Собираю витрину %s. Пока работает прежний образ.\n' "$sha"
  docker build --target runner --label "org.opencontainers.image.revision=$sha" -t "$candidate" "$tmp/src"
  new=$(docker image inspect -f '{{.Id}}' "$candidate")
  check_running
  switching=1
  docker image tag "$new" "$tag"
  dc "${up[@]}"
  check_new
  switching=0
  printf 'Витрина %s/ проверена. Выпуск %s\n' "$site" "$sha"
  manual_rollback
  sync_sources
}

main "$@" </dev/null
