FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY database ./database
COPY migrations ./migrations
COPY scripts ./scripts
COPY uploads ./uploads

EXPOSE 4000

CMD ["node", "src/index.js"]
