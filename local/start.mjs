import { listen } from './server.mjs';

const port = process.env.PORT === undefined ? 8788 : Number(process.env.PORT);
try {
  const { url } = await listen({ port });
  console.log(`\n  Command Center is running with sample data: ${url}\n  The business is made up and lives in memory only. Press Ctrl+C to stop.\n`);
} catch (e) {
  console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Try: PORT=8790 npm start` : e.message);
  process.exit(1);
}
