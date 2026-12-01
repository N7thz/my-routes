// Worker de entrada na Cloudflare: repassa as requisições para o app gerado pelo
// OpenNext e roda a sincronização diária (antes feita pela Vercel Cron) chamando a
// própria rota /api/cron/sync-routes com o CRON_SECRET.
// @ts-expect-error: gerado por `opennextjs-cloudflare build`
import { default as handler } from "./.open-next/worker.js";

type Env = { CRON_SECRET?: string };

export default {
  fetch: handler.fetch,

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    // A requisição vai direto para o handler (não passa pela rede), então o host
    // é só formal.
    const request = new Request("https://my-routes.internal/api/cron/sync-routes", {
      headers: { authorization: `Bearer ${env.CRON_SECRET ?? ""}` },
    });
    ctx.waitUntil(
      handler.fetch(request, env, ctx).then(async (res: Response) => {
        console.log(`cron sync-routes: ${res.status} ${await res.text()}`);
      }),
    );
  },
} satisfies ExportedHandler<Env>;

// @ts-expect-error: gerado por `opennextjs-cloudflare build`
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";
