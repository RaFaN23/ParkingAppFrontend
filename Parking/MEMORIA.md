# Memoria del proyecto · ParkControl (Frontend Angular)

**Módulo:** DWEC · 2.º DAW
**Caso 4:** ParkControl (movilidad y estancias)
**Autor:** Rafael J Villavicencio Indacochea
**Centro:** SAFA Nuestra Señora de los Reyes (Sevilla)
**Curso:** 2026/2027
**Repositorio:** https://github.com/RaFaN23/ParkingAppFrontend

## 1. Introducción

ParkControl es una aplicación web de gestión de aparcamientos desarrollada con Angular. Permite administrar las plazas de un parking y gestionar entradas, salidas, tickets, tarifas, promociones, abonados e informes.

La aplicación está dividida en dos partes:

- **Frontend:** Angular, TypeScript, HTML y CSS.
- **Backend:** Spring Boot, que ofrece una API REST con JWT y se comunica con una base de datos PostgreSQL.

### 1.1. Roles y pantallas

Cada usuario ve solo la zona que corresponde a su rol:

| Rol | Pantallas | Ruta |
| --- | --- | --- |
| **ADMIN** | Panel principal, mapa de plazas, entradas, salidas, tickets, tarifas, promociones, abonados e informes | `/` |
| **OPERADOR** (cabina) | Barrera de entrada, cajero con el importe en curso, mapa de plazas y tickets | `/operador` |
| **ABONADO** | Disponibilidad por planta y tipo, tarifa vigente y mis tickets | `/abonado` |

## 2. Estructura del proyecto y decisiones técnicas

### 2.1. Carpetas del proyecto

| Carpeta | Contenido | Función |
| --- | --- | --- |
| `components/` | Una carpeta por pantalla (`.ts`, `.html`, `.css`) y `compartido/` | Pantallas y piezas reutilizables (paginación, iconos, detalle de ticket). |
| `services/` | Un servicio por recurso (`PlazaServicio`, `TicketServicio`...) | Realizan las peticiones HTTP al backend. |
| `models/` | Interfaces y clases de dominio | Definen la estructura de los datos y su comportamiento. |
| `guards/` | `authGuard` y `rolGuard` | Controlan el acceso a las rutas según la sesión y el rol. |
| `interceptors/` | `authInterceptor` | Añade el token a las peticiones y gestiona el 401. |
| `util/` | Formato, cálculo de importe y mensajes de error | Funciones auxiliares sin dependencia de Angular. |
| `environments/` | `environment.ts` | Centraliza la URL de la API (`apiUrl`). |

Componentes principales: `barraLateral` (menú según el rol), `cabecera`, `shell` (estructura común), `dashboard`, `mapaPlazas`, `barreraEntrada`, `cajero`, `disponibilidad` y `misTickets`.

### 2.2. Interfaces y clases de dominio

Los datos que llegan de Spring Boot se tipan con **interfaces** de TypeScript (`Plaza`, `TicketListado`, `Tarifa`...), que describen la forma del JSON y permiten detectar errores al compilar.

Cuando hay comportamiento se usa una **clase**. `PlazaDominio` es una clase abstracta con tres subclases: `PlazaNormal`, `PlazaMovilidadReducida` y `PlazaCargador`. Cada subclase redefine la etiqueta del tipo y el símbolo de la plaza libre (**herencia y polimorfismo**), y el método heredado `simbolo()` decide qué se dibuja según el estado (libre, ocupada o bloqueada). El método estático `desdeDto()` crea la subclase adecuada a partir de lo que devuelve la API. El mapa de plazas la usa para pintar cada plaza sin condicionales por tipo en el componente.

### 2.3. Dónde se guarda la sesión

Al iniciar sesión, el backend devuelve un token JWT. `AuthServicio` lo guarda en el navegador y expone el estado de sesión mediante señales (`signal` y `computed`). Se ofrece la opción «Recordarme»:

| Opción | Dónde se guarda | Duración | Observación |
| --- | --- | --- | --- |
| Recordarme **activado** | `localStorage` | Hasta cerrar sesión o caducar el token | Sobrevive al cerrar el navegador. |
| Recordarme **desactivado** | `sessionStorage` | Hasta cerrar la pestaña | Más corto y más prudente en equipos compartidos. |
| Solo en memoria | Variable de la aplicación | Hasta recargar la página | Más seguro, pero obliga a iniciar sesión en cada recarga. |
| Cookie `HttpOnly` | Cookie del servidor | Configurable | La opción más segura, pero exige cambios en el backend (CORS con credenciales y CSRF). |

**Decisión:** Web Storage, porque el backend entrega el token en el cuerpo de la respuesta y lo espera en la cabecera `Authorization: Bearer`. Su inconveniente es que un script malicioso (XSS) podría leerlo, por lo que se evita insertar HTML sin sanear y se deja la cookie `HttpOnly` como mejora futura.

El usuario y su rol se leen **decodificando el propio JWT** (la parte central es JSON en Base64) solo para adaptar la interfaz. La seguridad real la comprueba el backend en cada petición. Al arrancar, si el token guardado ya ha caducado, se descarta.

### 2.4. Rutas y control de acceso por rol

Las rutas están en `app.routes.ts`, todas con carga perezosa (`loadComponent`) y colgando de `Shell` (barra lateral y cabecera compartidas).

- `authGuard`: si no hay sesión, redirige a `/login`.
- `rolGuard(['OPERADOR'])`: función que devuelve un guard con los roles permitidos. Si el usuario tiene otro rol, lo lleva a **su** pantalla de inicio en lugar de echarlo de la aplicación.
- El menú lateral cambia según el rol, pero ocultar un enlace no es seguridad: si alguien fuerza una URL, el backend responde 403.

### 2.5. Interceptor y gestión de errores

`authInterceptor` clona cada petición dirigida a la API y le añade `Authorization: Bearer <token>` (no se añade en `/auth/`). Si el servidor responde 401, cierra la sesión y vuelve al login.

La función `mensajeError()` convierte cualquier error de `HttpClient` en un texto para el usuario: sin conexión con el servidor, errores de validación del backend o mensaje genérico.

### 2.6. Diseño de la interfaz

La interfaz usa PrimeNG con el tema Aura y estilos CSS propios, con una barra lateral y una zona principal. Se ha buscado una apariencia uniforme en todas las pantallas.

### 2.7. Estados de carga y errores

Toda pantalla que consulta datos contempla tres estados:

- **Cargando:** mientras se espera la respuesta.
- **Correcto:** cuando llegan los datos.
- **Error:** cuando falla la comunicación; se muestra un mensaje en lugar de dejar la pantalla vacía.

### 2.8. Cálculo del importe en el cliente

El endpoint `GET /tickets/{matricula}/importe` no tiene en cuenta las promociones, pero el backend sí las aplica al cobrar. Para que el operador vea el total real antes de cobrar, `util/importe.ts` repite la misma fórmula: resta minutos de promoción y de cortesía, multiplica por el precio por minuto y limita al tope por cada 24 h. El importe definitivo lo calcula siempre el servidor; el del cliente es informativo. El cobro pide una confirmación en dos pasos porque libera la plaza y no se puede deshacer.

## 3. Comunicación cliente-servidor y pruebas de red

La comunicación entre Angular y Spring Boot se realiza mediante una API REST con `HttpClient`. Los filtros se envían con `HttpParams` (parámetros de la URL) en lugar de concatenar texto a mano.

| Método | Función |
| --- | --- |
| GET | Consultar información. |
| POST | Crear registros o realizar operaciones (entrada, cobro, promoción). |
| PATCH / PUT | Modificar información (por ejemplo, bloquear una plaza). |
| DELETE | Eliminar información cuando el endpoint lo permite. |

Ejemplos de peticiones utilizadas:

| Pantalla | Petición | Función | Actualización |
| --- | --- | --- | --- |
| Panel principal | GET `/api/v1/plazas` | Obtener las plazas. | Al entrar |
| Mapa de plazas | GET `/api/v1/plazas` | Mostrar las plazas por planta. | Cada 15 s |
| Disponibilidad | GET `/api/v1/plazas/disponibilidad` | Plazas libres por planta y tipo (filtro `?tipo=`). | Cada 10 s |
| Barrera de entrada | POST `/api/v1/tickets` | Registrar una entrada. | Lista cada 10 s |
| Cajero | GET `/api/v1/tickets/{matricula}/importe` | Importe en curso. | Cada 5 s |
| Cajero | POST `/api/v1/tickets/{matricula}/pagar` | Cobrar y liberar la plaza. | Al pulsar «Cobrar» |
| Mis tickets | GET `/api/v1/tickets` | Tickets del abonado (filtrados por el backend). | Cada 30 s |
| Tarifas | GET `/api/v1/tarifas/vigente` | Tarifa en vigor. | Al entrar |
| Informes | GET `/api/v1/informes/...` | Recaudación y ocupación. | Al entrar |

### 3.1. Evidencias de la pestaña Red (Network)

Con el backend en marcha, se ha usado la pestaña **Network** de las herramientas de desarrollo para comprobar las peticiones reales.

**Petición `GET /api/v1/plazas` en el Panel principal**

![Petición GET /plazas en la pestaña Network](docs/capturas/01-network-plazas.png)

**Respuesta JSON con los datos de las plazas (pestaña Response)**

![Respuesta JSON de /plazas](docs/capturas/02-response-plazas.png)

**Mapa de plazas: petición que obtiene las plazas**

![Petición del mapa de plazas](docs/capturas/03-network-mapa.png)

**Error de comunicación con el backend**

![Error devuelto por el backend](docs/capturas/04-error-backend.png)

**Parámetros enviados en la petición (Query String Parameters)**

![Parámetros del filtro en la URL](docs/capturas/05-parametros-filtro.png)

### 3.2. Comprobaciones realizadas

Se ha comprobado la comunicación entre Angular y Spring Boot con los datos almacenados en PostgreSQL:

- Obtención de las plazas desde la base de datos y su reparto por plantas.
- Visualización de datos en el panel, el mapa y el resto de pantallas.
- Comprobación de las respuestas del servidor desde el navegador (código de estado, cabeceras y cuerpo).
- Comportamiento ante un error de comunicación.

Además, las vistas de OPERADOR y ABONADO se probaron con un servidor simulado (mismos endpoints y JWT con rol) y un script de Playwright en Chromium: 36 comprobaciones correctas, entre ellas el menú de cada rol, la redirección al entrar en la zona de otro rol, que no se hace ninguna petición que el backend prohíba a ese rol, el refresco automático del cajero y la confirmación del cobro. Esta prueba complementa, pero no sustituye, las capturas con el backend real.

## 4. Herramientas de depuración

Durante el desarrollo se usaron las herramientas de desarrollo de Opera y Microsoft Edge:

- **DevTools → Network:** peticiones HTTP, respuestas, códigos de estado y tiempos. Sirvió para verificar el token, los códigos de error y el ritmo del refresco automático.
- **DevTools → Console:** errores de JavaScript, TypeScript y Angular.
- **DevTools → Sources:** archivos TypeScript del proyecto y puntos de interrupción.
- **DevTools → Application:** contenido de Local Storage y Session Storage (dónde está el token según «Recordarme»).
- **Angular DevTools:** inspección del árbol de componentes y de las señales.

**EDGE · Network**

![EDGE Network](docs/capturas/06-chrome-network.png)

**EDGE · Console**

![EDGE Console](docs/capturas/07-chrome-console.png)

**EDGE · Sources**

![Chrome Sources](docs/capturas/08-chrome-sources.png)

**EDGE · Network**

![Edge Network](docs/capturas/09-edge-network.png)

## 5. Pruebas en dos navegadores

Se ha probado ParkControl en dos navegadores:

- Opera.
- Microsoft Edge.

Ambos están basados en Chromium, por lo que comparten el motor de renderizado y de JavaScript; aun así son navegadores distintos, con sus propias herramientas y configuración. Las pruebas se hicieron con el backend de Spring Boot y PostgreSQL en funcionamiento. En cada uno se comprobaron el acceso, la navegación, la carga de datos y la comunicación con el backend.

| Navegador | Panel principal | Mapa de plazas |
| --- | --- | --- |
| Opera | ![Chrome dashboard](docs/capturas/10-chrome-dashboard.png) | ![Chrome mapa](docs/capturas/11-chrome-mapa.png) |
| Microsoft Edge | ![Edge dashboard](docs/capturas/12-edge-dashboard.png) | ![Edge mapa](docs/capturas/13-edge-mapa.png) |

**Resultado:** _Es lo mismo en ls  dos._

## 6. Comunicación asíncrona: ventajas, inconvenientes y mecanismos

### 6.1. Por qué se utiliza comunicación asíncrona

Una petición HTTP puede tardar desde milisegundos hasta varios segundos. Si el navegador esperase de forma síncrona, la página quedaría bloqueada. Con comunicación asíncrona la interfaz sigue respondiendo y se actualiza cuando llega la respuesta.

| Ventajas | Inconvenientes |
| --- | --- |
| La interfaz no se bloquea mientras llegan los datos. | Hay que controlar los errores. |
| Permite realizar varias peticiones a la vez. | Las respuestas pueden llegar en distinto orden. |
| Actualiza solo la información necesaria. | Hay que gestionar los estados de carga. |
| Es la base del refresco automático. | Es más difícil de depurar y, si no se limpia, una petición puede llegar con la pantalla ya cerrada. |

### 6.2. Mecanismos de comunicación asíncrona

| Mecanismo | Funcionamiento | Utilidad |
| --- | --- | --- |
| Callbacks | Ejecutan una función cuando termina una operación. | Operaciones sencillas; se anidan con facilidad. |
| Promesas | Representan una operación que terminará en el futuro. | Peticiones con una única respuesta. |
| async/await | Permite escribir promesas con aspecto secuencial. | Código asíncrono fácil de leer. |
| Observables | Emiten valores de forma asíncrona y se pueden cancelar. | Comunicación HTTP en Angular. |

En ParkControl se usa `HttpClient`, que devuelve `Observable`. Se recibe el resultado con `subscribe({ next, error })`, donde `next` recibe los datos y `error` gestiona el fallo, y se transforma la respuesta con `pipe(map(...))` cuando hace falta. Cuando una petición depende de otra (por ejemplo, buscar el ticket y después pedir su detalle) se anida el segundo `subscribe` dentro del primero, sin operadores avanzados de RxJS.

### 6.3. Actualización de la información

Hay varias técnicas para mantener una pantalla actualizada:

| Técnica | Funcionamiento | Ventajas | Inconvenientes |
| --- | --- | --- | --- |
| **Polling** (utilizada) | El cliente repite la petición cada cierto tiempo con `setInterval`. | Sencilla; funciona con cualquier API REST sin cambios en el backend. | Peticiones innecesarias si nada cambia; retraso de hasta N segundos. |
| Long polling | El servidor retiene la petición hasta que hay novedades. | Menos retraso. | Más complejo y ocupa conexiones. |
| Server-Sent Events | El servidor envía eventos por una conexión HTTP abierta. | Tiempo real y reconexión automática. | Requiere soporte del backend. |
| WebSocket (STOMP) | Canal bidireccional permanente. | Tiempo real y baja latencia. | Más complejo; el backend actual no lo ofrece. |

**Decisión:** polling, porque el backend solo expone una API REST y las pantallas no necesitan una latencia inferior a unos segundos (el importe de un ticket cambia como mucho cada minuto). Los periodos se eligieron según lo rápido que cambia cada dato: cajero 5 s, barrera y disponibilidad 10 s, mapa 15 s y mis tickets 30 s.

Para evitar fugas de memoria, cada componente guarda el identificador del temporizador y ejecuta `clearInterval` en `ngOnDestroy`, de modo que las peticiones se detienen al abandonar la pantalla. El cajero también detiene su temporizador al cobrar o limpiar el ticket.

## 7. Clasificación de librerías y herramientas

### 7.1. Librerías para actualizaciones dinámicas

| Librería o API | Tipo | Qué aporta | ¿Se usa? |
| --- | --- | --- | --- |
| Angular signals (`signal`, `computed`) | Reactividad de estado | La plantilla se repinta sola cuando cambia el estado. | Sí |
| HttpClient | Cliente HTTP | Peticiones tipadas, interceptores y `HttpParams`. | Sí |
| RxJS | Programación reactiva | Observables y operadores básicos (`map`, `tap`, `catchError`). | Sí, nivel básico |
| `setInterval` (navegador) | Temporizador | Polling sencillo. | Sí |
| `@stomp/stompjs`, `socket.io` | WebSocket | Tiempo real bidireccional. | No (el backend no ofrece WebSocket) |
| `EventSource` (SSE) | API nativa | Eventos enviados por el servidor. | No (el backend no ofrece SSE) |
| NgRx, TanStack Query | Estado global y caché de peticiones | Reintentos, caché e invalidación. | No: sobredimensionado para este proyecto |

### 7.2. Tecnologías utilizadas en el proyecto

| Tecnología | Tipo | Qué aporta |
| --- | --- | --- |
| Angular | Framework | Desarrollo del frontend con componentes. |
| TypeScript | Lenguaje | Tipado y organización del código. |
| PrimeNG + tema Aura | Librería de interfaz | Componentes visuales y estilos. |
| HTML / CSS | Lenguajes | Estructura y diseño de las pantallas. |
| Spring Boot | Framework backend | API REST con JWT y roles. |
| PostgreSQL | Base de datos | Almacenamiento persistente. |
| Opera / Microsoft Edge | Navegadores | Ejecución, depuración y comprobación de compatibilidad. |
| WebStorm / IntelliJ IDEA | IDE | Desarrollo del frontend y del backend. |

## 8. Justificación resumida de las decisiones técnicas

1. **Angular standalone:** componentes independientes, sin módulos tradicionales.
2. **Carga perezosa de rutas:** cada pantalla se descarga cuando se visita, y el arranque es más ligero.
3. **Servicios independientes:** centralizan las peticiones y evitan repetir código HTTP en los componentes.
4. **Interfaces para los datos y clases solo donde hay comportamiento** (`PlazaDominio`): no se crean clases vacías.
5. **Guards por rol más comprobación en el backend:** el guard mejora la experiencia; la seguridad la garantiza el servidor.
6. **Sesión en Web Storage con «Recordarme»:** compromiso entre comodidad y seguridad (apartado 2.3).
7. **Polling con `setInterval`:** el backend es REST y un retraso de unos segundos es aceptable.
8. **Confirmación en dos pasos antes de cobrar:** el cobro libera la plaza y no se puede deshacer.
9. **Importe estimado en el cliente:** el operador ve el total con promociones antes de cobrar; el servidor decide el definitivo.
10. **API REST y PostgreSQL:** separan el frontend del backend y garantizan datos persistentes.
11. **PrimeNG:** evita desarrollar desde cero los elementos visuales habituales.
12. **Barra lateral y cabecera compartidas:** apariencia uniforme en todas las vistas.
13. **Opera y Edge:** se usan para comprobar el funcionamiento en dos navegadores.
14. **Sin función de exportar datos:** se retiró para mantener el alcance acotado.

## 9. Limitaciones conocidas

- Algunas pantallas de administración usan `forkJoin` para pedir varios datos a la vez; funciona, pero es más avanzado que lo visto en clase.
- Los diálogos modales usan `effect()` para recargar sus datos al abrirse.
- El polling genera tráfico aunque no haya cambios; una mejora sería usar SSE o WebSocket si el backend lo ofreciera.
- El token se guarda en Web Storage; una mejora sería una cookie `HttpOnly`.
- Opera y Edge comparten motor (Chromium); una prueba en Firefox daría una comprobación más independiente.
