import { useEffect, useState } from "react";

const AnimatedValue = ({ value, format = String }) => {
  const [displayValue, setDisplayValue] = useState(() => (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? format(value) : format(0)
  ));

  useEffect(() => {
    const target = Number(value) || 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    let frame;
    const start = performance.now();
    const duration = 720;
    const animate = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      setDisplayValue(format(target * eased));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [format, value]);

  return <>{displayValue}</>;
};

export default AnimatedValue;
