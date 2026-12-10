# ParkControl · Frontend (Angular)

Cliente web del proyecto integrado **ParkControl** (caso 4, 2º DAW · DWEC).
Consume la API REST Spring Boot del backend (`Daw2`) y ofrece una vista por rol:

| Rol | Qué ve | Ruta |
|---|---|---|
| **ADMIN** | Panel, mapa, entradas, salidas, tickets, tarifas, promociones, abonados, informes | `/` |
| **OPERADOR** | Barrera de entrada, cajero (importe en curso y cobro), mapa de plazas, tickets | `/operador` |
| **ABONADO** | Disponibilidad por planta y tipo, tarifa vigente, mis tickets | `/abonado` |

Pantallas que se actualizan solas (sin pulsar nada): **cajero** (importe cada 5 s), barrera (10 s),
mapa de plazas (15 s), disponibilidad (10 s) y mis tickets (30 s).

## Requisitos

- Node.js 20 o superior y npm
- Backend ParkControl en marcha en `http://localhost:8080` (ver abajo)

## Arrancar el frontend

```bash
npm install
npm start          # = ng serve, abre http://localhost:4200
```

Otros comandos: `npm run build` (compilar a `dist/`) y `npm test` (pruebas unitarias).

La URL de la API se cambia en `src/app/environments/environment.ts` (`apiUrl`).

## Arrancar el backend

El backend (carpeta `Daw2-main/.../ParkingApp`) es Spring Boot + PostgreSQL. Necesita estas variables de entorno:

```
DB_URL        jdbc:postgresql://localhost:5432/<base_de_datos>
DB_USER       <usuario>
DB_PASSWORD   <contraseña>      
DB_ESCHEMA    parkingapp
JWT_SECRETO   <cadena larga y secreta>
```

```bash
cd ParkingApp
./mvnw spring-boot:run        # escucha en http://localhost:8080
```

El backend solo acepta peticiones CORS desde `http://localhost:4200`, así que el frontend debe
servirse en ese puerto.

## Usuarios de prueba

Cada rol necesita un usuario con ese rol en la base de datos (el formulario `/registro` crea
usuarios; el rol OPERADOR/ADMIN lo asigna un administrador en la BD). Para probar:

- ADMIN → `/`
- OPERADOR → `/operador`
- ABONADO → `/abonado` (con matrículas asociadas al abonado)

Si se entra con un rol en la ruta de otro, `rolGuard` redirige a su pantalla de inicio.

## Estructura

```
src/app/
├── components/   pantallas y componentes (un directorio por pantalla: .ts .html .css)
├── environments/ configuración (URL de la API)
├── guards/       authGuard (hay sesión) y rolGuard (rol permitido)
├── interceptors/ authInterceptor (añade el token y gestiona el 401)
├── models/       interfaces de la API (DTO) y clases de dominio (PlazaDominio y subclases)
├── services/     acceso HTTP a la API (un servicio por recurso)
└── util/         funciones auxiliares (formato, importe, errores)
```

La justificación de estas decisiones está en [`MEMORIA.md`](MEMORIA.md).

## Probar sin backend (opcional)

Para ver las pantallas sin PostgreSQL se puede usar cualquier servidor que simule la API en
`http://localhost:8080/api/v1` (mismos endpoints y JWT con claim `rol`). El proyecto no incluye uno:
la memoria indica qué datos de prueba se usaron.
