/**
 * 记忆流页面的分块接口：`/<id>/chunk/<n>.json`，内容是 `{ html }`。
 *
 * 和 /bellie/chunk/<n>.json 一模一样的协议（页面脚本就是这么取的），
 * 只是按 `<id>` 从 utils/memory-stream.ts 现算，不再写死一个页面。
 */
import type { APIRoute } from 'astro';
import { listMemoryStreams, memoryChunkCount, memoryChunkHtml, memoryParams } from '../../../utils/memory-stream';
import { getTimeline } from '../../../utils/timelines';

export function getStaticPaths() {
  return listMemoryStreams().flatMap((s) => {
    const tl = s.timelineId ? getTimeline(s.timelineId) : undefined;
    const params = tl ? memoryParams(s.id, tl) : new Map<string, number>();
    return Array.from({ length: memoryChunkCount(s.id) }, (_, n) => ({
      params: { stream: s.id, n: String(n) },
      props: { html: memoryChunkHtml(s.id, n, params) },
    }));
  });
}

export const GET: APIRoute = ({ props }) =>
  new Response(JSON.stringify({ html: String((props as { html?: string }).html ?? '') }), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
