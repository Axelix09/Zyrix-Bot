<div align="center">
  <img src="assets/z-m.png" alt="Zyrix Bot" width="220" />

  # Zyrix Bot

  **Bot de WhatsApp modular, divertido y potente, construido sobre la librería Zyrix.**

  <p>
    <a href="https://github.com/Axelix09/Zyrix-Bot"><img src="https://img.shields.io/badge/versión-4.5.0-7c3aed?style=for-the-badge" alt="Versión 4.5.0" /></a>
    <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-18%2B-22c55e?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js 18 o superior" /></a>
    <a href="https://github.com/Axelix09/zyrix"><img src="https://img.shields.io/badge/Zyrix-GitHub-111827?style=for-the-badge&logo=github" alt="Zyrix en GitHub" /></a>
  </p>

  <p>
    <a href="#características">Características</a> ·
    <a href="#instalación">Instalación</a> ·
    <a href="#configuración">Configuración</a> ·
    <a href="#uso">Uso</a>
  </p>
</div>

---

## ¿Qué es Zyrix Bot?

Zyrix Bot es un bot de WhatsApp diseñado para administrar grupos, entretener a la comunidad y ofrecer herramientas útiles desde un sistema de plugins fácil de ampliar.

Su código está organizado por módulos y categorías, con persistencia local, menús interactivos, juegos, economía virtual, descargas y herramientas de moderación.

## Características

| Área | Incluye |
| --- | --- |
| **Grupos** | Bienvenida, despedida, reglas, advertencias, filtros, administración y control de enlaces |
| **Diversión** | Chistes, retos, horóscopo, frases, dados, decisiones, perfiles y comandos sociales |
| **Juegos** | Trivia, ahorcado, banderas, capitales, emojis, memoria, duelos y juegos grupales |
| **Economía** | ZyrixCoins, saldo, banco, trabajos, minería, pesca, apuestas, rankings y premios |
| **Descargas** | TikTok, Instagram, YouTube, Facebook, Twitter/X, Pinterest, libros, APK y más |
| **Multimedia** | Stickers, imágenes, audio, video, GIF, QR y conversión de archivos |
| **Utilidades** | Calculadora, clima, traducción, colores, hashes, UUID, Morse, Base64 y herramientas de texto |
| **Owner** | Diagnóstico, estadísticas, respaldos, difusión, control de comandos y administración avanzada |

## Requisitos

- Node.js **18.17 o superior**.
- FFmpeg para las funciones de conversión multimedia.
- Una cuenta de WhatsApp para vincular el bot.
- Un servidor o computadora que pueda permanecer encendida mientras el bot esté activo.

## Instalación

Clona el repositorio e instala las dependencias:

```bash
git clone https://github.com/Axelix09/Zyrix-Bot.git
cd Zyrix-Bot
npm install
```

Instala FFmpeg si vas a utilizar las funciones multimedia.

En Ubuntu o Debian:

```bash
sudo apt update
sudo apt install -y ffmpeg
```

Inicia el bot:

```bash
npm start
```

En el primer arranque, Zyrix mostrará un código de vinculación o solicitará el número de WhatsApp según la configuración disponible.

## Configuración

La configuración principal está en [`src/config.js`](src/config.js). Allí puedes cambiar el nombre del bot, prefijos, canal, límites de descargas, economía, mensajes de bienvenida y juegos, además de la lista de dueños del bot.

En esa misma lista `duenos` van los números de los creadores, sin el signo `+`:

```js
const duenos = ['TU_NUMERO_SIN_SIGNO', 'TU_SEGUNDO_NUMERO_SIN_SIGNO']
```

El número del bot y el enlace del canal de anuncios también van en [`src/config.js`](src/config.js), junto a los dueños. Las variables opcionales de entorno que quedan:

```bash
export ZYRIX_MARCO="japones"
npm start
```

Las tarjetas del bot alternan entre dos marcos para no repetirse. Si preferís uno fijo, fijalo con `ZYRIX_MARCO`: `japones` o `doble`.

También puedes cambiar la ubicación de la base de datos local:

```bash
export ZYRIX_DATABASE="./database"
npm start
```

### MongoDB (opcional)

Si prefieres guardar los datos en MongoDB, solo agrega la cadena de conexión a tu entorno y no hace falta nada más. Al arrancar, el bot carga el estado de cada store desde la base y sincroniza cada cambio allá, manteniendo además la copia local en `database/` como respaldo:

```bash
export MONGODB_URI="mongodb+srv://usuario:contraseña@cluster.mongodb.net/zyrix_bot"
npm start
```

El nombre de la base sale de la propia URI; si no lo incluye, se usa `zyrix_bot` (configurable con `ZYRIX_MONGODB_DB`). Si MongoDB no está disponible, el bot arranca igual con los archivos locales y reintenta en cada guardado.

La sesión de WhatsApp se guarda en `session/` y los datos modificables en `database/`. Ambos están excluidos del control de versiones.

## Licencia

Zyrix Bot es un producto propietario de Axelix09, distribuido bajo [licencia restrictiva](LICENSE): se permite ejecutarlo sin modificar para uso personal o comunitario no comercial. Está prohibido redistribuirlo, venderlo, publicar versiones modificadas o quitar la marca de agua y los créditos. Para uso comercial o licencias de terceros se requiere autorización escrita del autor.

## Uso

El prefijo predeterminado es `%`:

```text
%menu
%menu juegos
%trivia
%sticker
%ping
```

Para ver la ayuda de un comando concreto:

```text
%menu kick
```

Para buscar comandos:

```text
%buscar descarga
```

Los comandos de grupos requieren que el bot tenga los permisos necesarios. Las funciones de moderación que modifican el grupo normalmente requieren que el bot sea administrador.

## Desarrollo

El proyecto utiliza módulos ES de Node.js y carga los plugins desde `plugins/` de forma recursiva.

Ejecuta las pruebas con:

```bash
npm test
```

Estructura principal:

```text
.
├── assets/       # Imágenes y recursos visuales
├── data/         # Datos fijos para juegos y comandos
├── plugins/      # Comandos agrupados por categoría
├── src/          # Configuración, persistencia, utilidades y scrapers
├── test/         # Pruebas automatizadas
├── index.js      # Punto de entrada del bot
└── package.json  # Dependencias y scripts
```

## Seguridad

Los comandos `eval` y `exec` son herramientas administrativas de alto riesgo porque permiten ejecutar JavaScript o comandos del sistema. Deben mantenerse disponibles únicamente para el dueño y nunca deben exponerse a usuarios normales.

No subas nunca al repositorio la carpeta `session/`, archivos de credenciales, tokens, claves privadas ni bases de datos con información personal. Si una credencial se filtra, revócala y reemplázala inmediatamente.

## Estado del proyecto

Zyrix Bot está en desarrollo activo. La arquitectura de plugins permite añadir comandos sin modificar el núcleo, y el proyecto incluye pruebas para datos, juegos, menú, descargas, reacciones y utilidades.

Si encuentras un bug, abre un issue con:

1. La versión de Node.js.
2. El sistema operativo.
3. El comando que provocó el problema.
4. El mensaje de error completo sin incluir credenciales ni datos privados.

## Créditos

- **Zyrix Bot:** [Axelix09/Zyrix-Bot](https://github.com/Axelix09/Zyrix-Bot)
- **Librería base:** [Axelix09/zyrix](https://github.com/Axelix09/zyrix)

<div align="center">
  <br />
  <strong>Hecho con Zyrix para comunidades de WhatsApp.</strong>
</div>
