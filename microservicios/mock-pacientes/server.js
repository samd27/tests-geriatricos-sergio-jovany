const http = require('node:http');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = parseInt(process.env.PORT, 10) || 8085;
const HOST = process.env.HOST || '0.0.0.0';
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'pacientes.db');
const MAX_BODY_SIZE = 64 * 1024; // 64 KB máximo por petición (protección contra DoS)
const AUTH_TOKEN = process.env.AUTH_TOKEN || null;

// Control de tasa de peticiones en memoria por IP (mitigación DoS - OWASP API4:2023)
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // Ventana de 1 minuto
const RATE_LIMIT_MAX_REQUESTS = 120; // Máximo 120 peticiones por minuto por IP
const peticionesPorIp = new Map();

function verificarRateLimit(ip) {
  const ahora = Date.now();
  let registro = peticionesPorIp.get(ip);
  if (!registro || (ahora - registro.inicioVentana) > RATE_LIMIT_WINDOW_MS) {
    peticionesPorIp.set(ip, { inicioVentana: ahora, contador: 1 });
    return true;
  }
  registro.contador++;
  return registro.contador <= RATE_LIMIT_MAX_REQUESTS;
}

// Limpiar IPs expiradas periódicamente para evitar fugas de memoria
setInterval(() => {
  const ahora = Date.now();
  for (const [ip, registro] of peticionesPorIp.entries()) {
    if (ahora - registro.inicioVentana > RATE_LIMIT_WINDOW_MS * 2) {
      peticionesPorIp.delete(ip);
    }
  }
}, 5 * 60 * 1000).unref();

// Orígenes autorizados para CORS (Frontends del ecosistema de tests geriátricos)
const DEFAULT_ORIGINS = [
  'http://localhost:4200', // Shell Angular
  'http://localhost:4206', // Barreras Entorno
  'http://localhost:4207', // MNA
  'http://localhost:4208', // GDS15
  'http://localhost:4209', // CESD7
  'http://localhost:4210', // Braden
  'http://localhost:9000',
  'http://127.0.0.1:4200',
  'http://127.0.0.1:4206',
  'http://127.0.0.1:4207',
  'http://127.0.0.1:4208',
  'http://127.0.0.1:4209',
  'http://127.0.0.1:4210',
];

const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : DEFAULT_ORIGINS;

// Inicializar base de datos SQLite
const db = new DatabaseSync(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS pacientes (
    id TEXT PRIMARY KEY,
    nombres TEXT NOT NULL,
    apellido_paterno TEXT NOT NULL,
    apellido_materno TEXT NOT NULL,
    edad INTEGER NOT NULL,
    sexo TEXT NOT NULL DEFAULT 'Otro',
    peso REAL NOT NULL,
    estatura REAL NOT NULL,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

// Migración idempotente para bases SQLite existentes sin columna sexo
const columnasTabla = db.prepare('PRAGMA table_info(pacientes)').all();
if (!columnasTabla.some(col => col.name === 'sexo')) {
  db.exec("ALTER TABLE pacientes ADD COLUMN sexo TEXT NOT NULL DEFAULT 'Otro'");
  const sexosSemilla = {
    'P-001': 'Masculino',
    'P-002': 'Femenino',
    'P-003': 'Masculino',
    'P-004': 'Femenino',
    'P-005': 'Masculino',
  };
  const updateSexoStmt = db.prepare('UPDATE pacientes SET sexo = ? WHERE id = ?');
  for (const [id, sexo] of Object.entries(sexosSemilla)) {
    updateSexoStmt.run(sexo, id);
  }
}

// Precargar datos sintéticos de prueba si la tabla está vacía
const countStmt = db.prepare('SELECT COUNT(*) as total FROM pacientes');
const { total } = countStmt.get();

if (total === 0) {
  const insertStmt = db.prepare(`
    INSERT INTO pacientes (id, nombres, apellido_paterno, apellido_materno, edad, sexo, peso, estatura)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Datos 100% sintéticos y ficticios para pruebas clínicas
  const datosSemilla = [
    ['P-001', 'Juan', 'Pérez', 'González', 76, 'Masculino', 68.5, 1.65],
    ['P-002', 'María Elena', 'López', 'Hernández', 82, 'Femenino', 42.0, 1.52],
    ['P-003', 'Carlos', 'Ramírez', 'Sánchez', 71, 'Masculino', 85.0, 1.70],
    ['P-004', 'Rosa', 'Martínez', 'Flores', 88, 'Femenino', 54.0, 1.58],
    ['P-005', 'Antonio', 'Díaz', 'Morales', 79, 'Masculino', 60.0, 1.68],
  ];

  for (const paciente of datosSemilla) {
    insertStmt.run(...paciente);
  }
  console.log(`[DB] Base de datos inicializada con ${datosSemilla.length} pacientes sintéticos de prueba.`);
}

function mapearPaciente(row) {
  if (!row) return null;
  return {
    id: row.id,
    nombres: row.nombres,
    apellidoPaterno: row.apellido_paterno,
    apellidoMaterno: row.apellido_materno,
    edad: row.edad,
    sexo: row.sexo,
    peso: row.peso,
    estatura: row.estatura,
    updatedAt: row.updated_at,
  };
}

function obtenerOrigenPermitido(req) {
  const origin = req.headers.origin;
  if (!origin) return null;
  if (ALLOWED_ORIGINS.includes('*') || ALLOWED_ORIGINS.includes(origin)) {
    return origin;
  }
  return null;
}

function responderJson(res, statusCode, data, req = null) {
  if (res.writableEnded || res.destroyed) return;

  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "default-src 'none'",
    'Cache-Control': 'no-store, no-cache, must-revalidate, private',
    'Pragma': 'no-cache',
  };

  const allowedOrigin = req ? obtenerOrigenPermitido(req) : null;
  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-Operation-Id';
  }

  res.writeHead(statusCode, headers);
  res.end(JSON.stringify(data));
}

function parsearBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let bytesRecibidos = 0;

    req.on('data', chunk => {
      bytesRecibidos += chunk.length;
      if (bytesRecibidos > MAX_BODY_SIZE) {
        req.destroy();
        return reject(new Error('Payload Too Large: el cuerpo excede el límite permitido'));
      }
      body += chunk;
    });

    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('JSON malformado en body'));
      }
    });

    req.on('error', reject);
  });
}

function limpiarCadena(valor) {
  if (typeof valor !== 'string') return '';
  return valor.replace(/[\u0000-\u001F\u007F-\u009F]/g, '').trim().slice(0, 100);
}

const SEXOS_VALIDOS = new Set(['Masculino', 'Femenino', 'Otro']);

function validarCamposPaciente(datos, esActualizacion = false) {
  const { id, nombres, edad, sexo, peso, estatura } = datos;
  const apePaterno = datos.apellidoPaterno ?? datos.apellido_paterno;
  const apeMaterno = datos.apellidoMaterno ?? datos.apellido_materno;

  if (!esActualizacion) {
    if (!id || typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,32}$/.test(id.trim())) {
      return 'El campo "id" es requerido y debe ser alfanumérico seguro (máximo 32 caracteres).';
    }
    if (!nombres || typeof nombres !== 'string' || nombres.trim().length === 0 || nombres.trim().length > 100) {
      return 'El campo "nombres" es requerido (1 a 100 caracteres).';
    }
    if (!apePaterno || typeof apePaterno !== 'string' || apePaterno.trim().length === 0 || apePaterno.trim().length > 100) {
      return 'El campo "apellidoPaterno" es requerido (1 a 100 caracteres).';
    }
  } else {
    // Validar integridad en actualizaciones (prevenir vaciado accidental o malicioso de datos clínicos)
    if (nombres !== undefined) {
      if (typeof nombres !== 'string' || nombres.trim().length === 0 || nombres.trim().length > 100) {
        return 'El campo "nombres" no puede ser vacío (1 a 100 caracteres).';
      }
    }
    if (apePaterno !== undefined) {
      if (typeof apePaterno !== 'string' || apePaterno.trim().length === 0 || apePaterno.trim().length > 100) {
        return 'El campo "apellidoPaterno" no puede ser vacío (1 a 100 caracteres).';
      }
    }
  }

  if (apeMaterno !== undefined && apeMaterno !== null) {
    if (typeof apeMaterno !== 'string' || apeMaterno.length > 100) {
      return 'El campo "apellidoMaterno" debe ser un texto de máximo 100 caracteres.';
    }
  }

  if (edad !== undefined) {
    const numEdad = Number(edad);
    if (!Number.isInteger(numEdad) || numEdad < 0 || numEdad > 130) {
      return 'La edad debe ser un número entero entre 0 y 130 años.';
    }
  }

  if (sexo !== undefined) {
    if (typeof sexo !== 'string' || !SEXOS_VALIDOS.has(sexo.trim())) {
      return 'El campo "sexo" debe ser "Masculino", "Femenino" u "Otro".';
    }
  }

  if (peso !== undefined) {
    const numPeso = Number(peso);
    if (!Number.isFinite(numPeso) || numPeso < 10 || numPeso > 300) {
      return 'El peso debe ser un número finito entre 10.0 y 300.0 kg.';
    }
  }

  if (estatura !== undefined) {
    const numEstatura = Number(estatura);
    if (!Number.isFinite(numEstatura) || numEstatura < 0.50 || numEstatura > 2.50) {
      return 'La estatura debe ser un número finito entre 0.50 y 2.50 m.';
    }
  }

  return null;
}

function autenticarPeticion(req) {
  if (!AUTH_TOKEN) return true; // Si no se configuró AUTH_TOKEN en el entorno, opera en modo permisivo local
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.substring(7).trim();

  // Comparación segura en tiempo constante contra Timing Attacks (OWASP API2:2023)
  const tokenBuffer = Buffer.from(token);
  const secretBuffer = Buffer.from(AUTH_TOKEN);
  if (tokenBuffer.length !== secretBuffer.length) return false;
  return crypto.timingSafeEqual(tokenBuffer, secretBuffer);
}

const server = http.createServer(async (req, res) => {
  try {
    // Manejo de CORS pre-flight
    if (req.method === 'OPTIONS') {
      const origin = obtenerOrigenPermitido(req);
      const headers = {
        'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Operation-Id',
        'Access-Control-Max-Age': '86400',
      };
      if (origin) {
        headers['Access-Control-Allow-Origin'] = origin;
        headers['Vary'] = 'Origin';
      }
      res.writeHead(204, headers);
      res.end();
      return;
    }

    // Rate Limiting por IP para mitigar ataques de denegación de servicio (OWASP API4:2023)
    const clientIp = req.socket.remoteAddress || '127.0.0.1';
    if (!verificarRateLimit(clientIp)) {
      return responderJson(res, 429, {
        error: 'Too Many Requests',
        mensaje: 'Límite de peticiones excedido. Por favor intente más tarde.',
      }, req);
    }

    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    // Endpoint de salud
    if (pathname === '/health' && req.method === 'GET') {
      return responderJson(res, 200, { status: 'UP', service: 'ms-pacientes-mock' }, req);
    }

    // Verificación de autenticación (si AUTH_TOKEN está activo)
    if (!autenticarPeticion(req)) {
      return responderJson(res, 401, { error: 'No autorizado: Bearer token requerido.' }, req);
    }

    // GET /api/pacientes (listado con límite para evitar DoS)
    if (pathname === '/api/pacientes' && req.method === 'GET') {
      const stmt = db.prepare('SELECT * FROM pacientes ORDER BY id ASC LIMIT 100');
      const rows = stmt.all();
      return responderJson(res, 200, rows.map(mapearPaciente), req);
    }

    // Rutas con ID: /api/pacientes/:id
    const matchId = pathname.match(/^\/api\/pacientes\/([A-Za-z0-9_-]{1,32})$/);
    if (matchId) {
      const idPaciente = decodeURIComponent(matchId[1]);

      // GET /api/pacientes/:id
      if (req.method === 'GET') {
        const stmt = db.prepare('SELECT * FROM pacientes WHERE id = ?');
        const row = stmt.get(idPaciente);
        if (!row) {
          return responderJson(res, 404, {
            error: 'Not Found',
            mensaje: `Paciente con ID '${idPaciente}' no encontrado en el sistema.`,
          }, req);
        }
        return responderJson(res, 200, mapearPaciente(row), req);
      }

      // PUT /api/pacientes/:id (actualizar mediciones o datos)
      if (req.method === 'PUT') {
        try {
          const body = await parsearBody(req);
          const errorValidacion = validarCamposPaciente(body, true);
          if (errorValidacion) {
            return responderJson(res, 400, { error: 'Datos inválidos', mensaje: errorValidacion }, req);
          }

          const stmtGet = db.prepare('SELECT * FROM pacientes WHERE id = ?');
          const actual = stmtGet.get(idPaciente);

          if (!actual) {
            return responderJson(res, 404, { error: 'Not Found', mensaje: 'Paciente no encontrado.' }, req);
          }

          const nombres = body.nombres !== undefined ? limpiarCadena(body.nombres) : actual.nombres;
          const apellidoPaterno = (body.apellidoPaterno !== undefined || body.apellido_paterno !== undefined)
            ? limpiarCadena(body.apellidoPaterno ?? body.apellido_paterno)
            : actual.apellido_paterno;
          const apellidoMaterno = (body.apellidoMaterno !== undefined || body.apellido_materno !== undefined)
            ? limpiarCadena(body.apellidoMaterno ?? body.apellido_materno)
            : actual.apellido_materno;
          const edad = body.edad !== undefined ? Number(body.edad) : actual.edad;
          const sexo = body.sexo !== undefined ? body.sexo.trim() : actual.sexo;
          const peso = body.peso !== undefined ? Number(body.peso) : actual.peso;
          const estatura = body.estatura !== undefined ? Number(body.estatura) : actual.estatura;

          const updateStmt = db.prepare(`
            UPDATE pacientes
            SET nombres = ?, apellido_paterno = ?, apellido_materno = ?, edad = ?, sexo = ?, peso = ?, estatura = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `);
          updateStmt.run(nombres, apellidoPaterno, apellidoMaterno, edad, sexo, peso, estatura, idPaciente);

          const rowActualizado = stmtGet.get(idPaciente);
          return responderJson(res, 200, mapearPaciente(rowActualizado), req);
        } catch (err) {
          return responderJson(res, 400, { error: 'Error procesando solicitud', mensaje: err.message }, req);
        }
      }
    }

    // POST /api/pacientes (registrar nuevo paciente)
    if (pathname === '/api/pacientes' && req.method === 'POST') {
      try {
        const body = await parsearBody(req);
        const errorValidacion = validarCamposPaciente(body, false);
        if (errorValidacion) {
          return responderJson(res, 400, { error: 'Datos inválidos', mensaje: errorValidacion }, req);
        }

        const id = body.id.trim();
        const insertStmt = db.prepare(`
          INSERT INTO pacientes (id, nombres, apellido_paterno, apellido_materno, edad, sexo, peso, estatura)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);
        insertStmt.run(
          id,
          limpiarCadena(body.nombres),
          limpiarCadena(body.apellidoPaterno),
          limpiarCadena(body.apellidoMaterno || ''),
          body.edad !== undefined ? Number(body.edad) : 70,
          body.sexo !== undefined ? body.sexo.trim() : 'Otro',
          body.peso !== undefined ? Number(body.peso) : 60.0,
          body.estatura !== undefined ? Number(body.estatura) : 1.60
        );

        const rowNuevo = db.prepare('SELECT * FROM pacientes WHERE id = ?').get(id);
        return responderJson(res, 201, mapearPaciente(rowNuevo), req);
      } catch {
        return responderJson(res, 400, { error: 'No se pudo crear el registro (ID ya existente o formato incorrecto).' }, req);
      }
    }

    // Ruta no encontrada
    responderJson(res, 404, { error: 'Ruta no encontrada' }, req);
  } catch (fatalErr) {
    console.error('[ms-pacientes-mock] Excepción fatal en manejador HTTP:', fatalErr);
    responderJson(res, 500, { error: 'Error interno del servidor' }, req);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[ms-pacientes-mock] Servidor seguro iniciado en http://${HOST}:${PORT}`);
  console.log(`[ms-pacientes-mock] Base de datos SQLite: ${DB_PATH}`);
  if (AUTH_TOKEN) {
    console.log('[ms-pacientes-mock] Autenticación Bearer Token: ACTIVADA');
  } else {
    console.log('[ms-pacientes-mock] Autenticación Bearer Token: DESACTIVADA (Modo desarrollo local)');
  }
});
