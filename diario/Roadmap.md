---
tags: [roadmap]
---
# 🗺️ Roadmap

Regla: se trabaja **una fase cada vez** y no se pasa a la siguiente hasta que David la comprueba.

Leyenda: `[x]` hecho · `[ ]` pendiente · `[/]` empezado

---

## ✅ Fase 1 · Necesario — *terminada 2026-10-09*

- [x] Inicio de sesión con Google → [[Decisiones#Login solo con Google]]
- [x] Quitar el usuario y contraseña de la entrada (era una Basic Auth de un despliegue antiguo atascado)
- [x] Optimizar la web (el build fallaba y Vercel servía una versión vieja; lecturas a Redis deduplicadas)
- [x] Registrar entreno con los datos de Strava a mano: nombre, distancia, ritmo medio, tiempo en movimiento, desnivel +, altitud máx., pasos. Quitada la captura.
- [x] *Extra:* «¿Cómo te has sentido?» al registrar → la IA ajusta la rutina → [[Decisiones#Sensaciones para la IA]]
- [x] *Extra:* IA con base científica: diagnóstico de estado de forma (Selye, Banister, ACWR, checklist de Helms) → [[Estudio entrenamiento]]
- [x] *Extra:* investigación ampliada: tope por sesión (Frandsen 2025), enfermedad, semáforo de dolor, afinamiento → [[Estudio entrenamiento#9. Evidencia ampliada (búsqueda del 2026-10-09)]]
- [x] *Extra:* fallos de seguridad y datos (secreto de sesión, escrituras simultáneas en Redis)

Detalle en [[2026-10-09]].

---

## ✅ Fase 2 · Importante — *hecha 2026-10-09, comprobada 2026-10-10* → [[Decisiones#Amigos, sesiones compartidas y mapas]]

- [x] Añadir amigos: **buscar perfiles** por nombre o @usuario con **solicitud de amistad** (el código de amigo sigue sirviendo)
- [x] Sección de sesiones de amigos: «Actividad de tus amigos» (14 días)
- [x] Sesiones compartidas: al registrar, «¿Con quién has entrenado?» → sale «👥 con Ana» y a Ana le aparece para añadirla a sus entrenos
- [x] Imagen de la sesión: **el mapa** del recorrido (Strava, GPX, TCX y FIT) en una página de detalle nueva

---

## 🔮 Fase 3 · Futuro

### Perfil — *hecho 2026-10-09, comprobado 2026-10-10* → [[Decisiones#Perfil con pestañas]]
- [x] Mejores tiempos
- [x] Sesiones recientes
- [x] Apartados Running y Fuerza
- [x] Apartado con todas las sesiones hechas
- [x] Tabla de mejora con medias a partir de los datos
- [x] Ver la preparación (plan) que estás haciendo
- [x] Logros
- [x] Modificación del perfil (promedios)

### Hacer aplicación — *PWA hecha 2026-10-09, pendiente de comprobar* → [[Decisiones#App instalable (PWA) y repaso móvil]]
- [x] App instalable (PWA): icono, pantalla completa, atajos, pantalla sin conexión, aviso «Instala PaceLab»
- [x] Diseño móvil revisado con capturas: desbordes arreglados, botones y tablas ajustados
- [x] Instalada en el iPhone de David desde Safari (2026-10-09)
- [-] ~~App nativa~~: descartada, David tiene iPhone y no tiene Mac (compilar en la nube exigiría Apple Developer, 99 $/año)
- [x] **Pasos y calorías** de Salud del iPhone con un atajo de Atajos → [[Decisiones#Pasos y calorías del iPhone (atajo)]]
- [x] Ampliar el atajo con VFC, pulso en reposo y sueño (para el diagnóstico de la IA) — *hecho 2026-10-11; falta que David añada los pasos al atajo* → [[Decisiones#VFC, pulso en reposo y sueño]]

### Carrera objetivo — *hecho 2026-10-09* → [[Decisiones#Recorrido de la carrera]]
- [x] Subir el recorrido de la carrera (.kmz, .kml, .gpx) → mapa con salida, meta y avituallamientos, distancia y desnivel
- [-] ~~Adjuntar PDFs de la carrera~~: descartado, no hace falta
- [x] Más de un plan → **temporada**: carreras secundarias B (a tope) y C (como entreno) dentro del plan de la principal → [[Decisiones#Temporada con varias carreras]]

### IA / ciencia (salido del estudio)
- [x] Carga por sRPE (RPE × minutos) cuando no hay FC — *ya existía en `load.ts`*
- [x] El planificador aplica también el tope por sesión de Frandsen: la tirada larga sube como mucho un 10 % (mín. 0,5 km)
- [x] Desacople aeróbico (Pa:FC) en tiradas largas, con los streams de Strava — *hecho 2026-10-18, pendiente de comprobar con una tirada real* → [[Decisiones#Desacople aeróbico]]
- [x] VFC (HRV) diaria si se conecta con la app de Salud (con el atajo, 2026-10-11)

### Experiencias de la app — *hecho 2026-10-09, comprobado 2026-10-10* → [[Decisiones#Etiquetas y repetición del recorrido]]
- [x] Flyover estilo Strava con la ruta seguida (repetición animada en 2D, cámara que sigue al corredor)
- [x] Etiquetas: nuevo récord, primer 5K/10K…, carrera más larga, más desnivel, mejor ritmo del mes, mayor carga

---

## 🏋️ Fase 4 · Fuerza tipo Hevy — *alcance decidido 2026-10-10* → [[Decisiones#Fuerza tipo Hevy]]

Idea: la fuerza deja de ser un añadido del plan de carrera. Cada uno monta las rutinas que quiera con el material que tenga (gimnasio, mancuernas en casa, una kettlebell o sin peso), las registra en vivo como en Hevy y puede pedirle a la IA un programa de fuerza, solo o encajado con su plan de carrera. Sirve también para quien no corre.

Base: [[Estudio entrenamiento#6. La Pirámide de Entrenamiento (Helms, Valdez, Morgan)]], [[Estudio entrenamiento#7. Fuerza para corredores]], [[Estudio entrenamiento#9.6 Fuerza para corredores]] y el libro de Helms (Niveles 2-4, guía rápida y modelos de progresión), más una búsqueda nueva → §10 del estudio.

### 4.1 · Catálogo de ejercicios y material — *hecho y comprobado 2026-10-10* → [[Decisiones#Catálogo de ejercicios y material]]
- [x] Base de datos de ejercicios de todo tipo: barra, mancuernas, kettlebell, máquinas, poleas, bandas, peso corporal, pliometría; con músculos, material, imágenes e instrucciones en español
- [x] Ejercicios propios (crear los que falten)
- [x] Mi material: lugares («Casa: mancuernas hasta 20 kg y kettlebell 16 kg», «Gimnasio», «Sin material»)
- [x] Buscar y filtrar por músculo y material

### 4.2 · Rutinas y entreno en vivo — *hecho 2026-10-10 con el diseño de Hevy que pidió David, comprobado* → [[Decisiones#Rutinas y entreno en vivo]]
- [x] Crear, editar, duplicar y borrar rutinas, y carpetas (hechas 2026-10-10)
- [x] Empezar entreno (vacío o desde rutina): series con «anterior», kg, repeticiones, RIR y ✓; tipos de serie (calentamiento, normal, descendente, al fallo)
- [x] Temporizador de descanso, superseries y notas por ejercicio — *superseries y notas hechas 2026-10-10, pendientes de comprobar* → [[Decisiones#Superseries, notas y carpetas]]
- [x] Se guarda como actividad de fuerza (cuenta en la carga, el feed y los logros)

### 4.3 · Progreso — *hecho y comprobado 2026-10-10* → [[Decisiones#Progresión doble y récords de fuerza]]
- [x] Por ejercicio: 1RM estimado, mejor serie, volumen, historial y récords — *en la ficha de cada ejercicio; pendiente de comprobar* → [[Decisiones#Progreso por ejercicio]]
- [x] Progresión doble: peso y repeticiones propuestos al empezar — *pendiente de comprobar*
- [x] Series por músculo a la semana y mapa de músculos (portada de Fuerza) → [[Decisiones#Series por músculo, medidas y discos]]
- [x] Medidas corporales (peso, % de grasa, perímetros) y calculadora de discos

### 4.4 · Entrenador IA de fuerza (chat)
- [x] En el plan: «Fuerza con IA» (material + lo que sabe hacer) → rutinas base y fuerza por tipo que el plan coloca solas → [[Decisiones#Fuerza con IA en el plan]]
- [x] Chat de fuerza también para quien no corre (sección Fuerza) — *hecho 2026-10-10, pendiente de comprobar en producción* → [[Decisiones#Chat con el entrenador de fuerza]]
- [x] Con plan de carrera: encaja la fuerza en el plan (hasta 4 días; pierna, posterior + pliometría, superior + core; nunca antes de la tirada larga o de una sesión clave)
- [x] El planificador usa las rutinas del usuario (por zona) y plantillas distintas por tipo; hasta 3 días → [[Decisiones#Fuerza del plan con tus rutinas]]

### 4.5 · Usuarios que solo hacen fuerza — *hecho 2026-10-10, pendiente de comprobar* → [[Decisiones#Usuarios que solo hacen fuerza]]
- [x] Alta sin carrera ni plan de running; Inicio y menú según lo que haga cada uno

---

## ⚡ Repaso de rendimiento y sin emojis — *hecho 2026-10-10, pendiente de comprobar* → [[Decisiones#Sin emojis y app más rápida]]
- [x] Quitar todos los emojis: iconos SVG propios (`components/icons.tsx`)
- [x] Gráficas sin Recharts (SVG propio): unos 400 KB menos de JS en Inicio, Perfil, Estadísticas y rutinas
- [x] Lista de ejercicios en el JS en caché en vez de en cada página (Ejercicios 211 → 66 KB, Entreno 183 → 39 KB)
- [x] Caché de navegación de 30 s y precarga de páginas en el service worker
- [-] ~~Mover Vercel y Redis a Europa~~: descartado, la base de Upstash en Europa no tiene plan gratis en Vercel y David prefiere seguir gratis en iad1

## 🛠️ Fase 5 · Arreglos que pidió David (2026-10-11) — *hechos los 9, pendientes de comprobar en el iPhone*
1. [x] **Atajo de pasos automático**: que se actualice solo y que, si un día no se ejecuta, ese día no se pierda (cada envío manda los últimos 7 días) — *hecho, falta que David cambie el atajo* → [[Decisiones#Atajo de pasos con 7 días]]
2. [x] **Arreglar el logo**: dentro de la app salía un triángulo de un pico (texto «▲»); ahora las montañas de dos picos del icono en la barra y en «Entrar» (`LogoMark`) — *hecho 2026-10-11*
3. [x] **Perfil en el móvil**: quitar la barra de desplazamiento de las pestañas (Resumen, Running, Fuerza, Actividades…) — *hecho 2026-10-11: rejilla de 4 columnas en el móvil (todas a la vista), fila en el ordenador; «Editar perfil» se acorta a «Editar»*
4. [x] **Plan con fuerza**: que ponga todos los días de carrera que necesite (p. ej. 5) más los días de fuerza elegidos (p. ej. 3); ahora solo pone 3 de fuerza y 3 de correr — *hecho 2026-10-11: la IA del ajuste diario quitaba días de correr («evitar sobrecarga»); ahora solo puede quitar sesiones con diagnóstico descargar o recuperar. David pulsa «↻ Adaptar con mis datos» para recuperar los días quitados* → [[Decisiones#La IA no quita días de entreno]]
5. [x] **Un plan con dos carreras** (p. ej. 25 de noviembre y abril): que se ajuste a las dos — *hecho 2026-10-11: carreras «A · Otro objetivo» en la Temporada, con su propio tramo* → [[Decisiones#Temporada con varios objetivos]]
6. [x] **Plan en el móvil**: hay un espacio negro abajo — *hecho 2026-10-11: franja negra bajo la barra de abajo al llegar al final (o al rebotar) en el iPhone instalado; el color de la barra sigue por debajo. Pendiente de comprobar en el iPhone*
7. [x] **Quitar las barras de desplazamiento en todo el móvil** — *hecho 2026-10-11: barras ocultas en el móvil (se sigue deslizando) y las 4 tablas que se desplazaban de lado (Estadísticas ×2, tabla de mejora del perfil, comparación con un amigo) caben en la pantalla, con las columnas secundarias desde tableta. Todas las páginas sin desborde a 360 px*
8. [x] **Carreras de «Cruzando la meta»**: traer las carreras que van saliendo, con los detalles y el archivo del recorrido que publican — *hecho 2026-10-11* → [[Decisiones#Carreras de Cruzando la Meta]]
9. [x] **Tirar para actualizar**: al bajar la pantalla, botón de actualizar para coger los cambios de la web sin cerrar y abrir la app — *hecho 2026-10-11* → [[Decisiones#Tirar para actualizar y aviso de versión nueva]]

## 🐞 Fallos que vio David (2026-10-11)
- [x] **«Borrar del historial» no funcionaba**: el plan sí se borraba, pero al volver a Planes se veía la lista de antes (caché del navegador). Arreglado en todas las acciones que guardan y redirigen (terminar plan, borrar rutina, ejercicio propio, guardar entreno…) — *hecho 2026-10-11, pendiente de comprobar*
- [x] **Deshacer «No puedo ese día»** si se pulsa sin querer: aviso con botón «Deshacer» en Inicio, Plan y Perfil hasta el día siguiente — *hecho 2026-10-11, pendiente de comprobar* → [[Decisiones#Deshacer «No puedo ese día»]]
- [x] **Fuerza por grupos**: en Perfil, «Tipo de fuerza»: general (cuerpo entero, se corre todos los días) o por grupos (pecho, espalda, pierna; el día de pierna no se corre, dos días antes de la tirada larga) — *hecho 2026-10-11, pendiente de comprobar* → [[Decisiones#Fuerza por grupos]]
- [x] **Perfil más recogido en el móvil**: fuera el título «Tu perfil» y «Cerrar sesión» (está en Más); Logros es un trofeo en la barra de arriba, junto a Amigos; Editar, un lápiz en la tarjeta del nombre; y las pestañas (Resumen, Running, Fuerza, Entrenos, Salud) dentro de esa misma tarjeta. Arreglado el desborde lateral de Editar (el desplegable de tipo de fuerza era muy ancho) — *hecho 2026-10-11, pendiente de comprobar*
- [x] **Foto de perfil** (subir, cambiar o quitar; sale en Amigos) — *hecho 2026-10-11, pendiente de comprobar*
- [x] **Foto en los entrenos** (al registrar o desde la ficha; en Amigos sale como publicación con la foto grande) — *hecho 2026-10-11, pendiente de comprobar*
- [x] **Semana del 12 sin lunes a jueves**: eran días marcados como «no puedo»; quitar el día ahora devuelve las sesiones, se ven en su semana y «No puedo ese día» pide confirmación — *hecho 2026-10-11*
- [x] **«↻ Adaptar con mis datos» no parecía hacer nada**: sí recalculaba, pero sin aviso. Ahora pone «Adaptando…» y dice qué ha cambiado (VDOT, km, días) o que sale igual, y que la IA lo está ajustando — *hecho 2026-10-18, pendiente de comprobar* → [[Decisiones#Respuesta de «Adaptar con mis datos»]]

- [x] **Teclado del iPhone (2026-10-20)**: con el teclado abierto (o recién cerrado) la barra de abajo flotaba en medio, la de arriba se iba bajo la hora y el descanso del entreno tapaba las series. Ahora la barra de abajo se oculta, lo de arriba sigue a la parte visible y el descanso pasa a la cabecera del entreno — *hecho 2026-10-20, pendiente de comprobar en el iPhone* → [[Decisiones#Teclado del iPhone y barras fijas]]
- [x] **Sección Sueño** en «Más»: a qué hora despertarse por ciclos de 90 min, o a qué hora acostarse — *hecho 2026-10-12, pendiente de comprobar*

## 💾 Copias de seguridad (2026-10-12) → [[Decisiones#Copias de seguridad]]
- [x] Copia diaria cifrada a un repo privado de GitHub (cron de Vercel a las 3:00 UTC), 30 días de diarias + una mensual; script para abrirla y restaurarla — *código hecho 2026-10-12*
- [x] David crea el repo privado, el token y las 4 variables en Vercel y guarda BACKUP_SECRET aparte — *hecho 2026-10-12*
- [x] Primera copia desde Vercel → Settings → Cron Jobs → Run: `diarias/2026-10-12.rio` (7 claves) — *hecho 2026-10-12*
- [x] David abre la copia en su PC con el script y su BACKUP_SECRET guardada: funciona — *hecho 2026-10-12*

## 📲 Fase 6 · Compartir la app (2026-10-12) → [[Decisiones#iPhone por enlace, Android por Play Store]]
**iPhone (David y sus amigos): enlace web + atajo, sin App Store (99 €/año)**
- [x] 6.1 Atajo compartido por enlace de iCloud (copia sin clave, comprobada descargándola) — *hecho 2026-10-12*
- [x] 6.2 En Perfil → Salud: «Copiar mi clave» + «Instalar el atajo» + pegar la clave + las dos automatizaciones; la guía para crearlo a mano queda en un desplegable — *hecho 2026-10-12, pendiente de comprobar*
- [x] 6.3 Bienvenida en Safari: ya la hace el aviso «Instala Run-In-Out» (en iPhone, Compartir → Añadir a pantalla de inicio). Al pasar el enlace: abrirlo en Safari, no dentro de WhatsApp/Instagram

**Android: Google Play (25 $ una vez)**
- [x] 6.4 Android Studio en el PC de David; Capacitor 8 con la app actual dentro (`app.runinout`, carga run-in-out.vercel.app); APK de prueba funcionando en el emulador — *hecho 2026-10-12*
- [x] 6.5 Entrar con Google desde la app (pestaña del sistema y vuelta a la app con código de un solo uso) — *hecho y probado en el emulador 2026-10-12*
- [x] 6.6 Health Connect: pasos, calorías, pulso en reposo, VFC y sueño al abrir la app (sin atajos) — *hecho 2026-10-12: permisos y lectura probados en el emulador (sin datos); falta probarlo con datos reales en un Android*
- [-] ~~6.7 Prueba cerrada en Play y publicación~~ — *pasa a la Fase 9 (2026-10-30)*

## 🚀 Fase 9 · Publicar en Google Play (lo base) — *decidido 2026-10-30: primero lo necesario para estar en Play; lo demás, actualizaciones* → [[Decisiones#Publicar en Google Play: lo base]]

**Lo hago yo (código y textos)**
- [x] Página pública para borrar la cuenta sin la app (Play pide un enlace): qué se borra y cómo pedirlo — *hecho 2026-10-30: https://run-in-out.vercel.app/borrar-cuenta (5 idiomas; enlazada desde la política de privacidad)*
- [x] En la app de Android, sin la pantalla Premium ni nada de pagar hasta tener Google Play Billing (Play no deja anunciar pagos fuera de Play) — *hecho 2026-10-30: «Premium» no sale en «Tú» ni en el menú dentro de la app de Android*
- [x] En la app de Android, sin lo que es solo del iPhone (instalar en la pantalla de inicio, atajo de Salud) — *revisado 2026-10-30: ya estaba (guía del atajo oculta y Health Connect en su lugar; el aviso de instalar y el de notificaciones no salen en la app)*
- [x] Versión de publicación: `versionCode`/`versionName`, AAB firmado con la clave de subida (fuera del repo) y comprobado en el emulador — *hecho 2026-10-30: versión 1.0 (código 1), `Zancavolt-1.0.aab` en el Escritorio, firmado con la clave de subida (CN=Run-In-Out); el APK de publicación abre bien en el emulador (Android 17)*
- [x] Ficha de la tienda en español e inglés: nombre, descripción corta (80) y larga (4.000), icono 512×512, imagen destacada 1024×500 y capturas del móvil — *hecho 2026-10-30: textos en [[Google Play]]; imágenes, 7 capturas por idioma y el AAB en `Escritorio/Zancavolt-Play/`*
- [x] Textos para los formularios de Play Console: seguridad de los datos, Health Connect (por qué cada dato), servicio en primer plano de ubicación (GPS) y vídeo del GPS grabado en el emulador — *hecho 2026-10-30: todo en [[Google Play]] (también acceso a la app, clasificación, público y anuncios). El vídeo lo graba David en su móvil (el emulador no tiene GPS real ni cuenta)*

**Lo haces tú (Play Console)**
- [ ] Crear en la app una cuenta solo para los revisores de Google (correo y contraseña, con plan y algún entreno); sus datos, solo en Play Console
- [ ] Grabar el vídeo del GPS en tu móvil (pasos en [[Google Play]]) y subirlo a YouTube como «oculto»
- [ ] Rellenar los formularios con esos textos: seguridad de los datos, clasificación de contenido, público objetivo, anuncios (no), Health Connect y servicio en primer plano
- [ ] Prueba cerrada: subir el AAB, invitar a 12 personas (correo de Google) y que sigan apuntadas 14 días seguidos
- [ ] Pedir el acceso a producción y publicar

## 🧪 Pruebas con 1.000 usuarios (lo pidió David 2026-10-31) → [[Decisiones#Pruebas con 1.000 usuarios]]

Usuarios ficticios solo en local (`scripts/pruebas/usuarios.ts`: perfiles, objetivos, idiomas, historial y casos raros) y recorrido de 16 pantallas por usuario (`scripts/pruebas/recorrido.mjs`): 15.980 páginas.

- [x] El plan se rompía con un solo día disponible (15 usuarios sin plan) — *arreglado 2026-10-31*
- [x] En las semanas de descarga la tirada larga subía (salía de la más larga del historial, no del plan): 117 usuarios — *arreglado 2026-10-31*
- [x] Con muy poco volumen, la sesión de calidad tenía 5 km fijos y se comía la semana — *arreglado: como mucho un 30 % de la semana*
- [x] Una carrera A pocos días antes de la principal hacía desaparecer la principal del plan — *arreglado: se queda en su día con un aviso*
- [x] El reajuste automático con IA al abrir el Plan se cortaba a veces (prerender) — *arreglado: lo lanza el navegador al abrir el plan (`AutoAdapt`)*
- [x] Guardar dos veces a la vez el mismo usuario fallaba en local (EPERM en Windows) — *arreglado (solo afectaba a local)*
- [x] El Plan de un objetivo lejano pesaba 1,5 MB — *bajado a la mitad: las semanas lejanas se ven resumidas*
- [x] Recorrido completo después de arreglar: 0 páginas con error, 0 errores del servidor (media 150 ms, la más lenta 0,7 s)
- [x] Principiantes: el paso de correr-caminar a correr hacía saltar las sesiones (de 4,5 a 8-11 km) y un «principiante» con mucho volumen recibía correr-caminar y tiradas de 24 km a la vez — *arreglado 2026-10-31 (David dijo «sí»): correr-caminar solo si corre menos de 20 km/semana; las 4 semanas siguientes las sesiones suben poco a poco; calentamiento y vuelta a la calma de 1 km en sesiones cortas*
- [x] Segunda tanda (semillas 12345, 777, 4242, 99 y 2026: 5.000 usuarios): un rodaje suave de 30 km con la tirada limitada a 7 km (con pocos días el volumen sobrante iba todo a él) — *arreglado: nunca más largo que la tirada*
- [x] Se podía añadir una carrera B o C el mismo día que la principal (dos carreras ese día) — *arreglado: la app no lo deja y el plan ignora las que ya hubiera*
- [x] Recorrido de pantallas con otra tanda (semilla 777): 16.007 páginas sin errores — *2026-10-31*
- [x] Planes sin tiempo (menos semanas de las recomendadas y corre poco o empieza): solo rodajes suaves y la tirada, sin series ni ritmos de carrera, con una nota que lo explica — *arreglado 2026-10-31 (David: «arréglalo»)*
- [x] Recorrido de pantallas tras estos cambios (semilla 4242): 16.013 páginas sin errores — *2026-10-31*
- [x] De paso: quien hacía correr-caminar podía recibir la segunda sesión de calidad de la semana (no lo comprobaba) — *arreglado*
- [x] Un reajuste de la IA que falla gastaba un uso del límite del día — *arreglado 2026-11-01: el intento fallido se devuelve (`refundAiUse`); no se reintenta en cada visita porque queda apuntado como hecho ese día*
- [x] Acciones (guardar formularios) con muchos usuarios — *2026-11-03: `scripts/pruebas/acciones.mjs` (registrar, medida, saltar y deshacer, bloquear y liberar, rehacer el plan, fuerza, borrar y 5 medidas a la vez): 1.000 usuarios, 12.951 acciones, 0 errores del servidor y nada perdido*
- [x] Casos de uso de principio a fin (2026-11-04, David: «sigue haciendo casos de uso con la app»): `scripts/pruebas/casos.mjs` con siete personas (novata, lesionado, solo fuerza, temporada, inglés, francés y amigos): 149 comprobaciones, 0 problemas tras los arreglos
- [x] Prueba larga de casos de uso (2026-11-04, David: «que el test dure 1 h o algo más»): `CASOS_MIN=65`, rondas de 16 personas a la vez con datos al azar: 710 rondas, 11.360 personas, 244.950 comprobaciones; 1 fallo (guardado local en Windows: 5 reintentos no bastaron con `users.json` ocupado; subidos a 12; en producción va en Redis)
- [x] Segunda tanda de casos (2026-11-04, David: «sigue haciendo más casos»): 14 personas y 295 comprobaciones (importar un GPX, editarlo y ponerle foto; atajo de Salud con su clave; fuerza por grupos con lugares, ejercicio propio y EMOM; errores que tienen que salir; cambiar de plan y de idioma a catalán y portugués; memoria de la IA; borrar la cuenta): 0 problemas tras los arreglos
- [x] Lo encontrado en la segunda tanda — *arreglado 2026-11-04*: **al borrar la cuenta se quedaban las series de GPS** (su recorrido con horas: ahora se borran); los avisos del plan («Objetivo ambicioso…», «Lesiones indicadas…», «Quedan N semanas…») solo en español (tabla de traducción con prueba); la respuesta de la API de Salud al atajo del iPhone, siempre en español
- [x] Lo encontrado con los casos de uso — *arreglado 2026-11-04*: el menú provisional (mientras carga) salía en español a quien usa otro idioma (ahora sin textos); los motivos de «Estado de forma» solo en español y con punto decimal (tabla de traducción con prueba); la zona «Carrera» del día de la carrera sin traducir; el título oculto «Perfil»; los nombres de los 7 estiramientos del descanso en ca/pt/fr; «Recomendado: 0–0 · Por encima del rango» en el esfuerzo de quien acaba de empezar; la predicción «23:41 más lento que hace un mes» a quien acaba de empezar (ahora empieza en su primera carrera); «1 carreras»; y el borrado de usuarios de prueba no quitaba sus series de GPS (quedaban 4.022 archivos)
- [x] Ronda grande (2026-11-03, David: «sigue haciendo más pruebas con más usuarios»): reglas con 12.000 usuarios (semillas 101, 202 y 505), acciones con 2.000 a la vez (34.014 acciones, ya con objetivos, entreno al momento y «Grabar con GPS» con su serie) y recorrido con 2.000 (33.980 pantallas, media 145 ms): 0 problemas y 0 errores del servidor tras los arreglos
- [x] Carrera principal pocos días después de otra A (50K tres días después de un 5K): su día salía también con tirada y fuerza, y sin recuperación después — *arreglado 2026-11-03: ese día solo la carrera y lo siguiente empieza tras su recuperación (con prueba)*
- [x] Dos avisos del servidor solo en español («Tiene que ser antes de tu último objetivo…» y «Revisa el valor de…» en medidas) — *arreglado 2026-11-03, en los 5 idiomas*
- [x] Reglas que avisaban de más: dos carreras el mismo día (el generador las creaba; la app no lo deja), tirada «en otro día» cuando su día de esta semana ya había pasado y sesión que «se dispara» tras la semana de una carrera (la anterior solo tenía la activación) — *afinadas 2026-11-03*
- [-] ~~Al acabar el correr-caminar, la primera sesión de calidad pasa de 3 a 7 km~~ — *David 2026-11-03: «déjalo como está»*. Detalle: (calentamiento y vuelta a la calma de 1 km + la parte principal): ~2 de cada 1.000 usuarios. Probado 2026-11-03 hacer la calidad suave esas semanas y sale peor (el salto se retrasa y crece). Para decidir con David: dejarlo, o que la primera calidad sea más corta
- [x] Recorrido con navegador de verdad (2026-11-12, `scripts/pruebas/navegador.mjs`): Chrome a 390 px en los 5 idiomas buscando errores de JavaScript, imágenes rotas, peticiones que fallan y lo que se sale por el lado. Comprobado con fallos metidos a propósito (`NAV_COMPROBAR=1`). 250 usuarios, 5.260 pantallas: sin errores de JavaScript ni imágenes rotas
- [x] La barra «Entreno en curso» (y después la cabecera y la barra de abajo) se salían por el lado en algunas pantallas — *arreglado 2026-11-27: la prueba con navegador ya dice qué lo causa. En Inicio, los días de la semana van todos en la misma celda (los demás, invisibles) y la columna se ensanchaba con el título más largo de la semana aunque fuera de un día que no se ve («7×(3′+1.5′)» no se parte); en el Plan, con más de ~35 semanas, la franja de periodización no cabía (cada barra no bajaba de 6 px). Las fijas solo se estiraban con la página*
- [x] El entreno en curso no dice de quién es: en un móvil compartido, la siguiente cuenta ve la barra de la anterior — *arreglado 2026-11-17: se guarda en el móvil aparte para cada cuenta (`rio-entreno:<id>`); el de antes, sin dueño, se borra* → [[Decisiones#Arranque más rápido y entreno en curso por cuenta]]
- [x] Tanda del 2026-12-01 (David: «haz más casos de uso»): cinco personas más en `casos.mjs`, 33 en total: la IA no responde (aviso en su idioma, sin gastar usos ni cambiar nada), rutinas por dentro (ficha, editar, nueva, día del plan, duplicar), imágenes para compartir de carrera y fuerza (y las de otros, no), sesión de hoy hecha («Hecho hoy» y, al borrarla, «Hoy toca») y fichas (amigo, privacidad, carreras del calendario). Arreglado: **sin la clave de la IA salía «falta OPENROUTER_API_KEY en .env.local»** (ahora «La IA no está disponible ahora mismo», en su idioma); en el plan en otros idiomas salían en español «Semana de descarga: la mitad de series…», «Fase específica: 1-2 series menos…», la descripción «Tu rutina «…» y, marcado con +…» y los pasos con «+» delante (con prueba)
- [x] Tanda del 2026-11-27 (David: «sigue haciendo casos de uso»): cuatro personas más en `casos.mjs`, 27 en total: cuenta con correo y contraseña (alta, correo repetido, freno a los 5 fallos, contraseña olvidada con la misma respuesta haya cuenta o no, salir), Android (Health Connect 7 días, sin duplicar, valores fuera de rango, avisos de 5 móviles como mucho), valores imposibles al registrar (fecha futura, 401 km, ritmo de 2 min/km, FC 300) y GPS con un salto de 50 km o un solo punto, y plan terminado (la carrera ya pasó, nueva carrera, el plan viejo a «anteriores» y borrarlo). 20 min seguidos: 3.780 personas, 86.869 comprobaciones, 0 errores (solo los nombres de ejercicios en ca/pt/fr, ya apuntado). Navegador con 120 usuarios: 2.518 pantallas, 0 errores de JavaScript; las 6 que se salían por el lado, arregladas (arriba)
- [x] Tanda del 2026-11-17 (David: «arregla fallos, optimiza y haz más casos de uso»): cuatro personas nuevas en `casos.mjs` (y 3 min seguidos: 552 personas, 12.735 comprobaciones; 1.000 usuarios en el recorrido: 16.980 páginas, media 146 ms, 0 problemas; navegador con 80 usuarios: 0 errores de JavaScript, ninguna cuenta ve la barra de otra) (veterana con 4 años de historial, vacaciones con «no puedo esos días», deshacer y el chat, recién llegado sin perfil por todas las pantallas, móvil compartido) y tiempo de cada pantalla (`CASOS_SOLO=veterana` para medirla sola). Encontrado y arreglado: **Perfil tardaba 0,65 s con años de historial** (las etiquetas «Mejor ritmo del mes» recorrían todas las carreras en cada una: ahora 75 ms) y pesaba 455 KB (el calendario llevaba los 4 años: ahora el último, 209 KB); el aviso «Marcaste del … como días sin poder entrenar» de Inicio y la pantalla de carga de Sueño salían en español en los otros idiomas
- [x] Avisos de reglas revisados uno a uno (2026-11-12): 192 en 10.000 usuarios, todos explicados (días que no puede entrenar, correr-caminar, vuelta tras carrera…)
- [x] Tanda del 2026-11-11 (David: «sigue haciendo muchos casos de uso y pruebas con más usuarios»): reglas con 12.000 usuarios, 33.951 páginas y 33.895 acciones con 2.000, y 60 min de casos (9.918 personas, 229.502 comprobaciones), 0 errores del servidor. Tres personas nuevas (rutinas desde el chat, amigos por código y foto de perfil, datos de ejemplo y recorrido de la carrera). Arreglado: ~30 mensajes de confirmación y los errores de amigos por código solo en español, y los datos de ejemplo en español
- [x] Pantalla en blanco al ver un ejercicio durante el entreno de fuerza (lo vio David) — *arreglado 2026-11-11: se abre en la misma ventana*
- [ ] El título de la pestaña («Estadísticas · Zancavolt»…) sigue en español en todos los idiomas — *por decidir: traducirlo cambia cómo se generan las páginas*
- [x] **Sesión de calidad más larga que la tirada larga** — *encontrado 2026-11-05 revisando los planes; arreglado 2026-11-06 (David: «alargarla»): la tirada sube hasta igualarla. Fuera del afinamiento, de 220 a 41 usuarios (40 ya en el tope de su distancia). Coste aceptado: tiradas que suben más de un 50 %, de 217 a 347 semanas* → [[Decisiones#La tirada larga, siempre la sesión más larga]]
- [x] Tanda del 2026-11-05 (semilla 20261105; David: «sigue haciendo pruebas»): 1.000 usuarios en reglas, 16.996 páginas, 16.961 acciones y 30 min de casos (4.000 personas, 92.750 comprobaciones), 0 problemas y 0 errores del servidor. Los casos ya comprueban la figura de cada deporte. Informe con todo: `diario/Informe de pruebas.xlsx`
- [x] Rehacer el plan con la carrera ya corrida la duplicaba en su día cada vez (3-4 copias en 40 de 1.000) — *arreglado 2026-11-03: los días pasados salen solo del plan anterior y se quitan las repetidas que ya hubiera (con prueba)*

## ✨ Fase 7 · Ideas nuevas (2026-10-18) — *7.1-7.3 comprobadas por David 2026-10-19* → [[Decisiones#Ideas nuevas: orden y alcance]]
1. [x] **EMOM** (Fuerza → EMOM): intervalo y rondas, ejercicios que se turnan, pitidos 3-2-1, pantalla encendida, marcar rondas sin completar; se guarda como entreno de fuerza — *hecho 2026-10-18, comprobado 2026-10-19* → [[Decisiones#EMOM]]
2. [x] **Compartir el entreno** en Instagram/WhatsApp (imagen de historia): fuerza con el cuerpo humano y los músculos coloreados (cuerpo nuevo en SVG, también en la portada de Fuerza); running con la línea del recorrido sobre fondo oscuro — *hecho 2026-10-18, comprobado 2026-10-19* → [[Decisiones#Compartir el entreno]]
3. [x] **Entrenador IA** (`/entrenador`, en «Más» y desde Fuerza y Plan): chat de running y fuerza que registra los entrenos que le cuentas, crea rutinas y cambia el plan (todo con un botón para confirmar), con **micrófono** donde el navegador lo permite — *hecho 2026-10-18, comprobado 2026-10-19* → [[Decisiones#Entrenador IA]]
4. [x] **Grabar la carrera con el GPS** (Registrar → Grabar con GPS): cronómetro, distancia, ritmo actual y medio, parciales, desnivel, recorrido y pausa automática; con la pantalla encendida (iPhone y Android) — *hecho 2026-10-19, pendiente de comprobar corriendo* → [[Decisiones#Grabar la carrera con el GPS]]
   - [ ] **GPS con la pantalla apagada** (lo pidió David 2026-10-20: ahora solo cuenta si el móvil está en esa pantalla) → [[Decisiones#GPS con la pantalla apagada]]
     - [/] Android (app de Capacitor): `@capgo/background-geolocation` (gratis) con servicio en primer plano y la notificación «Grabando carrera»; la web lo usa solo si está en el APK (si no, como antes). APK de prueba compilado y **probado en el emulador**: con la pantalla apagada 40 s siguió grabando (de 3 a 15 puntos) — *hecho 2026-10-23; falta salir a correr con un Android de verdad; en Play hay que declarar el «servicio en primer plano de ubicación»* → [[Decisiones#GPS con la pantalla apagada en Android]]
     - [-] ~~iPhone: la web instalada no puede (iOS no da la ubicación a una web con la pantalla bloqueada). Haría falta una app nativa con Core Location en segundo plano, y eso es la App Store (99 €/año y un Mac), que David descartó. Mientras tanto: pantalla encendida (ya se mantiene sola)~~ — *descartado por David 2026-10-24, también la app solo para su iPhone (caduca cada 7 días)* → [[Decisiones#GPS en el iPhone: descartado]]

## 📝 Fase 8 · Por hacer (apuntado por David 2026-10-20)
- [x] **GPS**: desmarcar las opciones de correr al empezar a grabar (ahora «Correr» sale ya marcado) — *hecho 2026-10-20: los tres botones iguales, con su icono, y «¿Qué vas a hacer? Toca para empezar»*
- [/] **Pasos**: se han dejado de actualizar solos; David tiene que ejecutar el atajo a mano — *causa 2026-10-20: solo tenía la automatización de las 23:50, y con el iPhone bloqueado iOS no deja leer Salud. Falta que David añada la de «Cargador → Se desconecta» (paso 5 de la guía) y lo compruebe*
- [x] **Optimizar**: repasar y redistribuir toda la app (secciones, menús, qué va en cada página) para hacerla más simple y rápida — *hecho 2026-10-20 en las rondas 1-5 del rediseño: menos scroll (Plan −25 %, Estadísticas −52 %), lo secundario plegado y acciones en menús* → [[Decisiones#Rediseño, ronda 1]]
- [x] **`CLAUDE.md` y skills del proyecto** (idea de David 2026-10-22) — *`CLAUDE.md` hecho 2026-10-23; skills hechas 2026-10-31: `/probar-movil` (comprobaciones, usuario de prueba, capturas con `scripts/movil/`, limpieza) y `/subir` (pruebas, diario, commit con las reglas y push), en `.claude/skills/`*: un `CLAUDE.md` en la raíz con el resumen del proyecto y cómo trabajamos, que sustituya a pegar `Prompt nuevo chat.md` en cada chat; y dos skills: `/probar-movil` (compilar, usuario de prueba con datos demo, capturas a 390 px y limpiar) y `/subir` (tests, diario, commit sin coautor ni prefijo y sin el prompt, y push)
- [x] **Más ejercicios de fuerza** (lo pidió David 2026-10-23): faltaban variantes de máquinas, mancuernas, kettlebell y gomas — *hecho 2026-10-23: 140 nuevos (896 → 1.036), pendiente de comprobar* → [[Decisiones#Más ejercicios de fuerza]]
- [x] **Las series bajaban al pasar a la siguiente** (lo vio David 2026-10-23): con el teclado abierto, el descanso aparecía en la cabecera fija y la hacía crecer; ahora flota debajo sin mover nada — *hecho 2026-10-23, pendiente de comprobar en el iPhone*
- [x] **«← Ejercicios» en la ficha llevaba al buscador** aunque vinieras de tu rutina (lo vio David 2026-10-23): ahora «← Volver» vuelve a la página de la que vienes, en todas las páginas de detalle — *hecho 2026-10-23, pendiente de comprobar* → [[Decisiones#Volver a donde estabas]]
- [x] **Pestaña del entreno en curso** (lo pidió David 2026-10-23): con un entreno empezado, encima de la barra de abajo sale «Entreno en curso» con el nombre, el tiempo y las series, y «Seguir →» vuelve a él desde cualquier sección — *hecho 2026-10-23, pendiente de comprobar* → [[Decisiones#Pestaña del entreno en curso y sin descanso]]
- [x] **Quitar el contador de descanso** del entreno en vivo (lo pidió David 2026-10-23) — *hecho 2026-10-23*
- [x] **Las secciones tardan en cargar, sobre todo el Plan** (lo vio David 2026-10-21) — *hecho 2026-10-23, pendiente de comprobar en el iPhone*: no era el servidor (pinta en ~30 ms) sino que cada sección se pedía al servidor de EE. UU. al tocarla. Ahora las secciones del menú y el plan llegan precargadas con tus datos: con 300 ms de latencia, de ~320-400 ms a 5-15 ms (el plan entero, 55 ms). También fuera código sin usar → [[Decisiones#Secciones precargadas con tus datos]]
- [x] **Cambiar una sesión de día** (lo pidió David 2026-10-23: «hoy no puedo la tirada, pero mañana sí»): «Cambiar de día» en cualquier sesión de hoy a una semana vista; si ese día ya hay otra, se intercambian; avisa si quedan dos fuertes seguidas y se puede deshacer — *hecho 2026-10-23, pendiente de comprobar* → [[Decisiones#Cambiar una sesión de día]]
- [x] **Compartir en Instagram en otro formato** (lo pidió David 2026-10-21; eligió sticker y vídeo 2026-10-23): «Compartir» abre un menú con la imagen de historia, **Copiar sticker** / **Guardar sticker** (PNG sin fondo, para pegarlo en una historia encima de una foto propia) y, con recorrido, **Vídeo del recorrido** (MP4 de ~6 s hecho en el móvil) — *hecho 2026-10-23, pendiente de comprobar en el iPhone* → [[Decisiones#Sticker y vídeo para compartir]]
- [/] **Diseño**: hacer muchos diseños nuevos, porque la app se ve muy básica — *ronda 1 hecha 2026-10-20 (con la guía taste-skill y capturas a 390 px): Registrar como círculo con «+», tarjetas de datos más compactas, sin el botón repetido de registrar en Inicio, accesos de Fuerza en una sola lista; «Entrenamiento vacío» pasa a llamarse «Entrenamiento». Después: estilo deportivo (letra redondeada Rubik, naranja en el dato principal y en las gráficas) y repaso de todas las pantallas. Falta que David lo vea en el iPhone* → [[Decisiones#Rediseño, ronda 1]]
- [/] **Rediseño: estilo Volt** (David eligió el 4 de 10 propuestas, 2026-10-24) → [[Decisiones#Rediseño: estilo Volt]]
  - [x] Copia de seguridad antes de empezar: etiqueta `antes-rediseno-2026-10-24` y rama `copia/antes-rediseno-2026-10-24` en GitHub
  - [x] 10 diseños de Inicio en un lienzo para elegir (ScreensDesign no hizo falta)
  - [x] Parte 1: colores (negro + lima, siempre oscuro), letras (Anton en títulos y cifras, Inter en el texto), botones en píldora, logo lima e Inicio con «Hoy toca» — *hecho y visto por David 2026-10-24 («me gusta»)*
  - [x] Parte 2: repasar Plan, Fuerza, Perfil, Registrar, Estadísticas, entreno, actividad, Entrenador y Carreras — *2026-10-24: ya cogían el estilo de las piezas comunes; solo el gris de las sesiones suaves y las flechas de los desplegables*
  - [/] Parte 3: icono de la app (web y Android, también la pantalla de arranque), imágenes, sticker y vídeo para compartir en lima — *hecho 2026-10-24; en el iPhone el icono nuevo solo sale quitando la app de la pantalla de inicio y volviéndola a añadir; en Android, con un APK nuevo*
  - [x] Repaso de pantallas (2026-10-31, 12 pantallas con la usuaria demo): semanas del plan alineadas (la flecha ya no se va sola a otra línea), km del plan con coma decimal en español («12,5 km»), velocidad de la calculadora con el formato del idioma y fotos de ejercicios en gris mientras cargan. Propuestas para que David elija en la nota del día
  - [x] Inicio en día de descanso con «Estiramientos para hoy» (elegido por David 2026-10-31): 7 estiramientos para corredores sin material (~10 min), cada uno con su foto y su ficha — *hecho 2026-10-31, pendiente de comprobar*
  - [/] Parte 4: nueva distribución del menú del móvil (opción A de 4): abajo Inicio · Plan · ＋ · Fuerza · Tú; arriba Entrenador IA y Amigos; fuera «Más», lo que había va en «Tú» — *hecho 2026-10-24, pendiente de que David lo vea* → [[Decisiones#Distribución del menú: Inicio como pestaña]]
- [x] **Notificación de lo que te toca hoy** (lo pidió David 2026-10-23): al abrir la app instalada pregunta «¿Te aviso cada mañana de lo que te toca?» (Activar / Ahora no, 2 semanas); con el permiso ya dado se activa solo; cada mañana (6:00 UTC) llega «Hoy: Tirada larga · 12 km» con el ritmo y al tocarla abre el plan. Se quita desde los ajustes del móvil — *hecho y comprobado por David en su iPhone 2026-10-23. En la app de Android aún no (la vista web no recibe push): `@capacitor/local-notifications`* → [[Decisiones#Avisos de cada mañana]]

## 🏗️ Infraestructura (escalar la app) → [[Infraestructura]]
Para cuando crezca: base de datos, servidor, costes y administración. Se hace según haga falta, no todo ya.
- [x] **La app tarda al abrirse** (David, 2026-12-01): medido. Lo que lleva tus datos se calcula en Washington (iad1, con la base de datos): ~0,25 s por pantalla desde España y >1 s si el servidor está dormido. Y la app descargaba 460 KB de JavaScript, otra vez enteros tras cada versión publicada → [[Decisiones#App más rápida al abrir]]
- [x] PostHog (métricas) solo para quien las acepta y después de pintar: −101 KB al abrir la app (de 459 a 358 KB) — *2026-12-01*
- [x] Mandar al móvil solo los textos de su idioma — *2026-12-01 (David: «sigue con los textos»): el español va dentro y los demás en su propio archivo (`public/i18n/`, con huella, guardado para siempre) que el móvil baja antes de pintar; en el servidor, los cinco. Sin tocar los 58 componentes. JavaScript al abrir: de 459 KB a 234 KB (más 28 KB en los otros idiomas)* → [[Decisiones#App más rápida al abrir]]
- [ ] Llevar el servidor y la base de datos a Europa (Vercel `fra1` o `cdg1` + Upstash en Frankfurt): −0,1-0,2 s en cada pantalla. Hace falta que David cree la base de datos nueva en Upstash y cambie sus variables en Vercel; los datos se copian con `scripts/backup-restore.mjs`
- [ ] Mirar en el panel de Upstash las peticiones del mes y el espacio usado, y apuntarlo en [[Infraestructura]] (cuánto margen queda)
- [ ] Activar los avisos por correo de Upstash y Vercel al acercarse a los límites
- [x] Panel de administración (solo David): usuarios, activos esta semana, tamaño de cada documento, uso de la IA y última copia de seguridad — *`/admin` hecho 2026-10-25 y resumen en `/api/admin/resumen`, que ya sale en el Centro de Operaciones; `ADMIN_EMAILS` puesto en Vercel* → [[Decisiones#Panel de administración]]
- [x] Límite de uso de la IA por usuario: 40 mensajes al día, 5 rutinas a la semana y 15 reajustes al día — *hecho 2026-10-24* → [[Decisiones#Límite de uso de la IA]]
- [x] **PostHog**: métricas (qué se usa, dónde se va la gente) y avisos de errores; sin datos de salud, con consentimiento, servidor en Europa — *hecho 2026-10-25: cuenta en la UE, clave en Vercel y comprobado (llegan «Opt in», «Pageview» e «Identify» desde el iPhone de David)* → [[Decisiones#PostHog: métricas y errores]]
- [ ] **20-100 usuarios**: Upstash a pago por uso
- [ ] **100-500 usuarios**: Vercel Pro (Hobby no permite uso comercial) y separar las actividades con GPS del documento de cada usuario
- [ ] **Más de 500 o cobrar**: pasar a Postgres (Neon o Supabase) con tablas de usuarios, amistades, actividades y planes; fotos a un almacén de archivos (Vercel Blob o R2)

## 💳 Suscripción → [[Suscripción]]
Propuesta de Gratis / Premium en [[Suscripción]]. Primero decidir; después, construir.
- [/] Decidir qué es Premium, el precio y la prueba gratis (David) — *2026-10-30: tabla aprobada salvo la IA (más adelante); 3,99 €/mes o 29,99 €/año; 1 mes de prueba* → [[Decisiones#Premium: qué entra y precio]]
- [ ] Decidir Android: cobrar con Google Play Billing o solo desde la web
- [ ] Requisitos para cobrar: alta para facturar, IVA (Stripe Tax u OSS), Vercel Pro, condiciones de uso y privacidad
- [ ] **RevenueCat**: Web SDK (web/iPhone, con Stripe) y Google Play Billing (Android) con un único «premium»; webhook e `isPremium()` en el servidor
- [/] Pantalla «Premium» (qué incluye, precio, suscribirse, gestionar) con la de Runna de modelo, y avisos donde una función es de pago — *2026-10-30: `/premium` hecha (en «Tú»): anual 29,99 € (ahorra 37 %) o mensual 3,99 €, «Empieza tu mes gratis» desactivado («Muy pronto»), qué incluye (sin la IA) y tabla Gratis/Premium, en los 5 idiomas. Faltan suscribirse de verdad, gestionar y los avisos en cada función de pago*
- [ ] Poner el límite en cada función Premium (IA, temporada, estadísticas avanzadas, sticker y vídeo…) y Premium gratis para los usuarios actuales

## 🧠 IA que aprende de ti (opción 2: sin entrenar el modelo) → [[Decisiones#IA que aprende de ti]]
- [x] Bloque 1 · Valoraciones (pulgar arriba/abajo con motivo) y memoria de preferencias que leen las tres IA; el chat apunta solo lo que le cuentas — *hecho 2026-10-10, pendiente de comprobar*
- [x] Bloque 2 · Ejemplos buenos en las instrucciones (few-shot), y las respuestas que valoras como ejemplos de lo que gusta y lo que no; el chat entrena con el material que nombras — *hecho 2026-10-11, pendiente de comprobar*
- [x] Bloque 3 · Que consulte el Estudio de entrenamiento (solo los apartados que vengan al caso) — *hecho 2026-10-11, pendiente de comprobar*

## 🧪 Batería de pruebas — *hecha 2026-10-10* → [[Decisiones#Batería de pruebas completa]]
- [x] Tests de la lógica: 236 (antes 96), con 120 combinaciones del planificador
- [x] Recorrido de todas las páginas en Chrome (móvil claro y oscuro, ordenador; usuario con datos, vacío, sin sesión y enlaces rotos)
- [x] Flujos de uso reales, también con la IA de verdad
- [x] Revocar la clave de OpenRouter de local que se pegó en el chat y crear otra (hecho 2026-10-10)
- [/] **Tres días de pecho en una semana; y si hago pecho el día de espalda, que se recoloque la semana** (lo vio David 2026-11-04) → [[Decisiones#Rutinas sin repetir en la semana]] — *hecho 2026-11-04: el plan no repite rutina ni parte del tren superior en la semana si hay otra que valga, y al registrar fuerza lo que queda de la semana se recoloca con lo ya hecho (con pruebas). Pendiente de que David lo vea*
- [/] **El chat cambia las rutinas que le pides** (lo vio David 2026-11-03: «no me ha cambiado nada») → [[Decisiones#Calibrar la IA del chat]] — *hecho 2026-11-03: cambia tu rutina en su sitio con «Guardar los cambios», y en el plan pone la rutina que pidas; calibrado con el modelo gratis. Pendiente de que David lo pruebe*
- [/] IA gratis sin recargar → [[Decisiones#IA gratis: modelos «:free» de OpenRouter]] — *2026-11-01: modelos gratis de OpenRouter con relevo (50 peticiones al día entre todos); falta que David lo pruebe en el móvil. Antes: la app ya lo lleva bien (aviso «La IA no está disponible ahora mismo» en el idioma de cada uno, sin el mensaje técnico, y el intento no gasta usos)*

## 🔧 Pendientes técnicos

- [x] Rotar el secreto de Google: el nuevo está en `.env.local` y en Vercel, y el antiguo se borró → [[Configuración#Google Cloud]]
- [x] Página `/privacidad` (pública) + **borrar mi cuenta** en Perfil → Editar
- [x] `CONTACT_EMAIL` en Vercel (se lee en cada visita) y app **publicada** en Google Cloud (En producción)
- [x] `OPENROUTER_API_KEY` en Vercel: comprobado en producción el 2026-10-09 («Ajustar con IA ahora» ajustó 3 sesiones). En `.env.local` no está, así que en local la IA no ajusta.
- [x] Región de funciones de Vercel = región de Upstash Redis (las dos en iad1)
- [x] Borrar el proyecto duplicado `stats-run` en Vercel (David dice que ya lo ha hecho)
- [/] **Al abrir la app, a veces pantalla negra un buen rato o en blanco** (lo vio David 2026-11-12 y 2026-11-17) — *2026-11-17: fondo negro desde la primera línea de la página (antes, blanco hasta que llegaban los estilos); el service worker (v5) ya no espera para siempre: si la petición adelantada de Safari no llega en 4 s pide la página otra vez, y si a los 12 s no hay respuesta sale «Está tardando más de lo normal» y reintenta sola (y «Sin conexión», en los 5 idiomas, vuelve sola al tener cobertura); la caché de estáticos ya no crece con cada versión (se quedan los 160 más nuevos). Pendiente de que David lo note en el iPhone* → [[Decisiones#Arranque más rápido y entreno en curso por cuenta]]

## 🌍 Idiomas (lo pidió David 2026-10-26) → [[Decisiones#Idiomas]]

Español, inglés, catalán, portugués y francés, por fases.

- [/] Fase 1: selector en Perfil → Editar perfil y pantallas principales (menú, Inicio, «Tú» y la cabecera del perfil) — *hecha 2026-10-26, pendiente de que David la vea*
- [/] Fase 2: el resto de pantallas — *hecha 2026-10-28, pendiente de que David la vea*: todas las pantallas en los 5 idiomas, también la ficha de un amigo, los avisos (métricas, instalar, notificaciones), la notificación de cada mañana y la política de privacidad (puesta al día: entrar con correo y contraseña, correo de Gmail). La IA del chat contesta en el idioma de la app. Queda en español la guía avanzada del atajo del iPhone (crearlo a mano y recuperación) y los mensajes de error que devuelve el servidor
- [x] Números en inglés con punto decimal (`fmtKm`/`fmtNum` usaban siempre «es-ES») — *hecho 2026-10-31: ahora reciben el idioma («149.9 km», «4,287 m» en inglés); quedan en español los textos del servidor, la imagen para compartir, la tarjeta de carrera y admin*
- [/] Fase 3: lo generado (títulos y pasos del plan, respuestas de la IA, avisos, imágenes para compartir y ejercicios) — *2026-10-31: el plan (títulos, descripciones, pasos y foco) y el aviso de cada mañana en los 5 idiomas (`planTextMore.ts`, con prueba); imagen y vídeo para compartir; mensajes de error de los formularios (`say()`); la IA (ajuste del plan, chat y rutinas) escribe en el idioma de la app (`withLanguage`). Falta: nombres y pasos de los 1.036 ejercicios en catalán, portugués y francés (ahora en español; en inglés, el original)*

## 📝 Pedido por David (2026-10-26)

- [x] **Inicio**: pulsar una barra de la semana y ver los entrenos de ese día — *hecho 2026-10-26: debajo salen sus sesiones, con su estado y «Empezar» en las de fuerza*
- [x] **Foto de perfil**: quitar el «Quitar» de debajo; que salga al pulsar la foto (junto a cambiarla) — *hecho 2026-10-26: con foto propia, al pulsarla sale «Cambiar foto» / «Quitar foto»*
- [x] **Portfolio** (repo Portfolio): en la versión de ordenador, la tarjeta de Run-In-Out con sus colores nuevos (negro y lima, estilo Volt) — *ficha negra con acento lima, icono y captura nuevos (Portfolio 073f773)*
- [x] **Entreno de fuerza**: al terminarlo (y al abrirlo) sale el dibujo de los músculos trabajados, no solo en la imagen para compartir
- [x] **Barras de Inicio**: el día elegido en verde (y verde suave al pasar por encima); los demás pierden el color
- [x] **Títulos grandes**: más espacio entre letras (Inicio y cabeceras) y «7×(3′+1.5′)» ya no se parte en dos líneas
- [x] **Enlaces con flecha** («Ver plan», «Ver más», «Seguir»…): chip con borde fino y flecha dibujada; en los botones grandes, la flecha dibujada en vez de «→»
- [x] **Calendario en el perfil** (Resumen): mes con flechas; verde lo hecho, contorno lo que queda del plan; al pulsar un día se ven sus sesiones (y las del plan que no se hicieron, con un puntito rojo en el día)
- [x] **Inicio de sesión nuevo** (lo pidió David 2026-10-26): entrar con Google o con correo y contraseña, crear cuenta y «¿Has olvidado la contraseña?» (correo con enlace, por Gmail) — *hecho 2026-10-26; correos funcionando en producción 2026-10-27 (Gmail runinout.app)* → [[Decisiones#Entrar también con correo y contraseña]]
- [x] **Primer perfil por pasos**: al crear la cuenta, el formulario va por secciones con «Siguiente» (Idioma → ¿Qué entrenas? → Datos físicos → Experiencia → Disponibilidad; el idioma pasó a ser el primer paso 2026-10-27); «Editar perfil» sigue igual
- [x] **Nombre de la app: Zancavolt** (lo pidió David 2026-10-27): dentro de la app (logo, títulos, PWA, Android, imágenes para compartir, correo); la dirección, los correos y los identificadores internos no cambian → [[Decisiones#La app se llama Zancavolt]]
- [x] **Vídeo promocional en inglés**: capturas y vídeos en `centro-operaciones/video-run-in-out` (usuaria ficticia, ya borrada); arreglado de paso la periodización (las barras se juntaban) y el texto de privacidad de Importar (decía «se guarda en tu ordenador»)
- [x] **«Hecho» y cabecera del entreno** (lo pidió David 2026-10-28): «Hecho» pasa de texto verde oscuro a chip con borde y texto lima y un check (plan, semana de Inicio, calendario); «Editar registro ›» con flecha; en el entreno, «Descartar» es un botón con borde y la duración va en grande y lima → [[Decisiones#«Hecho» en lima]]
- [x] **«Adaptar» borraba lo ya hecho de la semana** (lo vio David 2026-10-29): al rehacer el plan, lunes a miércoles salían como descanso y metía fuerza el viernes junto a la tirada larga. Ahora se quedan como estaban las semanas y los días ya pasados, y esta semana solo pone la fuerza que te queda (las de la semana menos las ya hechas) — *hecho 2026-10-29, pendiente de comprobar* → [[Decisiones#Adaptar no toca lo ya pasado]]
- [x] **Cabecera del entreno fija y «Empezar rutina» en Inicio** (lo vio David 2026-10-29): en el iPhone la cabecera (Descartar, Terminar, duración) se movía al desplazar; ahora va fija bajo la barra de arriba, como ella. En la semana de Inicio, «Hoy» y «Empezar rutina» se juntaban: ahora es un botón lima y sin «Hoy» al lado — *hecho 2026-10-29, pendiente de comprobar en el iPhone*
- [x] **Mapa al grabar con GPS** (lo vio David 2026-10-29 en Android): la pantalla de grabar solo dibujaba la línea sobre negro y nada hasta tener 2 puntos. Ahora sale el mapa de OpenStreetMap con el recorrido encima, y antes de empezar, centrado en donde estás — *hecho 2026-10-29, pendiente de comprobar en Android y iPhone* → [[Decisiones#Mapa al grabar con GPS]]
- [x] **Aviso de cada mañana más corto** (lo pidió David 2026-10-30): título «Hoy toca» y debajo solo lo del plan («Tirada larga · 12 km + Superior · Fuerza»), sin ritmos, pasos ni «Y además»; carrera: «Media de Sevilla · ¡Mucha suerte!»; descanso: «Hoy toca descanso» — *hecho 2026-10-30, pendiente de comprobar*
- [x] **Muñeco realista en el mapa de músculos** (lo pidió David 2026-10-31): imágenes de Gemini (gris, sin fondo) con los 17 músculos encima en lima (mezcla «overlay», se ven las fibras); hombre o mujer según el perfil, en la portada de Fuerza y en la ficha del entreno — *hecho 2026-10-31 (hombre y mujer), también en la imagen para compartir (`lib/bodyPng.ts`, compuesta con sharp)* → [[Decisiones#Muñeco realista]]
- [/] **Tarjeta del Entrenador IA con mejor diseño** (lo pidió David 2026-11-01): diagnóstico en etiqueta de color, sesiones ajustadas, resumen en recuadro; sin el párrafo verde — *hecho 2026-11-01, pendiente de que David lo vea*
- [/] **Pantalla «Novedades» al actualizar** (lo pidió David 2026-11-01): lo nuevo de la versión y botón «Actualizar» → [[Decisiones#Pantalla de novedades]] — *hecho 2026-11-01, pendiente de que David lo vea (`?novedades` en la dirección la abre)*
- [/] **La IA gratis cambiaba demasiado el plan** (lo vio David 2026-11-03: tirada larga el lunes y el viernes, «correr-caminar 3 km» con 2,2 km) — *2026-11-03: la IA ya solo puede dejar el tipo de sesión, bajarlo a rodaje suave o recuperación, o cambiar una de calidad por otra (no crea tiradas largas ni correr-caminar); la tirada larga no se mueve de su día; el título lleva los km nuevos. Pendiente de que David lo vea tras «Adaptar con mis datos»*
- [/] **La semana ha cambiado y antes estaba bien** — *2026-11-03: la IA ya no cambia el tipo de sesión ni mueve la tirada (ver arriba) y el título lleva los km nuevos; el botón de la rutina es ahora una fila «Y además · Pierna · Fuerza» con «Empezar» de contorno (el lima, solo para la carrera). Las sesiones cortas vienen del tope de seguridad: la carrera más larga de 30 días + 10 % (sus carreras son de 3 km). Pendiente de que David lo vea*
  - Antes: (lo vio David 2026-11-03 en Inicio, semana del 2 nov): 3 / 7 km en la semana, a 12 días de su 10K; la tirada larga es «correr-caminar 3 km» pero pone 2,2 km; «Empezar rutina: Pierna · Fuerza (mañana)» sale en mayúsculas y en dos líneas. Posible causa: el reajuste de la IA del 1 nov (modelo gratis) puso un tope de 3,3 km por sesión porque su tirada más larga de los últimos 30 días era de 3 km, y además pasó a correr-caminar. Por revisar: el tope de la IA, por qué cambia el tipo de sesión, el título frente a la distancia y el botón
- [/] **Inicio: al tocar un día de la semana, que arriba en grande salga lo de ese día** (lo pidió David 2026-11-03; «hazla» 2026-11-04) — *hecho 2026-11-04: arriba sale ese día en grande («Jueves 5 nov», y si ya pasó, «· Hecho» o «· No realizado»), con «← Volver a hoy»; «Empezar» solo hoy, los demás días «Ver en el plan»; si la pantalla está bajada, sube sola. Pendiente de que David lo vea*
- [/] **Barras de Inicio más uniformes y día de solo fuerza distinto del descanso; tarjeta cuando la IA o «Adaptar» cambian el plan** (lo pidió David 2026-11-04) — *hecho 2026-11-04: barras con carrera del 40 % al 100 % según los km, solo fuerza con su barra y una pesa dentro, carrera + fuerza con la pesa encima, descanso una línea; en vez del texto verde oscuro, una tarjeta («Plan recalculado» / «Cambio aplicado») con cada cambio en su línea, en el idioma de la app. Pendiente de que David lo vea*
- [/] **Animación al registrar un entreno: figura gigante del deporte que se llena de líquido negro sobre pantalla lima** (lo pidió David 2026-11-05) — *hecho 2026-11-05: `WorkoutCelebration.tsx`; pesas (fuerza), muñeco corriendo (carrera), caminando, ciclista, nadador y rayo (otros); al registrar, con GPS, fuerza, desde el chat o copiando la sesión de un amigo y al editar un entreno. Pendiente de que David la vea en el móvil*
- [ ] **Donaciones (Patreon o Ko-fi)**: botón «Apoya Zancavolt» en «Tú», solo en web e iPhone (oculto en Android como Premium: Google Play retira apps con enlaces a donaciones fuera de su cobro) — *aparcado por David 2026-10-31: falta que cree la página y decida Patreon (mensual, ~8-12 %) o Ko-fi (sueltas, sin comisión propia)* → [[Decisiones#Donaciones]]

## 📊 Fase 10 · Ideas de Strava (lo pidió David 2026-11-03) — *empezada 2026-11-03 (David: «sí, empieza»); luego se decide qué va en Premium* → [[Ideas]] · [[Decisiones#Serie de cada carrera]]

En la ficha de cada carrera:
- [/] **Gráfico de ritmo** a lo largo de la carrera — *hecho 2026-11-03: dos gráficas apiladas (ritmo, con lo rápido arriba, y desnivel) con el mismo eje de km y la línea al tocar compartida; no un gráfico con dos ejes*
- [/] **Gráfico de desnivel** (altitud por km) — *hecho 2026-11-03*
- [/] **Ritmo ajustado a la pendiente** (como el RAP de Strava) — *hecho 2026-11-03: coste de Minetti con la altitud suavizada*
- [/] **Ritmo por zonas**: % del tiempo en Z1-Z6 con tus ritmos del VDOT — *hecho 2026-11-03*
- [/] **Mejores esfuerzos de la carrera** (400 m, 1 km, milla, 3 km, 5 km, 10 km, media, maratón) con medalla de récord o 2.º — *hecho 2026-11-03; la medalla compara con las carreras que ya tienen serie (las de Strava la cogen al abrir su ficha)*
- [/] **Resumen de la carrera en unas frases** («Has ido 25 s/km más rápido que tu ritmo habitual…») — *hecho 2026-11-03 con reglas, sin IA (gratis, al momento y en los 5 idiomas)* → [[Decisiones#Resumen de la carrera sin IA]]

En Estadísticas / «Tú»:
- [/] **Progreso de la semana**: distancia, tiempo y desnivel, y gráfico de las últimas 12 semanas, por deporte — *hecho 2026-11-03: arriba en Estadísticas; tocar una semana la elige*
- [/] **Mejores tiempos con medallas** (récord y 2.º mejor) de 1 km, milla, 5 km, 10 km, media y maratón — *hecho 2026-11-03, de los mejores esfuerzos de cada carrera; botón «Buscar en mis carreras de Strava» que trae las antiguas de 8 en 8*
- [/] **Predicción con tendencia**: tiempo previsto de tu carrera objetivo (o del 10K) semana a semana y la mejora en un mes — *hecho 2026-11-03*
- [/] **Esfuerzo de la semana**: carga de la semana con el rango recomendado (80-130 % de la media de las 4 anteriores) y la de la semana pasada — *hecho 2026-11-03*
- [/] **Objetivos semanales, mensuales o anuales** (km, horas, desnivel o actividades, por deporte), con uno sugerido — *hecho 2026-11-03 (hasta 6)*

Entrenos:
- [/] **Entrenos al momento**: «Más fácil», «Constante», «Más difícil» o «Variedad», 3-4 sesiones cada uno con tiempo, distancia y dificultad, y «Ponerlo hoy en mi plan» — *hecho 2026-11-03 (Plan → «Entreno al momento»); mismas sesiones y textos que el plan, con el tope de su carrera más larga + 10 %*

## 🎁 Fase 11 · Wrapped del mes y del año (lo pidió David 2026-12-01) — *hecha 2026-12-01, pendiente de que David la compruebe* → [[Decisiones#Wrapped del mes y del año]]

- [x] Motor (`src/lib/engine/wrapped.ts`) con pruebas: running, fuerza, récords y logros, tus datos y curiosidades, y la comparación con el periodo anterior — *hecho 2026-12-01, 12 pruebas*
- [/] Historias a pantalla completa (`/resumen/AAAA-MM` y `/resumen/AAAA`): tocar para pasar, barras de progreso arriba, en los 5 idiomas — *hecho 2026-12-01: hasta 10 historias (portada, km, la más larga y la más rápida, récords y logros, fuerza, músculos, otros deportes, tus datos, tipo de atleta y resumen); avanzan solas cada 7 s (no con «reducir movimiento»), mantener pulsado para. Pendiente de que David las vea en el móvil*
- [x] Imagen para compartir el resumen (1080×1920) — *`/api/resumen/<periodo>`; en el móvil, compartir del sistema; en el ordenador, se descarga*
- [x] Aviso en Inicio (el mes, la primera semana del siguiente; el año, del 1 de diciembre al 15 de enero) y «Tus resúmenes» en Tú
- [x] Casos de uso y capturas a 390 px — *persona «resumen» en `casos.mjs` (historias, imagen, periodos que no tocan, sin sesión) y `/resumen` en el navegador; capturas en es y fr*

## 🩹 Fase 12 · Arreglos que vio David (2026-12-01) — *hecha 2026-12-01, pendiente de que David la compruebe* → [[Decisiones#Arreglos de la Fase 12]]

- [/] **Al elegir rutinas, muchas no se pueden escoger** (sobre todo las que hace la IA) — *hecho 2026-12-01: dos rutinas de la IA del mismo tipo y bloque salían con el mismo id y al elegir una se escogía la otra; ahora llevan «_2», «_3»… y las ya guardadas se arreglan solas al leerlas (con prueba)*
- [/] **La app va más lenta en casi todas las pantallas** — *medido 2026-12-01: en local, con móvil y red simulados, cambiar de pestaña tarda 0,1-0,4 s (las del menú llegan precargadas; las demás cambian al momento y se rellenan). Lo lento es el servidor: en EE. UU. y frío tarda 1,4 s, caliente 0,27 s. Falta que David decida: Europa (Upstash fuera de Vercel) o mantener caliente la función. Herramientas nuevas: `scripts/movil/red.mjs` y `navegar.mjs`*
- [/] **Wrapped más gráfico**: ahora solo números y letras, y algunos salen pegados; usar el muñeco para marcar los músculos más entrenados — *hecho 2026-12-01: calendario de días activos en la portada y en «Tus datos» (con colores por deporte), barras de km por día o por mes, tu semana y un reloj de 24 h, banderas por maratón y coches por kilos, tarjetas con icono, el muñeco grande con los 3 músculos del podio en lima y su número encima, icono grande del tipo de atleta; número y unidad separados y títulos que ya no se parten*
- [/] **Quitar los diseños con flechas «→»** (no quedan estéticos) — *hecho 2026-12-01: fuera de botones («Verlo», «Ver el plan»), rangos («de 52 a 58 km», fechas y VDOT con «–») y rutas de ajustes (con «›»); «← Volver» pasa a un chevron dibujado*
- [/] **Tick de las series en el entreno**: en el verde de la app; a veces no responde o, si está debajo de otro, marca ese — *hecho 2026-12-01: en lima; cuenta el ✓ donde empezó el toque (si al cerrarse el teclado la página se mueve, ya no marca el de al lado) y no marca si el dedo se desplaza*
- [/] **Las fotos de los ejercicios no cargan** (lo vio David 2026-12-18) — *hecho 2026-12-18: se piden por nuestra dirección (`/ejercicio-img/…`, Vercel las trae y guarda) en vez del CDN externo, y el móvil las guarda* → [[Decisiones#Fotos de los ejercicios por nuestra dirección]]
- [/] **No encuentro los ejercicios al buscarlos en inglés** (lo vio David 2026-12-18: «dumbbell fly», «push up») — *hecho 2026-12-18: el buscador de ejercicios (al añadir a una rutina o al entreno y en la biblioteca) busca también por el nombre en inglés del catálogo*
- [/] **Foto en los ejercicios que creas tú** (lo pidió David 2026-12-18) — *hecho 2026-12-18: al crear o editar un ejercicio propio, «Foto» busca un ejercicio parecido del catálogo (en español o inglés) y usa su foto, con la etiqueta «Foto de un ejercicio parecido»*
- [/] **Botón de Plan pegado a la tarjeta y letra suelta en el título de Inicio** (2026-12-30) — *hecho 2026-12-30 en la rama `arreglos-plan-inicio`, sin pasar a `main`: ver [[2026-12-30]]*

## 🔚 Para el final (lo dejó David 2026-10-25)

- [ ] **Datos de la carrera en la pantalla de bloqueo, como Strava** (lo pidió David 2026-10-23; aparcado con el resto de «Grabar con GPS» 2026-10-30) — *Android hecho 2026-10-24: «Corriendo · 12:55 / 2,41 km · ritmo medio 5:13 /km», probado en el emulador; falta un APK nuevo y probarlo corriendo con el Android de David* → [[Decisiones#Datos de la carrera en la notificación (Android)]]. Lo que se vio antes: al grabar con el GPS, ver tiempo, ritmo medio y km con el móvil bloqueado. **Android**: la notificación «Grabando carrera» del complemento no se puede cambiar una vez puesta; habría que poner otra notificación fija que se actualice cada pocos segundos (`@capacitor/local-notifications`, misma id) o tocar el código nativo del complemento. **iPhone**: lo de Strava son «Actividades en directo», que solo puede hacer una app nativa (App Store); desde la web no se puede
- [ ] **Carreras del iPhone sin grabar con Run-In-Out**: que lleguen solas las de Strava, el reloj o la app Entrenamiento → [[Decisiones#Carreras del iPhone desde fuera]]
  - Opción A: volver a conectar Strava (el código sigue en `/api/strava`; falta el botón y las variables de Strava). Para David ya; para más gente, revisión de Strava
  - Opción B: una app que exporte Salud (p. ej. Health Auto Export, de pago) y mande cada entreno a Run-In-Out con la clave `rio_…`
  - Mientras tanto: exportar el GPX en Strava e importarlo en Tú → Importar
