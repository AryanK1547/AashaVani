# Small official Node image
FROM node:20-alpine
WORKDIR /app
# Install dependencies first (cached layer)
COPY package*.json ./
RUN npm install --omit=dev
# Copy the app
COPY . .
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server.js"]
