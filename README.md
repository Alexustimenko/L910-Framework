## Сущности и данные (2 JSON файла)

### 1) Устройства (Devices) — `data/devices.json`

Файл содержит массив устройств (электротехника).

**Поля Device:**
- `id` — string
- `name` — string
- `powerW` — number
- `isPortable` — boolean
- `manufacturedAt` — Date string (ISO)
- `tags` — Array<string>

---

### 2) Схемы (Circuits) — `data/circuits.json`

Файл содержит массив электрических схем/цепей.

**Поля Circuit:**
- `id` — string
- `title` — string
- `voltageV` — number
- `isActive` — boolean
- `createdAt` — Date string (ISO)
- `elements` — Array<string>

---

## Роутинг приложения

### Devices (Устройства)
- `GET /devices` — вернуть список всех устройств  
  Дополнительно: `GET /devices?portable=true|false` — фильтрация по `isPortable`
- `GET /devices/:id` — вернуть устройство по `id`
- `POST /devices` — создать устройство (если body пустой — создаст рандом)
- `PUT /devices/:id` — полностью заменить устройство (идемпотентно)
- `PATCH /devices/:id` — частично обновить (**не идемпотентно**: добавляет `patch_<timestamp>` и `updatedAt`)
- `DELETE /devices/:id` — удалить устройство

### Circuits (Схемы)
- `GET /circuits` — вернуть список всех схем
- `GET /circuits/:id` — вернуть схему по `id`
- `POST /circuits` — создать схему (если body пустой — создаст рандом)
- `PUT /circuits/:id` — полностью заменить схему (идемпотентно)
- `PATCH /circuits/:id` — частично обновить (**не идемпотентно**: добавляет `tick_<timestamp>` в `elements` и `updatedAt`)
- `DELETE /circuits/:id` — удалить схему
