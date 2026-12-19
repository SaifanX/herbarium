import { buildBouquet } from "./specimens";

self.onmessage = (e: MessageEvent<{ key?: string; id?: string; ids?: string[] }>) => {
  const ids =
    e.data.ids && e.data.ids.length > 0
      ? e.data.ids
      : e.data.id
      ? [e.data.id]
      : ["white-lilies"];
  const key = e.data.key || ids.join("+");
  const data = buildBouquet(ids);

  const pts = new Float32Array(data.pts);
  const hair = new Float32Array(data.hair);
  const conn = new Float32Array(data.conn);

  (self as unknown as Worker).postMessage(
    { id: key, pts, hair, conn },
    [pts.buffer, hair.buffer, conn.buffer]
  );
};
