# Rutina

Aplicación local de entrenamiento guiado con MediaPipe Pose Landmarker. Incluye rutinas seleccionables, esquemas de postura y un contador basado en condiciones observables.

## Iniciar

Necesitas Python 3 y un navegador moderno con WebGL y cámara.

```bash
cd rutina
python3 server.py
```

Abre [http://localhost:8000](http://localhost:8000), elige un grupo muscular y pulsa **Activar cámara**. Después prepara la vista indicada e inicia la serie. Para otro puerto usa `python3 server.py --port 8001`. Detén el servidor con Ctrl+C.

## Rutinas

Hay propuestas para pectorales, espalda, hombros, bíceps, tríceps, cuádriceps, glúteos, isquiotibiales, pantorrillas y abdomen. Cada una incluye dos o tres ejercicios, series, repeticiones y descansos sugeridos. Son ejemplos generales que se pueden ajustar a la capacidad y al equipo disponible.

El panel muestra el material, dos posiciones esquemáticas y las indicaciones del ejercicio. La flexión admite variantes en suelo y pared. En ejercicios unilaterales se alterna el lado por serie. Puedes pausar, cambiar de ejercicio o reiniciar la rutina. El progreso se conserva únicamente durante la sesión de la página.

## Cámara y puntos

MediaPipe devuelve 33 puntos corporales en ambos modelos incluidos. Lite prioriza velocidad y Full requiere más recursos. Full puede mejorar la estimación en algunas imágenes, sin aumentar el número de puntos ni garantizar más precisión.

El perfil facilita observar flexión de rodilla, cadera y codo. La vista frontal ayuda a comparar los lados y observar elevaciones laterales. Desde atrás pueden observarse ciertos desplazamientos y asimetrías, aunque se pierde información frontal. La aplicación recomienda perfil o frente según el ejercicio. La comprobación de orientación usa proporciones proyectadas y puede equivocarse.

## Conteo y límites

El analizador calcula ángulos en la imagen, suaviza las medidas y exige una posición inicial, un extremo y el regreso. Comprueba visibilidad y condiciones adicionales de cada ejercicio, como alineación aproximada del cuerpo en una flexión. Si se pierde el seguimiento o falla una condición, descarta el ciclo en curso. Una repetición parcial no debería completar el ciclo.

Los umbrales son valores iniciales de ingeniería y requieren calibración con personas reales. Una cámara monocular tiene oclusiones y errores de perspectiva. El sistema no puede garantizar la técnica completa, medir cargas, identificar dolor ni evaluar lesiones. Tampoco comprueba todos los movimientos de ambos lados cuando trabaja de perfil. No fuerces una postura para alcanzar un umbral y detente si sientes dolor. Los esquemas son orientativos.

## Procesamiento local

Python sirve los archivos en 127.0.0.1. MediaPipe ejecuta la inferencia en el navegador mediante WebAssembly. Modelos y bibliotecas están incluidos. El uso no requiere Internet y la aplicación no graba ni envía video.

## Señales de postura

El análisis se activa al iniciar una serie. Sobre la cámara aparece texto grande con indicaciones del movimiento. El texto rojo señala una regla incumplida y el ámbar indica que falta una vista utilizable. El esqueleto conserva su color normal. Por ejemplo, una flexión comprueba una alineación aproximada entre hombro, cadera y tobillo. La sentadilla avisa cuando detecta una inversión temprana de un recorrido corto. También compara la inclinación del tronco con la flexión estimada de la rodilla durante el descenso.

El estado ámbar indica que falta una vista utilizable. En ese caso se descarta el ciclo sin atribuir un error de técnica. Las indicaciones siguen visibles aunque se desactive el esqueleto. Al iniciar una serie se abre el **Modo espejo**, que amplía la cámara y muestra el contador a la derecha. También se puede abrir desde el botón **Modo espejo**. Usa **Salir del espejo** o Escape para volver a la guía. Las reglas y sus umbrales se encuentran en `web/data/exercises.mjs`.

## Código y pruebas

```text
server.py              Servidor local
web/
  app.mjs              Coordinación de la aplicación
  core/                Geometría, análisis, ciclos y sesiones
  data/                Ejercicios, reglas y rutinas
  services/camera.mjs  Cámara e inferencia
  ui/                  Guía, esquemas y dibujo de articulaciones
  models/              Modelos locales
  vendor/              MediaPipe incluido
tests/                 Pruebas automatizadas
```

Con Node.js 22 o posterior puedes ejecutar `node --test tests/*.test.mjs` desde el proyecto. Las pruebas usan movimientos sintéticos e incluyen avisos de postura, visibilidad y recorridos incompletos. La interfaz también se comprobó en Chromium con cámara simulada. La validación con webcam física sigue pendiente.

El código propio usa un formato uniforme definido en `.prettierrc.json`. Las bibliotecas y los modelos incluidos quedan excluidos del formateo.

## Referencias

- [MediaPipe Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker)
- [NHS, ejercicios de fuerza](https://www.nhs.uk/live-well/exercise/strength-exercises/)
- [ACE, biblioteca de ejercicios de brazos](https://www.acefitness.org/resources/everyone/exercise-library/body-part/arms/biceps/)
- [Estudio sobre captura frontal y de perfil sin marcadores](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0293917)

MediaPipe Tasks Vision 0.10.21 y los modelos Pose Landmarker Lite y Full se distribuyen bajo Apache 2.0. La licencia de la biblioteca está en `web/vendor/mediapipe/LICENSE`.
