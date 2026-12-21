import { ReactNode } from 'react';

// third-party
import { motion, Transition, Variants } from 'framer-motion';

// ==============================|| ANIMATION FOR CONTENT ||============================== //

interface NavMotionProps {
  children?: ReactNode;
}

const NavMotion = ({ children }: NavMotionProps) => {
  const motionVariants: Variants = {
    initial: {
      opacity: 0,
      scale: 0.99
    },
    in: {
      opacity: 1,
      scale: 1
    },
    out: {
      opacity: 0,
      scale: 1.01
    }
  };

  const motionTransition: Transition = {
    type: 'tween',
    ease: 'anticipate',
    duration: 0.4
  };

  return (
    <motion.div initial="initial" animate="in" exit="out" variants={motionVariants} transition={motionTransition}>
      {children}
    </motion.div>
  );
};

export default NavMotion;
