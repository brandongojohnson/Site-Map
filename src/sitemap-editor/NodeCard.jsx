import React, { useState } from 'react';

const NODE_W = 192;
const NODE_H = 96;

const NodeCard = ({ node, isSelected, onSelect, onAddChild }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <g
      transform={`translate(${node._x}, ${node._y})`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ cursor: 'pointer' }}
      data-node="true"
    >
      <defs>
        <filter id={`shadow-${node.id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx="0" dy="2"
            stdDeviation={isSelected ? '6' : '3'}
            floodColor={isSelected ? 'var(--app-accent, #171717)' : 'var(--app-node-shadow, #c6c6c6)'}
            floodOpacity={isSelected ? '0.25' : '0.25'}
          />
        </filter>
      </defs>

      <rect
        x={0} y={0}
        width={NODE_W} height={NODE_H}
        rx={12} ry={12}
        fill="var(--app-node-fill, white)"
        stroke={isSelected ? 'var(--app-accent, #171717)' : hovered ? 'var(--app-node-stroke-hover, #555)' : 'var(--app-node-stroke, #e0e0e0)'}
        strokeWidth={isSelected ? 2 : 1}
        filter={`url(#shadow-${node.id})`}
        onClick={() => onSelect()}
      />

      <text x={12} y={20} fontSize={9} fill="#999" fontFamily="inherit"
        style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 600 }}>
        {node.label}
      </text>

      <text x={12} y={58} fontSize={15} fill="var(--app-ink, #111)" fontFamily="inherit"
        style={{ fontWeight: 800, letterSpacing: '-0.02em' }}
        onClick={() => onSelect()}>
        {node.title}
      </text>

      <text x={12} y={80} fontSize={10} fill="#aaa" fontFamily="monospace">
        /{node.slug}
      </text>

      <circle cx={NODE_W - 14} cy={14} r={4}
        fill={node.status === 'public' ? '#4fd09b' : '#8783d1'} />

      {/* Invisible bridge between the card's bottom edge and the + button.
         Hover on an SVG group only counts painted pixels, so without this the
         pointer crosses a dead gap on the way down and the button vanishes
         before it can be clicked. */}
      {hovered && (
        <rect
          x={NODE_W / 2 - 30}
          y={NODE_H}
          width={60}
          height={46}
          fill="transparent"
          pointerEvents="all"
        />
      )}

      {hovered && (
        <g onClick={(e) => { e.stopPropagation(); onAddChild(node.id); }}>
          <circle cx={NODE_W / 2} cy={NODE_H + 28} r={14} fill="var(--app-accent, #171717)" stroke="var(--app-node-fill, white)" strokeWidth={2} />
          <text x={NODE_W / 2} y={NODE_H + 33} textAnchor="middle" fontSize={18} fill="var(--accent-foreground, white)"
            style={{ userSelect: 'none', fontWeight: 600 }}>
            +
          </text>
        </g>
      )}
    </g>
  );
};

export default NodeCard;
