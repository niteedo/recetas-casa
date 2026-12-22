# Recetas de casa

Recetario, menú semanal y lista de la compra para dos. Web instalable en el móvil, publicada con GitHub Pages y con los datos en Firebase.

- `src/`: la app. `web/`: lo que añade la versión web (Firebase, icono, uso sin conexión). `semilla/`: las recetas iniciales.
- `docs/`: lo que se publica. Se genera con `python3 construye.py`; no se edita a mano.

## 1. Firebase (una vez, unos 10 minutos)

1. En https://console.firebase.google.com, **Crear un proyecto** (por ejemplo `recetas-casa`), sin Google Analytics. El plan gratuito basta.
2. **Authentication**, Comenzar, **Correo electrónico/contraseña**, Habilitar. En **Usuarios**, **Añadir usuario**: un correo y una contraseña para los dos.
3. **Firestore Database**, Crear base de datos, ubicación `eur3`, modo producción. En **Reglas**, pega `firestore.rules` con el correo de ese usuario en lugar de `CORREO-DE-CASA` y pulsa **Publicar**.
4. Rueda dentada, **Configuración del proyecto**, *Tus apps*, icono `</>`. Registra la app y copia el bloque `firebaseConfig` en `web/config.js`: `window.RECETAS_FIREBASE = { … }`. Ejecuta `python3 construye.py` y sube los cambios. No es una clave secreta.

## 2. GitHub Pages

Settings, **Pages**, *Deploy from a branch*, rama `main`, carpeta `/docs`. Con cuenta gratuita, el repositorio tiene que ser público: se ven las recetas iniciales, pero no lo que guardéis en la app.

## 3. En cada móvil

Abre la dirección, entra con el correo y la contraseña de casa y usa **Añadir a pantalla de inicio**. La primera vez aparece **Cargar nuestras recetas**.

## Fotos

Las de archivo son de Wikimedia Commons con licencia libre; el autor y la licencia salen en cada receta y en `src/fotos.js`. Una foto vuestra sustituye a la de archivo.
