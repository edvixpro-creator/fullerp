// PM2 Process Manager Configuration for EdvixPro
// This file tells PM2 how to run and restart your app automatically.

module.exports = {
  apps: [
    {
      name: "edvixpro",
      script: "./dist/index.mjs",
      cwd: "/home/yourusername/edvixpro",   // ← Change "yourusername" to your Hostinger username
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      env_file: ".env",
      env: {
        NODE_ENV: "production",
      },
      error_file: "./logs/error.log",
      out_file: "./logs/out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
    },
  ],
};
