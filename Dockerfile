# Dockerfile for aa-scraper (Node + Puppeteer)
# Uses Debian-based Node image and installs Chromium dependencies required by puppeteer

FROM node:20-bullseye-slim

# Create app directory
WORKDIR /app

# Install required system packages for Chromium (used by puppeteer)
RUN apt-get update && apt-get install -y \
    ca-certificates \
    fonts-liberation \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libc6 \
    libgdk-pixbuf2.0-0 \
    libnspr4 \
    libnss3 \
    libx11-6 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxrandr2 \
    libxrender1 \
    libxss1 \
    libxtst6 \
    wget \
    gnupg \
    --no-install-recommends && rm -rf /var/lib/apt/lists/*

# Copy package manifest and install dependencies (will download Chromium if using full puppeteer)
COPY package*.json ./
RUN npm ci --production

# Copy rest of the project
COPY . .

# If you need dev dependencies or to allow npm to download Chromium during install, adjust npm ci above.
# Disable sandbox if necessary at runtime (not recommended for production without additional security measures).
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=false

# Recommended runtime: run with --shm-size=1g or disable sandbox if required by Chromium inside container.
CMD ["node", "index.js"]
