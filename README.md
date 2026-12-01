# Интернет-магазин компьютерных комплектующих «CoreMirea»

Многостраничный адаптивный сайт интернет-магазина компьютерных комплектующих (видеокарты NVIDIA GeForce RTX и AMD Radeon RX, процессоры AMD Ryzen и Intel Core, материнские платы AM5 / LGA 1700, оперативная память DDR5, NVMe SSD, системы охлаждения, блоки питания и корпуса).

## Технологический стек

Проект выполнен **без использования CSS-фреймворков (без Bootstrap)**:
- **HTML5** — семантическая разметка (`header`, `nav`, `main`, `section`, `footer`, `dialog`, `details`/`summary`, `picture`, `srcset`, `sizes`);
- **CSS3 (`css/style.css` + `css/responsive.css`)** — собственная дизайн-система на БЭМ и CSS-переменных, тёмная и светлая темы, подход **Mobile First** (`@media (min-width: ...)`), Flexbox и CSS Grid;
- **JavaScript (`js/store.js`, `js/main.js`, `js/product.js`)** — бизнес-логика, каталог товаров, хранение состояния в `localStorage`;
- **React 18 (`js/react-ui.js`)** — пользовательский интерфейс (панель пользователя в шапке, чат-консультант, живой поиск и фильтрация каталога, личный кабинет и форма заказа).

## Ссылки на проект

- **GitHub Pages:** https://naga1i.github.io/kr4-responsive-shop/
- **Репозиторий:** https://github.com/naga1i/kr4-responsive-shop

## Структура проекта

```text
kr4-responsive-shop/
├── index.html          # Главная (Hero, преимущества, популярные товары, карусель отзывов)
├── catalog.html        # Каталог 12 комплектующих (React: поиск, фильтры, сортировка)
├── configurator.html   # Конфигуратор ПК: 8 слотов, проверка сокетов, расчёт TDP и БП (React)
├── favorites.html      # Избранные товары (React)
├── about.html          # О магазине (история, показатели, принципы работы)
├── contacts.html       # Контакты, режим работы, интерактивная Яндекс Карта и FAQ
├── order.html          # Оформление заказа (React) и таблица условий доставки
├── product.html        # Карточка товара + таблицы характеристик и сравнения видеокарт
├── account.html        # Личный кабинет: история заказов, профиль, бонусы 1% (React)
├── category.html       # Подборка популярных комплектующих
├── css/
│   ├── style.css       # Тёмная/светлая тема, БЭМ-компоненты, карточки, формы, чат, подвал
│   └── responsive.css  # Адаптивная вёрстка Mobile First (360px — 1440px+)
├── js/
│   ├── vendor/         # Локальная сборка React 18 и ReactDOM 18
│   ├── store.js        # Бизнес-логика, база комплектующих, функции цены/скидки/статуса и localStorage
│   ├── main.js         # Бургер-меню, избранное, карусель отзывов, кнопка «Наверх», <dialog> и вывод в консоль
│   ├── product.js      # Заполнение карточки товара по ?id=1..12
│   └── react-ui.js     # Интерфейс пользователя на React 18
├── docs/lighthouse/    # HTML-отчёты и скриншот Lighthouse Accessibility (100/100)
├── images/             # Фотографии комплектующих и адаптивные версии 320w–960w
├── README.md
└── .gitignore
```

## Реализованные возможности

- **Конфигуратор ПК (`configurator.html`):** подбор комплектующих по 8 слотам, проверка совместимости сокетов (`AM5` / `LGA 1700`) с автоподбором платы, расчёт `TDP` и мощности БП, готовые пресеты и списание бонусов `CoreClub`.
- **Избранное (`favorites.html`):** добавление/удаление на карточках и странице товара, живой счётчик в шапке и сохранение в `localStorage`.
- **Бонусная программа CoreClub:** начисление 1% с каждой покупки, списание до 20% заказа с помощью ползунка и числового поля (в `order.html`, `configurator.html` и модальном окне быстрого заказа).
- **Переключатель тёмной и светлой темы** с плавной анимацией иконки и сохранением выбора в `localStorage`.
- **Чат-консультант (слева внизу)** на React и **кнопка «Наверх» (справа внизу)** без стрелок.
- **Адаптивная вёрстка Mobile First** (смартфоны `360px–639px` с бургер-меню, планшеты `640px–959px`, ноутбуки и ПК `960px–1440px+`) и **Responsive Images** (`picture`, `srcset`, `sizes`, `loading="lazy"`).
- **Базовые JS-функции (`js/store.js`):** `formatPrice`, `calculateDiscount`, `getProductStatus`, `getProductSummary` с проверкой вывода результатов в консоль браузера (`js/main.js`).

## Аудит доступности (Lighthouse Accessibility)

Проведён аудит доступности в **Google Lighthouse** для ключевых страниц сайта:
- `index.html`: **100 / 100** (`docs/lighthouse/accessibility-index.report.html`)
- `catalog.html`: **100 / 100** (`docs/lighthouse/accessibility-catalog.report.html`)
- `configurator.html`: **100 / 100** (`docs/lighthouse/accessibility-configurator.report.html`)
- `order.html`: **100 / 100** (`docs/lighthouse/accessibility-order.report.html`)

### Исправленные замечания аудита
- Повышена контрастность бейджа «Скидка» (`.product-card--discount .product-card__badge`: фон `#b45309` с белым текстом, контраст `> 5:1`).
- Повышена контрастность второстепенного текста на недоступных карточках (`.product-card--unavailable`, `--color-muted: #9fa8b8`, `opacity: 0.86`, контраст `> 4.5:1`).

![Скриншот Lighthouse Accessibility 100/100](docs/lighthouse/lighthouse-accessibility.png)
