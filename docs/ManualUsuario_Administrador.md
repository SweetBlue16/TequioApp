# Manual de Usuario: Administrador y Administrador Maestro

**Tequio — Plataforma de Compras Colectivas Directas**

| Campo | Detalle |
| :--- | :--- |
| **Rol destinatario** | Administrador y Administrador Maestro |
| **Versión** | 1.0 |
| **Fecha** | 10 de diciembre de 2026 |
| **Institución** | Universidad Veracruzana — FEI |
| **Dirección de acceso** | https://tequio-app-taupe.vercel.app/ |

---

## 1. Introducción y requisitos básicos

Bienvenido al manual de administración de Tequio, la plataforma que conecta de manera directa a compradores y pequeños productores locales de la región de Xalapa y sus alrededores. Este documento reúne las operaciones de supervisión logística y control de accesos que sostienen el funcionamiento ordenado de la plataforma.

Dentro del área administrativa existen dos perfiles con responsabilidades diferenciadas:

* **Administrador:** Supervisa la operación diaria de los lugares físicos donde se entregan los pedidos, manteniendo actualizado el catálogo de puntos de entrega autorizados con su ubicación en el mapa, y monitorea el comportamiento general de las ventas y usuarios desde el panel de métricas globales.
* **Administrador Maestro:** Cuenta con el nivel más alto de seguridad dentro del sistema y es el único autorizado para registrar formalmente a nuevos administradores operativos, validando cada alta mediante un código de autorización enviado a su correo electrónico.

Para trabajar desde tu panel administrativo sin inconvenientes solo requieres lo siguiente:

* Un navegador web actualizado, como Google Chrome, Microsoft Edge, Firefox o Safari, en computadora o dispositivo móvil.
* Conexión estable a internet para cargar el mapa interactivo y exportar reportes.
* Acceso inmediato a tu correo electrónico registrado, indispensable para recibir alertas, códigos de recuperación y, en el caso del Administrador Maestro, códigos de acceso en dos pasos y de autorización.
* Ser mayor de 18 años, requisito obligatorio para cualquier cuenta registrada en Tequio.

---

## 2. Acceso y gestión de cuenta

### 2.1 Alta de cuentas administrativas

A diferencia de los compradores y productores, las cuentas de Administrador no se crean desde el formulario público de registro. Un nuevo administrador solo puede integrarse a la plataforma cuando el Administrador Maestro captura sus datos y autoriza formalmente su cuenta. Al completarse ese proceso, el nuevo administrador recibe un correo electrónico de confirmación para comenzar a usar sus credenciales.

### 2.2 Inicio de sesión

El acceso varía ligeramente según tu perfil administrativo:

#### Para Administrador

1. Abre la dirección de acceso de Tequio y haz clic en **Ingresar** en la parte superior de la pantalla.
2. Captura tu correo electrónico o tu número de teléfono registrado junto con tu contraseña.
3. Presiona **Iniciar sesión** para entrar directamente a tu panel de administración.

#### Para Administrador Maestro con verificación en dos pasos

Por seguridad, el inicio de sesión del Administrador Maestro exige una verificación adicional cada vez que intenta ingresar:

1. Escribe tu correo electrónico o teléfono y tu contraseña en la pantalla de acceso y haz clic en **Iniciar sesión**.
2. Al validarse tus credenciales, Tequio enviará de forma automática un código de un solo uso a tu correo electrónico y mostrará una pantalla de verificación.
3. Revisa tu bandeja de entrada o la carpeta de correo no deseado, copia el código recibido e ingrésalo en los recuadros correspondientes.
4. Confirma el código para ingresar a tu panel del Administrador Maestro.

> **Importante:** Cada código de un solo uso expira a los 15 minutos y admite un máximo de 3 intentos fallidos. Si agotas los intentos, el sistema te devolverá a la pantalla de inicio de sesión y enviará un correo de alerta a tu cuenta. Si alguna vez recibes un código de inicio de sesión sin haberlo solicitado, cambia tu contraseña de inmediato y reporta el incidente al área de seguridad de Tequio.

### 2.3 Recuperación de contraseña

Si olvidaste tu contraseña, puedes restablecerla en cualquier momento:

1. Desde la pantalla de inicio de sesión, selecciona el enlace **Olvidé mi contraseña**.
2. Escribe el correo electrónico vinculado a tu cuenta y presiona **Recuperar cuenta**.
3. Busca en tu correo el mensaje con el código temporal de restablecimiento.
4. De vuelta en Tequio, captura el código recibido, escribe tu nueva contraseña, repítela para confirmarla y haz clic en **Restablecer contraseña**.

Una vez confirmado el cambio, podrás iniciar sesión con tu nueva clave. Recuerda que este código también caduca a los 15 minutos y se invalida al tercer intento incorrecto.

### 2.4 Edición de perfil y fotografía

Tanto el Administrador como el Administrador Maestro pueden actualizar sus datos personales desde su panel lateral:

1. Haz clic en **Gestionar perfil** o **Mi perfil** en el menú lateral.
2. Presiona **Editar perfil** para habilitar el formulario de edición.
3. Modifica tu nombre, apellidos, número de teléfono a 10 dígitos, localidad o biografía.
4. Si deseas actualizar tu foto de perfil, selecciona una imagen desde tu dispositivo.
5. Haz clic en **Guardar cambios** para aplicar los ajustes, o en **Cancelar** si prefieres salir sin modificar nada.

> **Nota sobre imágenes:** La fotografía de perfil debe estar en un formato común como JPG o PNG y no superar los 5 MB de peso. Tu nombre y apellidos deben tener al menos 3 letras cada uno para que el sistema guarde los cambios.

---

## 3. Guía paso a paso por funcionalidad

### 3.1 Gestionar puntos de entrega autorizados con mapa interactivo

Esta sección es exclusiva del rol **Administrador** y te permite administrar los lugares físicos oficiales donde los productores entregan los paquetes cerrados a los compradores. Para entrar, haz clic en **Puntos de entrega** en el menú lateral.

Al abrir el módulo verás el listado completo de ubicaciones registradas con su nombre, dirección, municipio, horario de atención y estado actual. En la parte superior cuentas con una barra de búsqueda y un filtro por estado para ubicar cualquier sede con rapidez.

#### Dar de alta un punto de entrega

1. Presiona el botón **Agregar punto de entrega**.
2. Completa el formulario con el nombre del punto, calle, número, colonia, código postal, ciudad o municipio, referencias para ubicar el lugar y horario de atención.
3. En el mapa interactivo que aparece debajo del formulario, busca y selecciona la ubicación exacta del lugar físico.
4. Haz clic en **Continuar**. El sistema validará que todos los datos sean correctos y comprobará que no exista otro punto con el mismo nombre y dirección.
5. Revisa con atención la pantalla de resumen con la dirección completa, el horario y el punto marcado en el mapa, y presiona **Confirmar registro**.
6. Cuando aparezca el aviso confirmando que el punto quedó registrado con estado **Activo**, haz clic en **Aceptar**.

#### Editar un punto de entrega existente

1. En la tabla de puntos registrados, ubica el lugar que necesitas modificar y haz clic en **Editar**.
2. El formulario se abrirá con los datos actuales precargados. Corrige la dirección, las referencias, el horario o ajusta el marcador en el mapa interactivo según corresponda.
3. Haz clic en **Guardar cambios** para pasar a la pantalla de resumen de edición.
4. Verifica los datos actualizados y presiona **Confirmar**. Al aceptar el mensaje de éxito, la tabla reflejará de inmediato los cambios.

#### Desactivar un punto de entrega

Si un lugar físico dejará de operar como sede de recolección, puedes desactivarlo desde la columna de acciones:

1. Ubica el punto activo en la lista y haz clic en **Desactivar**.
2. Confirma la operación cuando el sistema te lo solicite.

> **Restricción importante:** Un punto de entrega que esté asociado a lotes activos o a lotes confirmados no puede eliminarse ni darse de baja de forma permanente, ya que existen pedidos comprometidos en esa sede. Al quedar inactivo un punto sin compromisos vigentes, deja de aparecer disponible para nuevas campañas mientras se conserva su historial en lotes pasados.

### 3.2 Consultar el dashboard global de transacciones y exportar reportes

Desde la opción **Estadísticas** del menú lateral, el **Administrador** puede supervisar el rendimiento general de toda la plataforma en un rango de fechas específico.

1. Selecciona una **Fecha inicial** y una **Fecha final** en la parte superior para definir el periodo que quieres analizar.
2. Revisa los indicadores y gráficas que el sistema calcula de forma automática para el periodo elegido:

| Sección del dashboard | Información que presenta |
| :--- | :--- |
| **Indicadores globales** | Total de usuarios registrados, productores nuevos, lotes activos, tasa de éxito de las campañas y monto de ventas totales simuladas. |
| **Volumen de transacciones** | Gráfica comparativa de la actividad de apartados a lo largo de las semanas del periodo. |
| **Crecimiento de usuarios** | Evolución mensual de nuevas cuentas registradas en la plataforma. |
| **Rendimiento de puntos de entrega** | Tabla comparativa con el volumen de pedidos y entregas completadas en cada sede autorizada. |
| **Últimas transacciones** | Registro reciente de apartados con su identificador de pedido, monto y estado del pago. |

#### Exportar reportes en Excel y PDF

Dentro del panel de estadísticas cuentas con las herramientas de exportación para respaldar tus revisiones periódicas. Elige el rango de fechas que deseas documentar y selecciona la opción de descarga en **Excel** si necesitas trabajar con los datos en una hoja de cálculo, o en **PDF** si prefieres un documento listo para compartir o archivar.

> **Nota:** La consulta del dashboard y la descarga de reportes son operaciones únicamente informativas y no alteran ningún dato de lotes, usuarios ni pagos dentro de Tequio.

### 3.3 Registrar y autorizar nuevos administradores — Exclusivo del Administrador Maestro

Las operaciones de esta sección aparecen únicamente cuando inicias sesión con una cuenta de **Administrador Maestro**.

#### Registrar un nuevo administrador

1. En el menú lateral del Administrador Maestro, entra a **Gestionar administradores** y haz clic en **Registrar administrador**.
2. Completa el formulario con los datos de la persona que asumirá el rol: nombre, apellido paterno, apellido materno, correo electrónico, número de teléfono a 10 dígitos, fecha de nacimiento, contraseña y confirmación de contraseña.
3. Haz clic en **Registrar**.
4. El sistema validará los campos y enviará un código de autorización de un solo uso a tu propio correo electrónico de Administrador Maestro.
5. Revisa tu bandeja de entrada o correo no deseado, copia el código recibido e ingrésalo en los recuadros de la pantalla de verificación.
6. Presiona **Autorizar creación de la cuenta**.

Al validarse el código, verás el aviso confirmando que se creó la cuenta de administrador y Tequio enviará un correo automático a la nueva persona administradora notificándole su alta.

> **Validaciones obligatorias:** El nombre y los apellidos deben tener al menos 3 letras, el teléfono debe incluir 10 dígitos y la persona registrada debe ser mayor de 18 años. El código de autorización expira a los 15 minutos y se anula tras 3 intentos equivocados.

#### Completar una autorización pendiente o solicitar un código nuevo

Si cerraste la ventana antes de ingresar el código de autorización, o si el código expiró antes de concluir el trámite, no necesitas capturar todo el formulario de nuevo:

1. Entra a **Autorizar cuenta** en tu menú lateral, o haz clic en el enlace **Autoriza la creación de la cuenta aquí** que aparece debajo del formulario de registro.
2. Captura el correo electrónico del administrador cuya solicitud quedó pendiente y escribe el código de autorización vigente.
3. Haz clic en **Autorizar** para activar la cuenta.
4. Si el código ya venció o agotaste los 3 intentos, presiona el enlace **Solicita un nuevo código aquí** para recibir un código actualizado en tu correo de Administrador Maestro y completar el alta.

---

## 4. Preguntas frecuentes y solución de problemas cotidianos

### ¿Por qué no puedo desactivar un punto de entrega autorizado?
Tequio bloquea la baja definitiva de cualquier punto de entrega que esté asignado a lotes activos o a lotes confirmados que todavía tienen entregas por realizarse. Esto protege a compradores y productores que ya tienen una cita acordada en esa ubicación. Cuando terminen las campañas vinculadas a ese lugar, podrás desactivarlo sin problema y dejará de estar disponible para nuevos lotes.

### ¿Qué hago si el mapa interactivo no carga al agregar o editar un punto de entrega?
Si ocurre una interrupción en el servicio de mapas o una caída breve de tu conexión, Tequio conserva toda la información que ya escribiste en el formulario para que no tengas que empezar desde cero. Revisa tu conexión a internet y haz clic en **Reintentar** hasta que el mapa vuelva a mostrarse, ya que todos los puntos autorizados requieren una ubicación geográfica válida para guardarse.

### ¿Qué pasa si venció mi código de acceso en dos pasos o el código para autorizar un nuevo administrador?
Todos los códigos temporales enviados por correo caducan a los 15 minutos y dejan de ser válidos tras 3 intentos fallidos. Si se trataba del acceso en dos pasos del Administrador Maestro, vuelve a iniciar sesión desde cero para recibir un código nuevo y revisa tu correo por si llegó un aviso de seguridad. Si se trataba de la autorización de un nuevo administrador, entra a **Autorizar cuenta**, escribe el correo pendiente y utiliza la opción para solicitar un código nuevo.

### ¿Por qué me avisa que el punto de entrega está duplicado o que el correo del administrador ya existe?
Al registrar una sede, el sistema impide crear dos puntos de entrega con el mismo nombre y dirección para evitar confusiones a los productores y compradores; si necesitas corregir un dato de ese lugar, usa la opción **Editar** en lugar de crear uno nuevo. En el caso del alta de administradores, si el correo ya tiene una cuenta registrada, el sistema cancela la duplicación y envía un correo de alerta al Administrador Maestro para confirmar si fue un intento legítimo o si conviene cambiar su contraseña.

### ¿Por qué el dashboard global no muestra datos o marca error en las fechas?
Verifica primero que la **Fecha inicial** no sea posterior a la **Fecha final**, ya que el sistema rechaza rangos invertidos y te pedirá corregirlos antes de actualizar las gráficas. Si el rango es correcto pero todos los indicadores aparecen en cero, significa que todavía no existen transacciones ni registros de actividad dentro de ese periodo en la plataforma.