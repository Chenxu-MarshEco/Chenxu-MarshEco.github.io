/**
 * 记忆流页面的检索索引：`/<id>.json`，形状和 /bellie.json 一样（`{ entries }`）。
 *
 * 页面上那根搜索栏、以及「点亮几个成员 → 共同参与的那些置顶」都吃这一份：
 * 它们需要**全表**的文本（不能只筛已经渲出来的那几簇）。
 * 以前是从圣经页拷来的 `/bellie.json`，那对记忆流页是错的一份 —— 拿圣经的 id
 * 去比这一页的 id，一个都对不上，一搜就把整页搜空（圣经页 2026-11-21 踩过同一个坑）。
 */
import type { APIRoute } from 'astro';
import { listMemoryStreams, memoryEntries } from '../utils/memory-stream';
import { salonMembers } from '../utils/salon';

const membersById = new Map(salonMembers.map((member) => [member.id, member]));

export function getStaticPaths() {
  const seen = new Set<string>();
  return listMemoryStreams()
    /* 只认得单段地址（接口是 /<一段>.json） */
    .filter((s) => s.chunkId && !s.chunkId.includes('/'))
    .filter((s) => {
      if (seen.has(s.chunkId)) return false;
      seen.add(s.chunkId);
      return true;
    })
    .map((s) => ({ params: { stream: s.chunkId }, props: { id: s.id } }));
}

export const GET: APIRoute = ({ props }) => {
  const id = String((props as { id?: string }).id ?? '');
  const entries = memoryEntries(id).map((e) => ({
    id: e.id,
    member: e.rawName,
    date: e.date,
    time: e.time,
    text: e.text,
    comment: e.comment,
    /* 条目标签（早餐 / 午餐…）也进检索 */
    tag: e.tag,
    members: e.memberIds.length
      ? e.memberIds.flatMap((id) => {
          const member = membersById.get(id);
          return member ? [{ id, name: member.name }] : [];
        })
      : e.rawName ? [{ name: e.rawName }] : [],
  }));
  return new Response(JSON.stringify({ count: entries.length, entries }), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
