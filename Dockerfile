# Imagem enxuta com Node 22
FROM node:22-slim

# Diretório de trabalho da aplicação
WORKDIR /app

# Instala apenas as dependências de produção primeiro (melhor cache de camadas)
COPY package.json package-lock.json* ./
RUN npm install --omit=dev

# Copia o restante do código
COPY server ./server
COPY public ./public

# Porta padrão do Express e diretório de dados persistentes (volume)
ENV PORT=5002
ENV DATA_DIR=/data
EXPOSE 5002

CMD ["node", "server/index.js"]
