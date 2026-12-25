# Фотографии и отображение товаров

Для iPhone 14 использованы оригинальные файлы Apple с прозрачностью. Таблица замен в `src/lib/catalogPhotos.ts` привязана к именам прежних импортированных файлов. Новые фотографии владельца сохраняют приоритет. Для Mac Studio M4 Max используется запасной вид спереди, если у модели пока нет общей фотографии.

## Источники

- [iphone-14-yellow-select-202303.png](https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-14-yellow-select-202303?wid=1440&hei=1440&fmt=png-alpha)
- [iphone-14-midnight-select-202209.png](https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-14-midnight-select-202209?wid=1440&hei=1440&fmt=png-alpha)
- [iphone-14-red-select-202209.png](https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-14-red-select-202209?wid=1440&hei=1440&fmt=png-alpha)
- [iphone-14-starlight-select-202209.png](https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-14-starlight-select-202209?wid=1440&hei=1440&fmt=png-alpha)
- [iphone-14-blue-select-202209.png](https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-14-blue-select-202209?wid=1440&hei=1440&fmt=png-alpha)
- [iphone-14-purple-select-202209.png](https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-14-purple-select-202209?wid=1440&hei=1440&fmt=png-alpha)
- [mac-studio-hero-202503.png](https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/mac-studio-hero-202503?wid=1440&hei=1440&fmt=png-alpha)

## Принцип отображения

Галерея, увеличение, карточки, корзина и сравнение показывают исходные цвета, текстуру и блики. Для непрозрачных фотографий из каталога подготовлены векторные контуры видимой области. Они ограничивают фон и не добавляют освещение, глянец или тонировку. Неизвестные фотографии остаются без маски. Иллюстрации интерактивных категорий на главной обрабатываются отдельно. В 3D iPhone 18 Pro фактура спинки использует цвет исходной фотографии, а рамка и оптика по-прежнему реагируют на свет.

После замены исходников по прежним именам выполнить `node scripts/catalog-outlines.cjs` из корня проекта в среде с установленным sharp. Проверить изменённые границы на светлых деталях и при увеличении, включая ракурсы с крупным планом. Включить в поставку `src/lib/catalogOutlines.json` вместе с соответствующими SVG из `public/catalog/outlines`. Данные о ценах и остатках от этой операции не меняются.

Набор проверок витрины запускается командой `npm run test:storefront`. Для проверки интерфейса использовать локальный каталог.
