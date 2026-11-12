# Componentes Base para Microfrontends de Tests Geriátricos (INGER)

Esta carpeta contiene los **componentes de referencia canónica e innegociables** extraídos del microservicio de **Escala de Braden** (`microservicios/funcionamiento/braden/mf-braden`).

> [!IMPORTANT]
> **REGLA OBLIGATORIA PARA AGENTES Y DESARROLLADORES:**
> Cada vez que se cree o modifique un microfrontend de evaluación geriátrica (`mf-<nombre-test>`), **NO reimplementes la interfaz desde cero**. Copia y adapta directamente los archivos de esta carpeta `/componentes-base/` para garantizar uniformidad visual y funcional absoluta en todo el ecosistema INGER.

---

## Índice de Componentes Base

| Archivo | Propósito | Reglas Críticas que Resuelve |
| :--- | :--- | :--- |
| [`HeaderEvaluacion.tsx`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/HeaderEvaluacion.tsx) | Top bar institucional fija + Sub-cabecera del test | Reglas 1, 2, 3 |
| [`BottomActionBar.tsx`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/BottomActionBar.tsx) | Barra de acción fija inferior con progreso integrado | Regla 5 |
| [`CriterioCard.tsx`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/CriterioCard.tsx) | Tarjeta de reactivo/pregunta con diseño y paleta oficial | Regla 4 |
| [`ResumenModal.tsx`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/ResumenModal.tsx) | Modal de guardado y resultado clínico normalizado | Reglas 6, 7, 8, 9, 15 |
| [`HistorialView.tsx`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/HistorialView.tsx) | Vista completa de historial longitudinal y modal de detalle | Reglas 10, 11, 12, 13, 14, 15 |
| [`pacienteService.ts`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/pacienteService.ts) | Servicio cliente para precargar datos demográficos (nombre, edad) | Regla 1 |
| [`types.base.ts`](file:///c:/Users/sersh/Documents/tests-geriatricos-sergio-jovany/componentes-base/types.base.ts) | Estructura de tipos e interfaces TypeScript compartidas | Reglas 7, 13, 15 |

---

## Las 15 Reglas Críticas de Diseño y Arquitectura (Checklist Anti-Discrepancia)

### 1. Top Bar del Test con Altura Fija y Datos del Paciente
- La barra superior debe ser fija (`sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D]`).
- Debe incluir soporte para safe-area móvil: `style={{ paddingTop: 'max(0.625rem, calc(0.625rem + env(safe-area-inset-top, 0px)))' }}`.
- En el lado derecho debe mostrar el cajetín del paciente con su UID (`P-001`), y al lado su nombre completo y edad en años `Nombre (78 a)` obtenidos mediante `PacienteService`.
- Requiere la clase de accesibilidad táctil institucional en `index.css`:
  ```css
  .tap-target {
    min-height: 48px;
    min-width: 48px;
  }
  ```
  Esto garantiza que el botón "Menú Principal" y la Top Bar alcancen y mantengan exactamente la misma altura estandarizada (~71px) en todos los microfrontends (MNA, Braden, Norton, Maltrato).

### 2. Prohibido Duplicar el ID del Paciente Debajo del Título
- En la sub-cabecera arena (`bg-[#EDE6DC]`), debajo del título del test (`h1`), **ÚNICAMENTE** debe mostrarse la fecha con el icono `Calendar`.
- **Nunca** colocar `Paciente: P-001` debajo del título, ya que ya se encuentra en la Top Bar superior.

### 3. Altura Estandarizada de los Botones de la Sub-cabecera
- Los botones de acción de la sub-cabecera ("Historial Paciente" y "Auto-llenar") deben tener exactamente la altura y estilos estándar:
  `tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-sm font-bold flex items-center gap-1.5`.

### 4. Respuestas con Paleta Institucional Obligatoria
- Las opciones de respuesta deben usar los tokens oficiales:
  - **No seleccionada:** `bg-[#FAF7F2] border-2 border-[#DDD0BF] text-[#2B1D14] hover:bg-[#EFE8DC] hover:border-[#8D5B36]`.
  - **Seleccionada:** `bg-[#3C2415] text-white border-2 border-[#3C2415] shadow-md ring-2 ring-[#3C2415] ring-offset-1`.
  - **Radio circular:** `w-5 h-5 rounded-full border-2`. Cuando se selecciona: `border-white bg-[#691C32]` con punto blanco interno.
  - **Badges de puntuación/riesgo:** Usar tonos sobrios café/arena (`bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]` no seleccionado, `bg-[#5A3A25] text-[#FAF7F2] border-[#C8AD8D]` seleccionado). Prohibido usar paletas arcoíris no institucionales.

### 5. Puntaje Único en la Bottom Bar
- En la barra de acción inferior (`BottomActionBar`), el puntaje en vivo debe mostrarse **una sola vez** en el bloque de métrica con su badge de clasificación (`{puntuacionTotal} / {maxPuntos} pts`).
- En el lado izquierdo sólo se muestra el avance de criterios ("X de Y reactivos · Completo para guardar / Z pendientes"). Prohibido meter el puntaje dos veces.

### 6. Modal de Guardado sin Exceso de Colores
- El modal (`ResumenModal`) mantiene una paleta institucional limpia (`bg-[#FAF7F2]`, bordes `#D5C9B8` y `#DDD0BF`).
- La alerta o nivel de riesgo utiliza **un único color semántico** (rojo para alto riesgo, ámbar para riesgo medio/moderado, verde/azul para riesgo bajo/sin riesgo).
- Los desgloses de reactivos usan fondo `#FAF7F2` y badges discretos en café `#EFE8DC`/`#7B4D29`.

### 7. Estructura de Información Normalizada en el Modal
El modal debe seguir estrictamente este orden:
1. Cabecera contextual (icono de riesgo + título + subtítulo con anexo INGER + botón cerrar `X`).
2. Tarjeta principal de puntaje con número grande y badge de clasificación.
3. Desglose de reactivos o criterios evaluados.
4. Observaciones clínicas de la consulta (si existen).
5. Cuadrícula de metadatos clínicos de 4 columnas: Paciente, Evaluador, Evaluación (`Test #{numeroEvaluacion}`), Folio Clínico (`folio`).
6. Botones de acción: `Imprimir Resumen`, `Ver en Historial` y botón café institucional `Aceptar`.

### 8. Protección Contra Guardados Duplicados y Reseteo Dinámico
- **Botón `Guardar Evaluación` (`BottomActionBar`):**
  - Recibe la prop `idTestGuardado`.
  - Cuando `idTestGuardado` existe (evaluación confirmada en la base de datos), el botón se deshabilita automáticamente (`disabled={enviando || !todasRespondidas || Boolean(idTestGuardado)}`), cambia su texto a **"Evaluación Guardada"** con icono `CheckCircle2` y estilo verde inactivo institucional.
- **Banner Superior Post-Guardado:**
  - Despliega confirmación con folio/test y **exclusivamente el botón "Ver Resumen"**.
  - Prohibido incluir "Ver en Historial" en este banner para que el médico no pierda de vista el formulario y pueda reabrir el resumen tantas veces como necesite.
- **Reseteo Dinámico:**
  - Al pulsar "Restablecer" se limpian `idTestGuardado`, folios y modales, sin confirmaciones innecesarias si ya fue guardado.
  - Al modificar cualquier respuesta o presionar "Auto-llenar", se desvincula `idTestGuardado` para permitir guardar la nueva modificación.
6. Pie de acciones: Botón "Imprimir Resumen" (izquierda), Botón "Ver en Historial" y Botón "Aceptar" (derecha).

### 8. Puntuación Mostrada una Sola Vez en el Modal
- El puntaje cuantitativo se despliega **únicamente** en la tarjeta principal de puntaje (`text-3xl sm:text-4xl font-extrabold text-[#2B1D14]`).
- No duplicar la puntuación en la cabecera ni en los metadatos.

### 9. Prohibido Inventar Interpretaciones Clínicas y Pautas de Actuación
- El microservicio y el modal muestran únicamente la clasificación diagnóstica oficial del instrumento según la guía técnica del INGER.
- No generar párrafos de "interpretación clínica" inventados ni listas de "pautas de actuación" que sobrecarguen la interfaz y no correspondan a la ficha técnica oficial.

### 10. Botón de Retorno del Historial Adaptativo y Único
- **No debe haber dos botones para volver en la vista de historial**.
- El botón de retroceso en la Top Bar es el único y adapta su texto y acción según el origen de la navegación:
  - Si se accede desde el Shell (`origen === 'shell'`): el botón dice **"Menú"** y navega a `/sesion`.
  - Si se accede desde la evaluación en curso (`origen === 'test'`): el botón dice **"Volver a evaluación"** y regresa a la vista de formulario.
  - Si se accede desde el modal de resultados (`origen === 'modal'`): el botón dice **"Volver a evaluación"**, regresa a la vista de formulario y **vuelve a abrir automáticamente el modal de resultados**.
- En la sub-cabecera arena del historial **NO** debe existir ningún botón de "Volver a evaluación"; sólo deben estar los botones de "Actualizar" y "Nueva Evaluación".

### 11. Top Bar del Historial Idéntica a la del Test
- La Top Bar de `HistorialView` comparte la misma altura, padding, colores (`bg-[#3C2415]`, borde `#B38E5D`), logotipo y cajetines de Paciente y Evaluador que `HeaderEvaluacion`.

### 12. Mostrar el ID del Paciente sin Redundancia (No Triplicar)
- En `HistorialView`, el ID del paciente se muestra en el cajetín de la Top Bar y una sola vez en el subtítulo descriptivo ("Registro histórico de evaluaciones aplicadas al paciente P-001"). No repetirlo innecesariamente.

### 13. Estructura Estándar del Historial Longitudinal
- **3 Tarjetas de Métricas Resumen:** "Total Evaluaciones", "Última Valoración" (fecha) y "Diagnóstico Reciente" (badge + puntuación).
- **Lista de Evaluaciones:** Cada tarjeta histórica muestra el identificador correlativo con insignia monoespaciada `TEST #{item.numeroEvaluacion}`, el `Folio: {item.folio}`, la fecha, el puntaje obtenido y el badge de riesgo.

### 14. Modal de Detalle de Evaluación Histórica Idéntico a ResumenModal
- Al hacer clic en una evaluación histórica, el modal de detalle completo reproduce con exactitud la estructura de `ResumenModal`: Tarjeta de puntaje -> Criterios valorados con notas -> Observaciones -> 4 columnas de metadatos clínicos -> Pie con Imprimir y Cerrar.

### 15. Formato de Base de Datos Obligatorio: `numero_evaluacion` y `folio`
Para evitar confusiones en el número de test de cada paciente:
1. **Migración Flyway SQL:**
   ```sql
   ALTER TABLE test_<nombre>
       ADD COLUMN numero_evaluacion INT NOT NULL DEFAULT 1 COMMENT 'Número correlativo de evaluación del paciente (1, 2, 3...)',
       ADD COLUMN folio VARCHAR(32) DEFAULT NULL COMMENT 'Folio clínico compuesto (ej. BRAD-0001)';

   ALTER TABLE test_<nombre>
       ADD UNIQUE INDEX uq_test_<nombre>_folio (folio),
       ADD INDEX idx_<nombre>_paciente_eval (uid_paciente, numero_evaluacion);

   ALTER TABLE inbox_events
       ADD COLUMN folio VARCHAR(32) DEFAULT NULL,
       ADD COLUMN numero_evaluacion INT DEFAULT NULL;
   ```
2. **Cálculo en Backend (Worker / Service):**
   - Calcular `numeroEvaluacion = testRepository.findMaxNumeroEvaluacionByUidPaciente(uidPaciente).orElse(0) + 1;`.
   - Asignar `folio = String.format("<SIGLAS>-%04d", testEntity.getIdTest());`.
   - Persistir ambos en `test_<nombre>` y en `inbox_events`.
   - Exponer ambos campos en `OperationStatusResponseDTO`, `HistorialItemDTO` y `TestDetalleResponseDTO`.

---

## Cómo Integrar en un Nuevo Microfrontend (`mf-<nuevo-test>`)

1. Copiar los archivos de `componentes-base/` a `microservicios/<area>/<nuevo-test>/mf-<nuevo-test>/src/components/`:
   - `HeaderEvaluacion.tsx`
   - `BottomActionBar.tsx`
   - `CriterioCard.tsx`
   - `ResumenModal.tsx`
   - `HistorialView.tsx`
2. Copiar `pacienteService.ts` a `src/services/pacienteService.ts`.
3. En `App.tsx`:
   - Gestionar `vista` (`'form' | 'historial'`) y `origenHistorial` (`'shell' | 'test' | 'modal'`).
   - Implementar `handleVolverAEvaluacion()`:
     ```tsx
     const handleVolverAEvaluacion = () => {
       setVista('form');
       if (origenHistorial === 'modal') {
         setModalAbierto(true);
       }
     };
     ```
   - Renderizar `HeaderEvaluacion` arriba, el listado de `CriterioCard` en el cuerpo, `BottomActionBar` fijada abajo, y `ResumenModal` / `HistorialView` según corresponda.

