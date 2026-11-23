import { preview } from "vite";
export default async function startPreview() {
  const server = await preview({
    configFile: false,
    logLevel: "error",
    preview: {
      host: "127.0.0.1",
      port: Number(process.env.MAZE_TEST_PORT ?? 4184),
      strictPort: true,
      open: false,
    },
  });
  return async () => {
    if ("closeAllConnections" in server.httpServer)
      server.httpServer.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.httpServer.close((err) => (err ? reject(err) : resolve())),
    );
  };
}
