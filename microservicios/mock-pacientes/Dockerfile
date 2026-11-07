FROM node:22-alpine

WORKDIR /app

# Asignar permisos al usuario sin privilegios 'node' para evitar ejecución como root
RUN mkdir -p /app && chown -R node:node /app

COPY --chown=node:node package.json ./
COPY --chown=node:node server.js ./

# Usar usuario sin privilegios
USER node

EXPOSE 8085

CMD ["node", "server.js"]
