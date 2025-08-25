# n8n FFmpeg Video Suite

This project is a web-based UI that provides a professional video editing interface for `ffmpeg` operations, powered by an [n8n](https://n8n.io/) backend. It allows users to perform tasks like trimming, concatenating, watermarking, and more by generating `ffmpeg` commands and sending them to an n8n workflow for processing.

The frontend is built with React, TypeScript, Vite, and Tailwind CSS.

---

## Getting Started

These instructions will get you a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

You will need [Node.js](https://nodejs.org/) (version 18 or higher) and [npm](https://www.npmjs.com/) installed on your machine.

You will also need a running [n8n](https://n8n.io/) instance. This project includes a `docker-compose.yml` file to make this easy.

### Installation

1.  **Clone the repository (if you haven't already):**
    ```sh
    git clone <repository-url>
    cd n8n-ffmpeg-editing-suite
    ```

2.  **Install NPM dependencies:**
    This command will install all the necessary packages for the React application.
    ```sh
    npm install
    ```

3.  **Set up Environment Variables:**
    The application requires a webhook URL to connect to your n8n instance.
    - Create a new file in this directory named `.env.local`.
    - Add the following line to the file, replacing the placeholder with your actual n8n webhook URL:
      ```
      VITE_N8N_WEBHOOK_URL="http://localhost:5678/webhook/your-real-webhook-id"
      ```

---

## Running the Development Server

To start the application for local development, run the following command. This will start a live-reloading server, typically on `http://localhost:5173`.

```sh
npm run dev
```

The application should now be running in your browser.

---

## Running the n8n Backend

This project is designed to work with an n8n backend. A `docker-compose.yml` file is included for your convenience.

1.  **Configure n8n:**
    Open the `docker-compose.yml` file and add your **Encryption Key** and **License Key** as described in the file's comments. This is crucial for security and enabling all features.

2.  **Start n8n:**
    Make sure you have Docker installed, then run the following command from the project root:
    ```sh
    docker-compose up -d
    ```
    Your n8n instance will be available at `http://localhost:5678`.
