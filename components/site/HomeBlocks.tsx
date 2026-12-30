"use client";

import BlockRenderer from "./BlockRenderer";
import { useSite } from "./SiteConfigProvider";

/** Khối trang chủ ("/"). */
export default function HomeBlocks() {
  const blocks = useSite().blocks["/"] ?? [];
  return <BlockRenderer blocks={blocks} />;
}
