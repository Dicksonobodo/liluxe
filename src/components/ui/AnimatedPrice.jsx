import React, { useEffect } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { ease } from './motion';
import { formatNaira } from '../../utils/format';

// Counts smoothly to the new amount whenever `value` changes
const AnimatedPrice = ({ value, className = '' }) => {
  const amount = useMotionValue(value);
  const text = useTransform(amount, formatNaira);

  useEffect(() => {
    const controls = animate(amount, value, { duration: 0.6, ease });
    return () => controls.stop();
  }, [amount, value]);

  return <motion.span className={`tabular-nums ${className}`}>{text}</motion.span>;
};

export default AnimatedPrice;
