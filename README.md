# PotenIA - Plataforma de optimización y trazabilidad para almacenes

Aplicación web para controlar el inventario de almacenes: productos, proveedores y ubicaciones, códigos QR, registro de salidas, reportes de daños con foto, dashboard de métricas e informes redactados con inteligencia artificial. Funciona con dos roles: **administrador** y **almacenista**.

## Funcionalidades

- Inicio de sesión con número de empleado y sesión de 1 hora (con aviso y opción de extenderla)
- Gestión de usuarios, productos, proveedores y ubicaciones (eliminación lógica: se desactivan y se pueden reactivar)
- Generación y lectura de códigos QR por producto
- Registro de salidas que descuentan el stock
- Reportes de daños con foto de evidencia
- Dashboard de métricas
- Informe con IA, imprimible o guardable en PDF
- Permisos por rol validados en el backend

## Tecnologías

- **Backend:** Node.js 24 + Express 5 + PostgreSQL (librería `pg`)
- **Frontend:** React 19 + Vite + CSS
- **Base de datos:** PostgreSQL 18 (Neon)
- **Seguridad:** JWT, bcryptjs, CORS
- **Fotos:** Cloudinary
- **IA:** API de Gemini
- **Despliegue:** Render (backend y frontend)

## Estructura del proyecto

- `backend/`: servidor Node.js (API REST)
- `frontend/`: aplicación React (interfaz de usuario)
- `docs/`: documentación técnica por módulo

## Instalación local

1. Clonar el repositorio.
2. Crear una base PostgreSQL vacía y ejecutar el script `BD_PotenIA.sql`.
3. Backend: dentro de `backend/` ejecutar `npm install`, crear el archivo `.env` y luego `npm run dev`.
4. Frontend: dentro de `frontend/` ejecutar `npm install`, crear `.env.development` y luego `npm run dev`.

### Variables de entorno (solo los nombres)

- **Backend (`backend/.env`):** `PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL`
- **Frontend (`frontend/.env.development`):** `VITE_API_URL`

> Los archivos `.env` contienen datos secretos: no se suben a GitHub ni se comparten. Los respaldos de la base de datos tampoco se suben.

## Autor

**Rudygguer Palomo Cadena**
SENA - ADSO - Análisis y desarrollo de software
Ficha 3186584
2026

## Documentación del proyecto

Documentación técnica de los módulos desarrollados:

*   [Módulo de Autenticación (Login)](docs/01_modulo_autenticacion.md)
*   [Módulo de Gestión de Usuarios (CRUD)](docs/02_modulo_usuarios.md)
