# Small official Node image
FROM node:22-alpine
WORKDIR /app
# Install dependencies first (cached layer)
COPY package*.json ./
RUN npm ci --omit=dev
# Copy the app
COPY . .
# Run without root; only the data folder (the database) is writable
RUN mkdir -p data && chown node data
USER node
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server.js"]
