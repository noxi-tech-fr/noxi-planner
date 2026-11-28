import React from 'react';
import { PILLARS, FORMATS, STATUSES } from '../constants.js';
import { fmtShort, fmtTime } from '../dates.js';

export default function PostCard({ post, onOpen, compact }) {
  const pillar = PILLARS[post.pillar];
  const format = FORMATS[post.format];
  const status = STATUSES[post.status];
  const d = post.scheduled_at && new Date(post.scheduled_at);
  return (
    <button className={`post-card ${compact ? 'compact' : ''}`} style={{ '--pillar': pillar?.color }} onClick={() => onOpen(post)}>
      <span className="post-card-format" title={format?.label}>{format?.icon}</span>
      <span className="post-card-body">
        <span className="post-card-title">{post.title || 'Sans titre'}</span>
        <span className="post-card-meta">
          <span className="pill" style={{ '--c': pillar?.color }}>{pillar?.label}</span>
          {format?.label}
          {d && !compact && <> · {fmtShort(d)} à {fmtTime(d)}</>}
        </span>
      </span>
      <span className="status-dot" style={{ background: status?.color }} title={status?.label}>{status?.label}</span>
    </button>
  );
}
