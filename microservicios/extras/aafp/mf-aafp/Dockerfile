# Etapa 1: Compilación de los estáticos con Node 20
FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi

COPY . .
RUN npm run build

# Etapa 2: Servidor Nginx sin privilegios para servir los archivos federados
FROM nginxinc/nginx-unprivileged:1.27-alpine

COPY --chown=101:101 --from=build /app/dist /usr/share/nginx/html

RUN printf '%s\n' \
  'server {' \
  '    listen 4216;' \
  '    server_tokens off;' \
  '    root /usr/share/nginx/html;' \
  '    index index.html index.htm;' \
  '    gzip on;' \
  '    gzip_vary on;' \
  '    gzip_min_length 1024;' \
  '    gzip_types text/plain text/css application/javascript application/json image/svg+xml;' \
  '    include /etc/nginx/mime.types;' \
  '    types {' \
  '        application/javascript js mjs;' \
  '    }' \
  '    location = /remoteEntry.js {' \
  '        add_header Cache-Control "no-cache, no-store, must-revalidate" always;' \
  '        add_header X-Frame-Options "SAMEORIGIN" always;' \
  '        add_header X-Content-Type-Options "nosniff" always;' \
  '        add_header Referrer-Policy "strict-origin-when-cross-origin" always;' \
  '        add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;' \
  '    }' \
  '    location ~* \.(?:html)$ {' \
  '        add_header Cache-Control "no-cache, no-store, must-revalidate" always;' \
  '        add_header X-Frame-Options "SAMEORIGIN" always;' \
  '        add_header X-Content-Type-Options "nosniff" always;' \
  '        add_header Referrer-Policy "strict-origin-when-cross-origin" always;' \
  '        add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;' \
  '    }' \
  '    location ~* \.[0-9a-f]{8}\.(?:js|css)$ {' \
  '        add_header Cache-Control "public, max-age=31536000, immutable" always;' \
  '        add_header X-Frame-Options "SAMEORIGIN" always;' \
  '        add_header X-Content-Type-Options "nosniff" always;' \
  '        add_header Referrer-Policy "strict-origin-when-cross-origin" always;' \
  '        add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;' \
  '    }' \
  '    location / {' \
  '        try_files $uri $uri/ /index.html;' \
  '        add_header Cache-Control "no-cache" always;' \
  '        add_header X-Frame-Options "SAMEORIGIN" always;' \
  '        add_header X-Content-Type-Options "nosniff" always;' \
  '        add_header Referrer-Policy "strict-origin-when-cross-origin" always;' \
  '        add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;' \
  '    }' \
  '}' > /etc/nginx/conf.d/default.conf

EXPOSE 4216

CMD ["nginx", "-g", "daemon off;"]
