# GEN Classic Remastered

**Статус: pre-alpha / R&D.** Независимый браузерный проект, ориентированный на механическую точность классической DotA эпохи Warcraft III и ветки iCCup. Это не готовая игра и не официальный продукт Blizzard, Valve или iCCup.

## Цель
Windows и macOS, клавиатура и мышь, 1×1–5×5, приватные комнаты, классические камера и HUD, высокая частота кадров, улучшенное сглаживание и текстуры без изменения художественного языка. Без установки лаунчера. Бесплатный запуск в пределах квот; платные услуги только после согласования.

## Начать
Node.js 22+, без npm-зависимостей для текущего ядра:

```sh
npm test
```

- [Требования](docs/REQUIREMENTS.md)
- [Архитектура](docs/ARCHITECTURE.md)
- [План](docs/ROADMAP.md)
- [Правила проверки совместимости](docs/PARITY.md)
- [Журнал разработки](CHANGELOG.md)

## Ограничения
Версия целевой карты не подтверждена непосредственно официальным источником. Числовые параметры текущего ядра — тестовые, не значения iCCup. Нет полноценного 3D-движка, героев, сетевой игры или публикации. Не включать проприетарные игровые файлы без разрешения. Концепты с узнаваемыми персонажами остаются локально до проверки прав.

## EN
Independent browser MOBA R&D project: classical gameplay parity, original-style art direction, keyboard/mouse, Windows/macOS, private 1v1–5v5 rooms. This repository is a pre-alpha development scaffold, not a playable remaster. No third-party game assets are bundled. Run npm test for deterministic simulation unit tests. See the Russian design documents for scope, risks and roadmap.
