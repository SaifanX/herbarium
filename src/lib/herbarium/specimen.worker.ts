import { getSpecimenById } from "./specimens";

self.onmessage = (e: MessageEvent<{ id: string }>) => {
  const { id } = e.data;
  const spec = getSpecimenById(id);
  const data = spec.build();

  const pts = new Float32Array(data.pts);
  const hair = new Float32Array(data.hair);
  const conn = new Float32Array(data.conn);

  (self as unknown as Worker).postMessage(
    { id: spec.id, pts, hair, conn },
    [pts.buffer, hair.buffer, conn.buffer]
  );
};
