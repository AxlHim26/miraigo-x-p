FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
# The husky prepare script needs the repository's .git, which the image does not have.
RUN npm ci --ignore-scripts

COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
EXPOSE 3002

CMD ["npx", "next", "dev", "-p", "3002"]
