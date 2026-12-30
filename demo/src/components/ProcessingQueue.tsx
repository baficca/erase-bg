import type { QueueItem as QueueItemType } from "../hooks/useEraseBgQueue";
import { QueueItem } from "./QueueItem";

export function ProcessingQueue({ items }: { items: QueueItemType[] }) {
  if (items.length === 0) return null;

  return (
    <ul className="mt-6 flex flex-col gap-3">
      {items.map((item) => (
        <QueueItem key={item.id} item={item} />
      ))}
    </ul>
  );
}
