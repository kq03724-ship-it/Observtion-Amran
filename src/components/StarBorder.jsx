import './star-border.css';

/** A button with a slow star of light travelling along its border (the "Star Border" effect from React Bits). */
export default function StarBorder({ as: Tag = 'button', color = '#fff', speed = '7s', radius = 14, className = '', innerClassName = '', style, children, ...props }) {
  return (
    <span className={`star-border ${className}`} style={{ '--sb-color': color, '--sb-speed': speed, '--sb-radius': `${radius}px`, ...style }}>
      <span className="star-border__glow star-border__glow--bottom" aria-hidden="true" />
      <span className="star-border__glow star-border__glow--top" aria-hidden="true" />
      <Tag {...props} className={`star-border__inner ${innerClassName}`}>{children}</Tag>
    </span>
  );
}
