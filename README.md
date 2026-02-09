# ReservasEC

**ReservasEC** es una plataforma fullstack de gestión de reservas con arquitectura de microservicios. El **booking-service** fue migrado de REST + MongoDB a **GraphQL + PostgreSQL** con arquitectura en capas (SOLID).

## Tecnologías principales

- **Frontend:** Next.js + Tailwind CSS
- **Backend (Microservicios):**
  - Auth Service (Node.js + Express + MongoDB)
  - **Booking Service (Node.js + Apollo Server + GraphQL + PostgreSQL)**
  - User Service (Node.js + Express + MongoDB)
  - Notification Service (Node.js + Express + Nodemailer)
- **Bases de datos:** MongoDB (auth, users) + PostgreSQL (bookings)
- **Autenticación:** JSON Web Tokens (JWT)
- **Contenedores:** Docker + Docker Compose
- **Orquestación:** Kubernetes (manifiestos en `/k8s`)

---

## Estructura del proyecto

```
/app-reservas
├── frontend/                # Next.js App
├── auth-service/            # Servicio de autenticación (REST + MongoDB)
├── user-service/            # Servicio de usuarios (REST + MongoDB)
├── notification-service/    # Servicio de notificaciones por email
├── booking-service/         # Servicio de reservas (GraphQL + PostgreSQL)
│   ├── src/
│   │   ├── adapters/        # Clientes HTTP externos
│   │   │   ├── UserClient.js
│   │   │   └── NotificationClient.js
│   │   ├── config/
│   │   │   └── database.js  # Conexión PostgreSQL (Sequelize)
│   │   ├── dtos/
│   │   │   ├── BookingDTO.js
│   │   │   ├── CreateBookingInput.js
│   │   │   └── CancelBookingResponse.js
│   │   ├── graphql/
│   │   │   ├── typeDefs.js  # Schema GraphQL
│   │   │   └── resolvers.js # Resolvers GraphQL
│   │   ├── middleware/
│   │   │   └── auth.js      # Contexto JWT para Apollo
│   │   ├── models/
│   │   │   └── Booking.js   # Modelo Sequelize (PostgreSQL)
│   │   ├── repositories/
│   │   │   └── BookingRepository.js  # Capa de acceso a datos
│   │   ├── services/
│   │   │   └── BookingService.js     # Lógica de negocio
│   │   └── app.js           # Entry point (Apollo Server + Express)
│   ├── migrations/
│   │   ├── 001_create_bookings.sql
│   │   └── run.js
│   ├── tests/
│   │   └── booking.test.js
│   ├── Dockerfile
│   └── package.json
├── k8s/                     # Manifiestos Kubernetes
│   ├── configmap.yaml
│   ├── secret.yaml
│   ├── deployment.yaml
│   ├── service.yaml
│   └── postgres-statefulset.yaml
└── docker-compose.yml
```

---

## Variables de entorno

### booking-service

| Variable | Descripción | Valor por defecto |
|----------|-------------|-------------------|
| `PORT` | Puerto del servicio | `5000` |
| `DB_HOST` | Host de PostgreSQL | `postgres-booking` |
| `DB_PORT` | Puerto de PostgreSQL | `5432` |
| `DB_NAME` | Nombre de la base de datos | `bookingdb` |
| `DB_USER` | Usuario de PostgreSQL | `booking_user` |
| `DB_PASSWORD` | Contraseña de PostgreSQL | `booking_pass` |
| `JWT_SECRET` | Secreto para verificar JWT | `secreto-super-seguro` |
| `USER_SERVICE_URL` | URL del servicio de usuarios | `http://user-service:5003` |
| `NOTIFICATION_SERVICE_URL` | URL del servicio de notificaciones | `http://notification-service:5002` |

---

## Ejecución con minikube

```bash
#inicar minikube
minikube start --driver=docker

#Comando para que cuanod se cree la imgen de se suba a minikube de forma local
minikube -p minikube docker-env --shell powershell | Invoke-Expression

#creacion de la imagen 
docker build -t booking-service:latest .

# 1. Secret (primero, porque otros lo necesitan)
kubectl apply -f k8s/secret.yaml

# 2. ConfigMap (configuración de la app)
kubectl apply -f k8s/configmap.yaml

# 3. PostgreSQL StatefulSet (base de datos)
kubectl apply -f k8s/postgres-statefulset.yaml

# 4. Deployment del booking-service
kubectl apply -f k8s/deployment.yaml

# 5. Services
kubectl apply -f k8s/service.yaml

# 6. Port-forward (en otra terminal, mantenerlo abierto)
kubectl port-forward svc/booking-service-svc 5000:5000
```

La app estará disponible en:
- Frontend: http://localhost:3000
- GraphQL Playground (booking): http://localhost:5000/graphql
- Auth Service: http://localhost:4000
- User Service: http://localhost:5003

---

## Despliegue en Kubernetes

```bash
# Aplicar todos los manifiestos
kubectl apply -f k8s/

# O en orden:
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/postgres-statefulset.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml

# Verificar el estado
kubectl get pods
kubectl get services

# Ver logs del booking-service
kubectl logs -f deployment/booking-service
```

---

## Operaciones GraphQL

Endpoint: `POST http://localhost:5000/graphql`

Header requerido:
```
Authorization: Bearer <JWT_TOKEN>
```

### Crear reserva

```graphql
mutation {
  createBooking(
    fecha: "2025-12-25T10:00:00"
    servicio: "Hotel Paradise - Suite Deluxe"
  ) {
    success
    message
    booking {
      id
      servicio
      fechaFormateada
      estado
    }
  }
}
```

### Listar reservas del usuario

```graphql
query {
  bookings {
    id
    servicio
    fechaFormateada
    estado
    canceladaEn
  }
}
```

### Cancelar reserva

```graphql
mutation {
  cancelBooking(id: 1) {
    success
    message
    booking {
      id
      estado
      canceladaEn
    }
  }
}
```

### Eliminar reserva

```graphql
mutation {
  deleteBooking(id: 1) {
    success
    message
  }
}
```

### Próximas reservas activas (top 5)

```graphql
query {
  upcomingBookings {
    id
    servicio
    fechaFormateada
    estado
  }
}
```

---

## Validación de usuario con user-service

El booking-service valida que cada usuario sea válido antes de procesar operaciones:

1. El frontend envía el JWT en el header `Authorization: Bearer <token>`
2. El middleware `auth.js` decodifica el JWT y extrae `userId`, `nombre`, `email`
3. Se verifica el usuario contra `user-service` llamando a `GET /users/me` con el mismo token
4. Si el usuario es válido, se permite la operación; si no, se rechaza con error de autenticación
5. La verificación se encapsula en `UserClient.js` (adapter), manteniendo bajo acoplamiento

### Flujo de validación:

```
Cliente → [JWT] → booking-service/auth.js
                      ↓
               jwt.verify(token)
                      ↓
               UserClient.verifyUser(token)
                      ↓
               GET user-service:5003/users/me
                      ↓
               Usuario válido → Procesar operación
```

---

## Arquitectura en capas (SOLID)

```
GraphQL Resolvers (graphql/resolvers.js)
    ↓ Delegan a
Services (services/BookingService.js)
    ↓ Usan
Repositories (repositories/BookingRepository.js)  ← Acceso a datos
    ↓ Operan sobre
Models (models/Booking.js)  ← Sequelize/PostgreSQL

Adapters (adapters/)  ← Clientes HTTP encapsulados
    ├── UserClient.js       → user-service
    └── NotificationClient.js → notification-service

DTOs (dtos/)  ← Objetos de transferencia
    ├── BookingDTO.js         → Respuesta formateada
    ├── CreateBookingInput.js → Validación de entrada
    └── CancelBookingResponse.js → Respuesta de cancelación
```

- **Single Responsibility:** Cada capa tiene una única responsabilidad
- **Open/Closed:** Nuevas operaciones se agregan sin modificar capas existentes
- **Dependency Inversion:** Los resolvers dependen de abstracciones (servicios), no de implementaciones directas
- **Interface Segregation:** DTOs específicos para cada caso de uso

---

## Transacción ACID (Cancelación)

La cancelación de reservas se ejecuta dentro de una transacción PostgreSQL:

1. Buscar la reserva por ID y userId
2. Cambiar estado a `cancelada` y registrar `canceladaEn`
3. Contar reservas canceladas del usuario
4. Si hay mas de 5, eliminar las mas antiguas
5. Commit de la transacción (o rollback si falla)

Esto garantiza que la cancelación y la limpieza de canceladas son atómicas.

---

## Tests

```bash
cd booking-service
npm test
```

Tests incluidos:
- Validación de DTOs (CreateBookingInput, BookingDTO, CancelBookingResponse)
- Verificación del schema GraphQL (queries y mutations)
- Verificación de estructura de resolvers
- Autenticación requerida en operaciones
- Existencia de regla de negocio de max 5 canceladas
- Existencia de adapters (UserClient, NotificationClient)

---

## Funcionalidades

- Registro e inicio de sesión de usuarios
- Perfil editable
- Creación y cancelación de reservas (GraphQL)
- Historial de reservas activas y canceladas
- Límite de 5 reservas canceladas (ACID)
- Notificaciones por email (reserva y cancelación)
- Formateo de fechas en zona America/Guayaquil
- Próximas 5 reservas activas
- Health checks (readiness/liveness)
- Despliegue en Kubernetes
