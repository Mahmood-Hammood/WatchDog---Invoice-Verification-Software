FROM --platform=linux/amd64 node:22.6-alpine3.20
RUN npm install -g nodemon
WORKDIR /usr/src/app

COPY package*.json ./
RUN npm install --no-package-lock

COPY . .

EXPOSE 3000

CMD ["node", "server-app.js"]
