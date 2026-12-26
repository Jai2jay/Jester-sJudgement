import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface RetryButtonProps {
  visible: boolean;
  wrongCardLabel: string | null;
  onRetry: () => void;
}

export const RetryButton: React.FC<RetryButtonProps> = ({
  visible,
  wrongCardLabel,
  onRetry,
}) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.78 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.85 }}
          transition={{ type: 'spring', stiffness: 380, damping: 22 }}
          className="pointer-events-none fixed inset-0 z-[150] flex items-center justify-center px-4"
        >
          <div className="pointer-events-auto flex flex-col items-center gap-2 rounded-2xl border-[3px] border-[#07040d] bg-[#160a28]/95 px-5 py-3.5 text-center shadow-[6px_7px_0_#07040d,0_0_32px_rgba(220,20,60,0.6)] backdrop-blur-md sm:flex-row sm:gap-3.5 sm:rounded-full sm:py-2 sm:pl-5 sm:pr-2.5 sm:text-left">
            <span className="max-w-[240px] truncate text-xs font-semibold text-[#ff8fa3] sm:max-w-xs sm:text-sm">
              Wrong pick{wrongCardLabel ? `: ${wrongCardLabel}` : '!'}
            </span>
            <button
              type="button"
              onClick={onRetry}
              autoFocus
              className="joker-btn rounded-full bg-[#39ff14] px-5 py-1.5 font-comic text-lg tracking-wider text-[#07040d] hover:bg-[#7CFC00] sm:text-xl"
            >
              RETRY (KEEP POSITIONS)
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
