FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --ignore-scripts
COPY server.mjs pages.mjs widget.html widget.js ./
USER node
ENV PORT=8787
EXPOSE 8787
CMD ["node", "server.mjs"]
