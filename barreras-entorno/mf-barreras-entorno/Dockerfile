# Etapa 1: Compilación de los estáticos con Node 20
FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Etapa 2: Servidor Nginx ligero para servir los archivos federados
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html

# Configuración Nginx para permitir CORS en Module Federation y endurecimiento de seguridad
RUN echo 'server { \
    listen 4206; \
    server_tokens off; \
    include /etc/nginx/mime.types; \
    types { \
        application/javascript js mjs; \
    } \
    location / { \
        root /usr/share/nginx/html; \
        index index.html index.htm; \
        try_files $uri $uri/ /index.html; \
        add_header Access-Control-Allow-Origin *; \
        add_header Access-Control-Allow-Methods "GET, POST, OPTIONS"; \
        add_header Access-Control-Allow-Headers "Content-Type, Authorization"; \
        add_header Cache-Control "no-cache, no-store, must-revalidate" always; \
        add_header X-Frame-Options "SAMEORIGIN" always; \
        add_header X-Content-Type-Options "nosniff" always; \
        add_header Referrer-Policy "strict-origin-when-cross-origin" always; \
        add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always; \
    } \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 4206

CMD ["nginx", "-g", "daemon off;"]
