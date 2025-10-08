import React from 'react';
import './Logo.scss';

export function Logo(props: {
  width: number;
  color?: string;
  animation?: boolean;
}) {
  return (
    <img
      src="/amark.png"
      alt="Amark Logo"
      width={`${props.width}px`}
      height="auto"
      style={{
        maxWidth: '100%',
        height: 'auto',
      }}
    />
  );
}
