// 이 컴퓨터에서만 사이트를 열어 본다. 인터넷에 공개되지 않는다.
// 실행: node scripts/serve.js   멈추기: Ctrl + C
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const PORT = 5173;
const FILES = {
  "/": ["index.html", "text/html"],
  "/style.css": ["style.css", "text/css"],
  "/src/ui.js": ["src/ui.js", "text/javascript"],
  "/src/scheduler.js": ["src/scheduler.js", "text/javascript"],
  "/src/validator.js": ["src/validator.js", "text/javascript"],
  "/data/lawrence.json": ["data/lawrence.json", "application/json"],
};

const server = createServer(async (request, response) => {
  const file = FILES[request.url.split("?")[0]];
  if (!file) {
    response.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(new URL(`../${file[0]}`, import.meta.url));
    response.writeHead(200, { "Content-Type": `${file[1]}; charset=utf-8`, "Cache-Control": "no-store" });
    response.end(body);
  } catch {
    response.writeHead(500).end();
  }
});

server.on("error", (error) => {
  console.error(error.code === "EADDRINUSE" ? `이미 켜져 있을 수 있어요: http://localhost:${PORT}` : error.message);
  process.exit(1);
});
server.listen(PORT, "localhost", () => console.log(`브라우저에서 여세요: http://localhost:${PORT}`));
