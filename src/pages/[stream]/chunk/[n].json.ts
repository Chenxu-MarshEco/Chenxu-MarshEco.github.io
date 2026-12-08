/**
 * 记忆流页面的分块接口：`/<id>/chunk/<n>.json`，内容是 `{ html }`。
 *
 * 和 /bellie/chunk/<n>.json 一模一样的协议（页面脚本就是这么取的），
 * 只是按 `<id>` 从 utils/memory-stream.ts 现算，不再写死一个页面。
 *
 * 地址用的是每一页的 `chunkId` 而不是它自己的 `route`：
 * 铃忆的冰室日记那页住在 /huaya/01nikki/（树里的一页），分块接口还是留在根上
 * （/01nikki/chunk/<n>.json），不用为了它再开一条 /[board]/[dir]/chunk/ 路由。
 */
import type { APIRoute } from 'astro';
import { listMemoryStreams, memoryChunkCount, memoryChunkHtml, memoryParams } from '../../../utils/memory-stream';
import { getTimeline } from '../../../utils/timelines';

export function getStaticPaths() {
  const seen = new Set<string>();
  return listMemoryStreams()
    /* 只认得单段地址（接口是 /<一段>/chunk/<n>.json） */
    .filter((s) => s.chunkId && !s.chunkId.includes('/'))
    .flatMap((s) => {
      if (seen.has(s.chunkId)) {
        console.warn(`[记忆流分块] 两页都用了 ${s.chunkId} 的分块地址，这里只生成先出现的那个（${s.id}）`);
        return [];
      }
      seen.add(s.chunkId);
      const tl = s.timelineId ? getTimeline(s.timelineId) : undefined;
      const params = tl ? memoryParams(s.id, tl) : new Map<string, number>();
      return Array.from({ length: memoryChunkCount(s.id) }, (_, n) => ({
        params: { stream: s.chunkId, n: String(n) },
        props: { html: memoryChunkHtml(s.id, n, params) },
      }));
    });
}

export const GET: APIRoute = ({ props }) =>
  new Response(JSON.stringify({ html: String((props as { html?: string }).html ?? '') }), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
